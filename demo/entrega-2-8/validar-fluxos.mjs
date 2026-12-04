import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {Client} from './preparar.mjs';
import {stateDir} from './config.mjs';
const dir=stateDir;
const c=JSON.parse(fs.readFileSync(path.join(dir,'private.json'),'utf8').replace(/^\uFEFF/,''));
const A=c.units[0].id,B=c.units[1].id;
const byLabel=label=>c.people.find(p=>p.unit===A&&p.label===label);
const byRole=role=>c.people.find(p=>p.unit===A&&p.role===role);
const owner=await new Client(c).login(c.owner);
async function admin(unit,suffix){const r=await owner.request('estabelecimentos/'+unit+'/'+suffix);if(r.status>=400)throw Error('Consulta administrativa '+suffix+': HTTP '+r.status+' '+JSON.stringify(r.body));return r.body;}
async function stock(unit,name){const catalogo=await admin(unit,'cardapio');const p=catalogo.produtos.find(x=>x.nome===name);if(!p)throw Error('Produto não encontrado: '+name);return p.quantidade;}
const out={stockBefore:{A:{Pizza:await stock(A,'Pizza'),Refrigerante:await stock(A,'Refrigerante'),Agua:await stock(A,'Água')},B:{Agua:await stock(B,'Água')}}};
out.pinLogins=[];
for(const person of c.people){const client=new Client(c);await client.enter(person);out.pinLogins.push({label:person.label,unit:person.unit===A?'A':'B',role:person.role,ok:true});}
const kitchen=await new Client(c).enter(byLabel('Cozinheiro'));
const bar=await new Client(c).enter(byLabel('Bartender'));
const attendant=await new Client(c).enter(byLabel('Atendente 1'));
const cashier=await new Client(c).enter(byRole('CAIXA'));
async function prepare(client,sector,item){let r=await client.okOp('fila/'+sector+'/itens/'+item.id,'POST',{estado:'EM_PREPARO',versao:item.versao});r=await client.okOp('fila/'+sector+'/itens/'+item.id,'POST',{estado:'PRONTO',versao:r.versao});return r;}
async function transition(client,comanda,estado,versao,motivo){return client.okOp('externos/'+comanda+'/estado','POST',{estado,versao,motivo});}
async function settle(comanda,turno){
  let conta=await cashier.okOp('comandas/'+comanda+'/conta');
  let paid=false;
  if(Number(conta.saldoCentavos)>0){
    await cashier.okOp('caixa/turnos/'+turno+'/comandas/'+comanda+'/pagamentos','POST',{meio:'DINHEIRO',valorCentavos:conta.saldoCentavos,recebidoCentavos:conta.saldoCentavos,confirmadoExternamente:false,revisaoConta:conta.revisao});
    paid=true;conta=await cashier.okOp('comandas/'+comanda+'/conta');
  }
  if(conta.estado==='ABERTA'&&Number(conta.saldoCentavos)===0&&!conta.possuiItensNaoEntregues&&conta.solicitacoesPendentes===0){
    await cashier.okOp('caixa/turnos/'+turno+'/comandas/'+comanda+'/encerramento-financeiro','POST',{revisaoConta:conta.revisao});
    conta=await cashier.okOp('comandas/'+comanda+'/conta');
  }
  return {paid,conta};
}
const deliveryExample=c.examples.find(e=>e.key==='delivery');
const quickExample=c.examples.find(e=>e.key==='venda_rapida');
const turnoId=quickExample.turno;
const deliveries=await attendant.okOp('externos?tipo=DELIVERY');
const delivery=deliveries.find(x=>x.comandaId===deliveryExample.comanda);
if(!delivery)throw Error('Delivery de exemplo não encontrado');
out.delivery={inicial:delivery.estado};
if(delivery.estado==='REGISTRADO'){
  const pedido=delivery.pedidos[0],pizza=pedido.itens.find(i=>i.nome.includes('Pizza'));
  if(!pizza)throw Error('Item Pizza do delivery não encontrado');
  const ready=await prepare(kitchen,'COZINHA',pizza);
  let d=await transition(kitchen,delivery.comandaId,'SAIU_PARA_ENTREGA',delivery.versao,'Despacho fictício de validação');
  d=await transition(kitchen,delivery.comandaId,'ENTREGUE',d.versao,'Entrega fictícia de validação');
  out.delivery={inicial:delivery.estado,preparo:ready.estado,final:d.estado};
}
const quick=await cashier.okOp('externos?tipo=VENDA_RAPIDA');
const quickExampleRow=quick.find(x=>x.comandaId===quickExample.comanda);
if(!quickExampleRow)throw Error('Venda rápida de exemplo não encontrada');
out.vendaRapida={inicial:quickExampleRow.estado};
if(quickExampleRow.estado==='REGISTRADO'){
  const pedido=quickExampleRow.pedidos[0],drink=pedido.itens.find(i=>i.nome.includes('Refrigerante'));
  if(!drink)throw Error('Item Refrigerante da venda rápida não encontrado');
  const ready=await prepare(bar,'BAR',drink);
  const q=await transition(cashier,quickExampleRow.comandaId,'RETIRADO',quickExampleRow.versao,'Retirada fictícia de validação');
  out.vendaRapida={inicial:quickExampleRow.estado,preparo:ready.estado,final:q.estado};
}
const settleDelivery=await settle(deliveryExample.comanda,turnoId);
out.delivery.quitacao={pagamentoRegistrado:settleDelivery.paid,estado:settleDelivery.conta.estado,saldo:settleDelivery.conta.saldoCentavos};
const settleQuick=await settle(quickExample.comanda,turnoId);
out.vendaRapida.quitacao={pagamentoRegistrado:settleQuick.paid,estado:settleQuick.conta.estado,saldo:settleQuick.conta.saldoCentavos};
const offers=await cashier.okOp('pedidos/ofertas'),water=offers.find(o=>o.produto.nome==='Água');
if(!water)throw Error('Oferta Água não encontrada');
const stockBefore=await stock(A,'Água');
const total=water.produto.precoCentavos;
const created=await cashier.op('externos','POST',{tipo:'VENDA_RAPIDA',origem:'BALCAO',referencia:'Validação de estoque e venda rápida',pedido:{tudoJunto:true,linhas:[{produtoId:water.produto.id,quantidade:1,precoCentavos:total,assinaturaOferta:water.assinaturaOferta,observacao:'Venda fictícia de validação.'}]},pagamento:{turnoId,meio:'DINHEIRO',valorCentavos:total,recebidoCentavos:total,confirmadoExternamente:false,dinheiroRecebidoNoCaixa:true}});
if(created.status>=400)throw Error('Nova venda rápida: HTTP '+created.status+' '+JSON.stringify(created.body));
const stockAfter=await stock(A,'Água'),stockB=await stock(B,'Água');
const newQuick=await cashier.okOp('externos/'+created.body.comandaId);
const newPedido=newQuick.pedidos[0],waterItem=newPedido.itens.find(i=>i.nome.includes('Água'));
const ready=await prepare(bar,'BAR',waterItem);
const newState=await transition(cashier,created.body.comandaId,'RETIRADO',newQuick.versao,'Retirada fictícia da venda de validação');
const newSettle=await settle(created.body.comandaId,turnoId);
out.novaVendaRapida={comanda:created.body.comandaId,pagamento:created.body.pagamentoId,preparo:ready.estado,final:newState.estado,quitacao:newSettle.conta.estado,saldo:newSettle.conta.saldoCentavos,estoqueAntes:stockBefore,estoqueDepois:stockAfter,estoqueUnidadeB:stockB};
out.contasExternasEncerradas=[];
for(const [tipo,reader] of [['DELIVERY',attendant],['VENDA_RAPIDA',cashier]]){
  for(const row of await reader.okOp('externos?tipo='+tipo)){
    const conta=await cashier.okOp('comandas/'+row.comandaId+'/conta');
    if(conta.estado==='ABERTA'&&Number(conta.saldoCentavos)===0&&!conta.possuiItensNaoEntregues&&conta.solicitacoesPendentes===0){
      await cashier.okOp('caixa/turnos/'+turnoId+'/comandas/'+row.comandaId+'/encerramento-financeiro','POST',{revisaoConta:conta.revisao});
      out.contasExternasEncerradas.push({tipo,comanda:row.comandaId});
    }
  }
}
const resumo=await cashier.okOp('caixa/turnos/'+turnoId);
out.caixa={turnoId,dinheiroEsperadoCentavos:resumo.dinheiroEsperadoCentavos,pagamentosDinheiroCentavos:resumo.pagamentosDinheiroCentavos,trocoCentavos:resumo.trocoCentavos,vendasLiquidadasCentavos:resumo.vendasLiquidadasCentavos,lancamentos:resumo.lancamentos.length};
const now=new Date(),start=new Date(Date.now()-6*60*60*1000);
const report=await owner.request('estabelecimentos/'+A+'/relatorios-financeiros?inicio='+encodeURIComponent(start.toISOString())+'&fim='+encodeURIComponent(now.toISOString()));
if(report.status>=400)throw Error('Relatório do proprietário: HTTP '+report.status+' '+JSON.stringify(report.body));
out.relatorio={status:report.status,vendasLiquidadasCentavos:report.body.vendasLiquidadasCentavos,comandasLiquidadas:report.body.comandasLiquidadas,meios:report.body.meios,relatoriosFechamento:report.body.relatoriosFechamento?.length??0};
const managerReport=await new Client(c).login(c.manager).then(m=>m.request('estabelecimentos/'+A+'/relatorios-financeiros?inicio='+encodeURIComponent(start.toISOString())+'&fim='+encodeURIComponent(now.toISOString())));
out.relatorioGerente={status:managerReport.status};
const managerB=await new Client(c).login(c.manager).then(m=>m.request('estabelecimentos/'+B+'/relatorios-financeiros?inicio='+encodeURIComponent(start.toISOString())+'&fim='+encodeURIComponent(now.toISOString())));
out.relatorioGerenteUnidadeB={status:managerB.status};
const quickB=await new Client(c).enter(c.people.find(p=>p.unit===B&&p.role==='CAIXA')).then(cl=>cl.op('externos?tipo=VENDA_RAPIDA'));
out.vendasRapidasUnidadeB=quickB.status===200?quickB.body.length:quickB.status;
const deliveryB=await new Client(c).enter(c.people.find(p=>p.unit===B&&p.role==='ATENDENTE')).then(cl=>cl.op('externos?tipo=DELIVERY'));
out.deliveriesUnidadeB=deliveryB.status===200?deliveryB.body.length:deliveryB.status;
console.log(JSON.stringify(out,null,2));
