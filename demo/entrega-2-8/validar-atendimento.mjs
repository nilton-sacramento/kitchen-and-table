// Validação funcional 2.8 no ambiente local real: mesa e balcão, produção, entrega, desconto, pagamento, troco e quitação.
import fs from 'node:fs';
import path from 'node:path';
import {Client} from './preparar.mjs';
import {stateDir} from './config.mjs';
const dir=stateDir;
const c=JSON.parse(fs.readFileSync(path.join(dir,'private.json'),'utf8').replace(/^\uFEFF/,''));
const A=c.units[0].id, B=c.units[1].id;
const byLabel=label=>c.people.find(p=>p.unit===A&&p.label===label);
const byRole=role=>c.people.find(p=>p.unit===A&&p.role===role);
const owner=await new Client(c).login(c.owner);
const attendant=await new Client(c).enter(byLabel('Atendente 1'));
const attendant2=await new Client(c).enter(byLabel('Atendente 2'));
const kitchen=await new Client(c).enter(byLabel('Cozinheiro'));
const bar=await new Client(c).enter(byLabel('Bartender'));
const cashier=await new Client(c).enter(byRole('CAIXA'));
const out={unitA:A,unitB:B,flows:{}};
async function prepare(client,sector,item){let r=await client.okOp('fila/'+sector+'/itens/'+item.id,'POST',{estado:'EM_PREPARO',versao:item.versao});r=await client.okOp('fila/'+sector+'/itens/'+item.id,'POST',{estado:'PRONTO',versao:r.versao});return r;}
async function deliver(client,pedidoId,item){return client.okOp('pedidos/'+pedidoId+'/entregas','POST',{itens:[{id:item.id,versao:item.versao}]});}
async function turno(){const r=await cashier.op('caixa/atual');if(r.status===204||!r.body?.id)throw Error('Turno de caixa não está aberto para a validação');return r.body;}
async function settle(comanda,turnoId,{discountCentavos=0,receivedExtraCentavos=0}={}){
  let conta=await cashier.okOp('comandas/'+comanda+'/conta');
  let discount=null;
  if(discountCentavos>0){
    discount=await cashier.okOp('caixa/turnos/'+turnoId+'/comandas/'+comanda+'/descontos','POST',{tipo:'VALOR',valorCentavos:discountCentavos,motivo:'Desconto fictício dentro do limite da validação',revisaoConta:conta.revisao});
    conta=await cashier.okOp('comandas/'+comanda+'/conta');
  }
  const saldo=Number(conta.saldoCentavos);
  const recebido=saldo+receivedExtraCentavos;
  const payment=await cashier.okOp('caixa/turnos/'+turnoId+'/comandas/'+comanda+'/pagamentos','POST',{meio:'DINHEIRO',valorCentavos:saldo,recebidoCentavos:recebido,confirmadoExternamente:false,revisaoConta:conta.revisao});
  conta=await cashier.okOp('comandas/'+comanda+'/conta');
  const quit=await cashier.okOp('caixa/turnos/'+turnoId+'/comandas/'+comanda+'/encerramento-financeiro','POST',{revisaoConta:conta.revisao});
  conta=await cashier.okOp('comandas/'+comanda+'/conta');
  return {discount,payment,quit,conta};
}
const turnoId=(await turno()).id;
out.turnoId=turnoId;
const mesas=await attendant.okOp('mesas');
const mesa=mesas.find(m=>m.ativo&&!m.comandaAtiva&&m.identificacao==='01')??mesas.find(m=>m.ativo&&!m.comandaAtiva);
if(!mesa)throw Error('Nenhuma mesa livre para o fluxo A');
const offers=await attendant.okOp('pedidos/ofertas');
const food=offers.find(o=>o.produto.nome==='Hambúrguer'), water=offers.find(o=>o.produto.nome==='Água');
if(!food||!water)throw Error('Ofertas Hambúrguer/Água não encontradas');
const line=(o,q=1)=>({produtoId:o.produto.id,quantidade:q,precoCentavos:o.produto.precoCentavos,assinaturaOferta:o.assinaturaOferta,observacao:'Validação fictícia de homologação'});
const comandaA=await attendant.okOp('comandas','POST',{modalidade:'MESA',mesaId:mesa.id,cliente:'Validação mesa'});
const pedidoA=await attendant.okOp('comandas/'+comandaA.id+'/pedidos','POST',{tudoJunto:false,linhas:[line(food),line(water)]});
const foodItem=pedidoA.itens.find(i=>i.nome==='Hambúrguer'), waterItem=pedidoA.itens.find(i=>i.nome==='Água');
if(!foodItem||!waterItem)throw Error('Itens do fluxo A não encontrados');
const foodReady=await prepare(kitchen,'COZINHA',foodItem);
const waterReady=await prepare(bar,'BAR',waterItem);
await deliver(attendant,pedidoA.id,foodReady);
await deliver(attendant,pedidoA.id,waterReady);
const settledA=await settle(comandaA.id,turnoId,{discountCentavos:100,receivedExtraCentavos:500});
const mesasAfter=await attendant.okOp('mesas');
const tableAfter=mesasAfter.find(m=>m.id===mesa.id);
out.flows.mesa={
  mesa:mesa.identificacao,
  comanda:comandaA.codigo,
  pedido:pedidoA.codigo,
  itens:pedidoA.itens.map(i=>({nome:i.nome,setor:i.setor,estadoInicial:i.estado})),
  preparo:{cozinha:foodReady.estado,bar:waterReady.estado},
  desconto:settledA.discount?{valorCentavos:settledA.discount.valorCentavos,meio:settledA.discount.meio}:null,
  pagamento:{valorCentavos:settledA.payment.valorCentavos,recebidoCentavos:settledA.payment.recebidoCentavos,trocoCentavos:settledA.payment.trocoCentavos,meio:settledA.payment.meio},
  quitacao:settledA.quit.id,
  conta:{estado:settledA.conta.estado,saldoCentavos:settledA.conta.saldoCentavos,possuiItensNaoEntregues:settledA.conta.possuiItensNaoEntregues},
  mesaDepois:{situacao:tableAfter.situacao,comandaAtiva:tableAfter.comandaAtiva??null},
};
const comandaB=await attendant2.okOp('comandas','POST',{modalidade:'BALCAO',mesaId:null,cliente:'Validação balcão'});
const pedidoB=await attendant2.okOp('comandas/'+comandaB.id+'/pedidos','POST',{tudoJunto:false,linhas:[line(food),line(water)]});
const foodB=pedidoB.itens.find(i=>i.nome==='Hambúrguer'), waterB=pedidoB.itens.find(i=>i.nome==='Água');
if(!foodB||!waterB)throw Error('Itens do fluxo B não encontrados');
const foodBReady=await prepare(kitchen,'COZINHA',foodB);
const waterBReady=await prepare(bar,'BAR',waterB);
await deliver(attendant2,pedidoB.id,foodBReady);
await deliver(attendant2,pedidoB.id,waterBReady);
const settledB=await settle(comandaB.id,turnoId,{});
out.flows.balcao={
  comanda:comandaB.codigo,
  pedido:pedidoB.codigo,
  itens:pedidoB.itens.map(i=>({nome:i.nome,setor:i.setor,estadoInicial:i.estado})),
  preparo:{cozinha:foodBReady.estado,bar:waterBReady.estado},
  pagamento:{valorCentavos:settledB.payment.valorCentavos,recebidoCentavos:settledB.payment.recebidoCentavos,trocoCentavos:settledB.payment.trocoCentavos,meio:settledB.payment.meio},
  quitacao:settledB.quit.id,
  conta:{estado:settledB.conta.estado,saldoCentavos:settledB.conta.saldoCentavos,possuiItensNaoEntregues:settledB.conta.possuiItensNaoEntregues},
};
let wrong=null;
for(const pin of ['000000','111111','222222']){
  const attempt=await new Client(c).request('operacional/entrar','POST',{estabelecimentoId:A,identificacao:byLabel('Atendente 1').id,pin});
  wrong=attempt.status;
  if(wrong!==204)break;
}
const cross=await attendant.request('operacional/estabelecimentos/'+B+'/mesas','GET',undefined,{'X-Operador-Vinculo':byLabel('Atendente 1').id});
const second=await attendant2.okOp('mesas');
out.flows.seguranca={pinErrado:wrong,acessoCruzado:cross.status,segundoOperadorMesas:Array.isArray(second)?second.length:null};
console.log(JSON.stringify(out,null,2));
