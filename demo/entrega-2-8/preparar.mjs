import fs from 'node:fs';
import path from 'node:path';
import {randomInt,randomUUID} from 'node:crypto';
import {stateDir} from './config.mjs';
const dir=stateDir;
export class Client{
 constructor(c){this.c=c;this.cookies=new Map();}
 async request(suffix,method='GET',body,extra={}){
  const headers={...extra};if(method!=='GET'){const csrf=await this.request('auth/csrf');headers[csrf.body.headerName]=csrf.body.token;headers['Content-Type']=body instanceof URLSearchParams?'application/x-www-form-urlencoded':'application/json';}
  headers.Cookie=[...this.cookies].map(([k,v])=>k+'='+v).join('; ');
  const r=await fetch(this.c.url+'/api/v1/'+suffix,{method,headers,redirect:'manual',signal:AbortSignal.timeout(15000),...(body===undefined?{}:{body:body instanceof URLSearchParams?body:JSON.stringify(body)})});
  for(const cookie of r.headers.getSetCookie()){const[k,...v]=cookie.split(';')[0].split('=');this.cookies.set(k,v.join('='));}
  const text=await r.text();let payload;try{payload=text?JSON.parse(text):null;}catch{payload={detail:'Resposta não JSON'};}return{status:r.status,body:payload};
 }
 async login(p){const r=await this.request('auth/login','POST',new URLSearchParams({email:p.email,password:p.password}));if(r.status!==204&&r.status!==200)throw Error('Login administrativo fictício recusado: HTTP '+r.status);return this;}
 async enter(p){const r=await this.request('operacional/entrar','POST',{estabelecimentoId:p.unit,identificacao:p.id,pin:p.pin});if(r.status!==204)throw Error('PIN fictício recusado: HTTP '+r.status);this.actor=p;return this;}
 async op(suffix,method='GET',body){return this.request('operacional/estabelecimentos/'+this.actor.unit+'/'+suffix,method,body,{'X-Operador-Vinculo':this.actor.id,'Idempotency-Key':randomUUID()});}
 async okOp(suffix,method='GET',body){const r=await this.op(suffix,method,body);if(r.status>=400)throw Error('Preparação operacional '+suffix+': HTTP '+r.status);return r.body;}
}
export async function prepare(c){
 const checkpoint=()=>fs.writeFileSync(path.join(dir,'private.json'),JSON.stringify(c,null,2));
 const owner=await new Client(c).login(c.owner);
 async function admin(unit,suffix,method='GET',body){const r=await owner.request('estabelecimentos/'+unit+'/'+suffix,method,body,{'Idempotency-Key':randomUUID()});if(r.status>=400)throw Error('Configuração fictícia '+suffix+': HTTP '+r.status);return r.body;}
 async function grant(unit,id,code){const p=await admin(unit,'permissoes/funcionarios/'+id);const line=p.permissoes.find(x=>x.permissao.codigo===code);if(!line?.permissao.disponivel)throw Error('Capacidade não disponível: '+code);if(line.efetiva)return;await admin(unit,'permissoes/funcionarios/'+id+'/individuais/'+code,'PUT',{estado:'PERMITIR',versao:p.versao});}
 const attendant=['MESA_CONSULTAR','COMANDA_CONSULTAR','ATENDIMENTO_ABRIR','PRODUTO_CONSULTAR','PEDIDO_REGISTRAR','PEDIDO_ENVIAR','PEDIDO_CONSULTAR','PEDIDO_ENTREGAR','PEDIDO_ALTERACAO_SOLICITAR','DELIVERY_CONSULTAR','DELIVERY_REGISTRAR'];
 const cashier=['MESA_CONSULTAR','COMANDA_CONSULTAR','PEDIDO_CONSULTAR','PEDIDO_ENTREGAR','CAIXA_OPERAR','CAIXA_ABRIR','CONTA_CONSULTAR','PAGAMENTO_REGISTRAR','PAGAMENTO_ESTORNAR','COMANDA_DESCONTO_APLICAR','COMANDA_FINANCEIRO_ENCERRAR','CAIXA_SANGRIA_REGISTRAR','CAIXA_SUPRIMENTO_REGISTRAR','CAIXA_CONFERIR','CAIXA_FECHAR','CAIXA_HISTORICO_CONSULTAR','RELATORIO_FINANCEIRO_CONSULTAR','FUNCIONARIO_HISTORICO_FINANCEIRO_CONSULTAR','VENDA_RAPIDA_CONSULTAR','VENDA_RAPIDA_REGISTRAR'];
 const roles=[['Atendente 1','ATENDENTE',attendant],['Atendente 2','ATENDENTE',attendant],['Caixa','CAIXA',cashier],['Cozinheiro','COZINHA',['COZINHA_FILA_CONSULTAR','COZINHA_PREPARO_ATUALIZAR','PEDIDO_CANCELAR','PEDIDO_ENVIADO_ALTERAR','DELIVERY_CONSULTAR','DELIVERY_STATUS_ALTERAR','PEDIDO_ENTREGAR']],['Bartender','BAR',['BAR_FILA_CONSULTAR','BAR_PREPARO_ATUALIZAR','PEDIDO_CANCELAR','PEDIDO_ENVIADO_ALTERAR','DELIVERY_CONSULTAR','DELIVERY_STATUS_ALTERAR','PEDIDO_ENTREGAR']]];
 for(const unit of c.units){
  unit.products??={};unit.tables??=[];
  for(const [label,role,codes]of roles){let person=c.people.find(p=>p.unit===unit.id&&p.label===label);if(!person){const f=await admin(unit.id,'funcionarios','POST',{nome:label+' — '+unit.name,funcao:role,emailContato:null,telefone:null});person={id:f.vinculoId,user:f.usuarioId,unit:unit.id,label,name:f.nome,role,pin:String(randomInt(1000000)).padStart(6,'0'),codes,pinSet:false};c.people.push(person);checkpoint();}
   if(!person.pinSet){const f=await admin(unit.id,'funcionarios/'+person.id);await admin(unit.id,'seguranca-operacional/funcionarios/'+person.id+'/pin','PUT',{pin:person.pin,versao:f.versao});person.pinSet=true;checkpoint();}
   for(const code of codes)await grant(unit.id,person.id,code);
  }
  const policy=await admin(unit.id,'caixa/politica');if(!policy.configurada)await admin(unit.id,'caixa/politica','PUT',{limiteOperadores:2,descontoLimiteCentavos:'500',descontoLimiteBps:500,sangriaLimiteCentavos:'10000',divergenciaLimiteCentavos:'0',versao:policy.versao});
  const idle=await admin(unit.id,'seguranca-operacional/inatividade');if(!unit.idleConfigured){await admin(unit.id,'seguranca-operacional/inatividade','PUT',{segundos:300,versao:idle.versao});unit.idleConfigured=true;checkpoint();}
  while(unit.tables.length<6){const t=await admin(unit.id,'mesas','POST',{identificacao:String(unit.tables.length+1).padStart(2,'0')});unit.tables.push(t);checkpoint();}
  if(!unit.category){unit.category=await admin(unit.id,'cardapio/categorias','POST',{nome:'Cardápio Demonstração',ordem:1,ativo:true});checkpoint();}
  for(const [name,price,sector]of [['Hambúrguer',2800,'COZINHA'],['Batata frita',1500,'COZINHA'],['Pizza',6000,'COZINHA'],['Porção de frango',4200,'COZINHA'],['Refrigerante',800,'BAR'],['Água',500,'BAR'],['Suco',1200,'BAR'],['Cerveja fictícia',1000,'BAR']]){
   if(unit.products[name])continue;
   let p=await admin(unit.id,'cardapio/produtos','POST',{categoriaId:unit.category.id,nome:name,descricao:'Item fictício para uso local; sem transação real.',tipo:'SIMPLES',precoCentavos:price,setor:sector,ativo:true,disponivel:true,controlaQuantidade:true,quantidade:0,componentes:[],versao:null});
   p=await admin(unit.id,'cardapio/produtos/'+p.id+'/ajustes','POST',{quantidade:unit.id===c.units[0].id?50:30,motivo:'Estoque inicial fictício exclusivo da demonstração',versao:p.versao});unit.products[name]=p;checkpoint();
  }
  for(const [name,price,items]of [['Combo hambúrguer',4600,['Hambúrguer','Batata frita','Refrigerante']],['Combo pizza',6500,['Pizza','Refrigerante']]]){if(unit.products[name])continue;unit.products[name]=await admin(unit.id,'cardapio/produtos','POST',{categoriaId:unit.category.id,nome:name,descricao:'Combo fictício; componentes enviados aos setores correspondentes.',tipo:'COMBO',precoCentavos:price,setor:null,ativo:true,disponivel:true,controlaQuantidade:false,quantidade:0,componentes:items.map(n=>({produtoId:unit.products[n].id,quantidade:1})),versao:null});checkpoint();}
 }
 const A=c.units[0].id,manager=c.manager;
 if(!manager.delegated){const f=await admin(A,'funcionarios/'+manager.link);await admin(A,'funcionarios/'+manager.link+'/autorizacao-administrativa','PUT',{consultar:true,cadastrar:true,editar:true,ativar:true,desativar:true,associar:false,funcoes:['ATENDENTE','CAIXA','COZINHA','BAR'],versao:f.versao});manager.delegated=true;checkpoint();}
 const managerCodes=['MESA_GERENCIAR','MESA_CONSULTAR','PRODUTO_CONSULTAR','PRODUTO_GERENCIAR','PRODUTO_PRECO_ALTERAR','PRODUTO_DISPONIBILIDADE_ALTERAR','CAIXA_HISTORICO_CONSULTAR','RELATORIO_FINANCEIRO_CONSULTAR','CAIXA_REABRIR'];
 for(const code of managerCodes)await grant(A,manager.link,code);manager.codes=managerCodes;checkpoint();
 if(!c.examples){c.examples=[];checkpoint();}
 const at=c.people.find(p=>p.unit===A&&p.label==='Atendente 1'),bar=c.people.find(p=>p.unit===A&&p.role==='BAR');
 const operator=await new Client(c).enter(at),bartender=await new Client(c).enter(bar);
 for(const [key,mod,mesa,product]of [['mesa','MESA',c.units[0].tables[4].id,'Hambúrguer'],['balcao','BALCAO',null,'Água']]){
  if(c.examples.some(e=>e.key===key))continue;
  const comanda=await operator.okOp('comandas','POST',{modalidade:mod,mesaId:mesa,cliente:'Exemplo fictício '+key});
  const offers=await operator.okOp('pedidos/ofertas'),o=offers.find(o=>o.produto.id===c.units[0].products[product].id);
  const pedido=await operator.okOp('comandas/'+comanda.id+'/pedidos','POST',{tudoJunto:false,linhas:[{produtoId:o.produto.id,quantidade:1,precoCentavos:o.produto.precoCentavos,assinaturaOferta:o.assinaturaOferta,observacao:'Exemplo preparado; concluir manualmente se desejar.'}]});
  if(key==='balcao'){const item=pedido.itens[0],started=await bartender.okOp('fila/BAR/itens/'+item.id,'POST',{estado:'EM_PREPARO',versao:item.versao});await bartender.okOp('fila/BAR/itens/'+item.id,'POST',{estado:'PRONTO',versao:started.versao});}
  c.examples.push({key,comanda:comanda.id,pedido:pedido.id,estado:key==='mesa'?'AGUARDANDO':'PRONTO',consumo:product==='Hambúrguer'?2800:500});checkpoint();
 }
 // Exemplo de delivery manual: pedido registrado, aguardando preparo e pagamento posterior.
 if(!c.examples.some(e=>e.key==='delivery')){
  const offers=await operator.okOp('pedidos/ofertas'),o=offers.find(o=>o.produto.id===c.units[0].products['Pizza'].id);
  const r=await operator.op('externos','POST',{tipo:'DELIVERY',origem:'TELEFONE',referencia:'Pedido delivery fictício',pedido:{tudoJunto:false,linhas:[{produtoId:o.produto.id,quantidade:1,precoCentavos:o.produto.precoCentavos,assinaturaOferta:o.assinaturaOferta,observacao:'Exemplo fictício de delivery; pagamento posterior.'}]}});
  if(r.status>=400)throw Error('Preparação delivery: HTTP '+r.status+' '+JSON.stringify(r.body));
  c.examples.push({key:'delivery',comanda:r.body.comandaId,pedido:r.body.pedidoId,estado:'REGISTRADO',consumo:6000});checkpoint();
 }
 // Exemplo de venda rápida com pagamento imediato em dinheiro.
 if(!c.examples.some(e=>e.key==='venda_rapida')){
  const cashier=c.people.find(p=>p.unit===A&&p.role==='CAIXA');
  const cashierClient=await new Client(c).enter(cashier);
  let turno=await cashierClient.op('caixa/atual');
  if(turno.status===204||!turno.body?.id){turno=await cashierClient.okOp('caixa/turnos','POST',{responsavelId:cashier.id,valorInicialCentavos:10000});}else{turno=turno.body;}
  const offers=await cashierClient.okOp('pedidos/ofertas'),o=offers.find(o=>o.produto.id===c.units[0].products['Refrigerante'].id);
  const total=o.produto.precoCentavos;
  const r=await cashierClient.op('externos','POST',{tipo:'VENDA_RAPIDA',origem:'BALCAO',referencia:'Venda rápida fictícia',pedido:{tudoJunto:true,linhas:[{produtoId:o.produto.id,quantidade:1,precoCentavos:total,assinaturaOferta:o.assinaturaOferta,observacao:'Exemplo fictício de venda rápida.'}]},pagamento:{turnoId:turno.id,meio:'DINHEIRO',valorCentavos:total,recebidoCentavos:total,confirmadoExternamente:false,dinheiroRecebidoNoCaixa:true}});
  if(r.status>=400)throw Error('Preparação venda rápida: HTTP '+r.status+' '+JSON.stringify(r.body));
  c.examples.push({key:'venda_rapida',comanda:r.body.comandaId,pedido:r.body.pedidoId,pagamento:r.body.pagamentoId,estado:'PAGO',consumo:total,turno:turno.id});checkpoint();
 }
 await owner.request('auth/logout','POST');await operator.request('auth/logout','POST');await bartender.request('auth/logout','POST');
 const access=[`# Acessos privados — KITCHEN & TABLE 2.0 (Entrega 2.8)\n\nNÃO PUBLICAR. Somente dados fictícios deste banco exclusivo.\n\nSistema: ${c.url}\n\nOperacional: ${c.url}/operacional.html\n\nBase integrada: ${c.base}\n\n## Login administrativo\n\nProprietário: ${c.owner.name}\n\nE-mail: ${c.owner.email}\n\nSenha: ${c.owner.password}\n\nAcesso às duas unidades.\n\nGerente: ${c.manager.name}\n\nE-mail: ${c.manager.email}\n\nSenha: ${c.manager.password}\n\nSomente Unidade A; funcionários comuns, mesas/cardápio e relatórios; reabertura expressamente delegada. Não pode promover gerente, alterar proprietário, conceder permissões, aprovar exceções financeiras ou operar por PIN. Aprovações financeiras pontuais são do proprietário.\n\n## Identificação operacional\n\nSaia do acesso administrativo antes de usar a área operacional. Selecione/informe os UUIDs abaixo e o PIN. Para trocar, use Trocar operador. Em dispositivos/abas compartilhados, cookies compartilham a sessão; para perfis simultâneos use perfis separados do Chrome.\n`];
 for(const u of c.units){access.push(`\n## ${u.name}\n\nEstabelecimento: ${u.id}\n`);for(const p of c.people.filter(p=>p.unit===u.id))access.push(`\n### ${p.label}\n\nIdentificador operacional: ${p.id}\n\nPIN: ${p.pin}\n\nFunção: ${p.role}\n\nCapacidades explícitas/principais: ${p.codes.join(', ')}\n`);}
 access.push('\n## Situação inicial\n\nCaixas das duas unidades FECHADOS, exceto o turno da venda rápida da Unidade A. Unidade A: mesas01–06; mesas01–04 e06 livres; mesa05 com hambúrguer aguardando cozinha; balcão com água pronta para entrega; um delivery fictício registrado; uma venda rápida paga em dinheiro. Unidade B: seis mesas livres, sem pedidos. Cada unidade tem cardápio e estoque próprios (A50/B30 por produto, descontados apenas os exemplos de A).\n\nO caixa pode ser aberto pelo perfil Caixa com valor inicial escolhido por você. Para fechar, conclua ou cancele corretamente os exemplos e suas novas comandas. Descontos limitados simultaneamente aR$5 e5%; valores superiores pedem autorização pontual do proprietário. Sangria atéR$100 dentro do saldo físico; divergência de fechamento0. Limite2 operadores, equipe exige autorização e capacidade vigente. Inatividade operacional5min; administrativa30min.\n\nPix/cartões/devoluções são apenas confirmações externas fictícias; não informar dados bancários reais. Não há cobrança bancária. Compensações integrais e operações pós-quitação seguem os limites já implementados.\n\nBanco/volume persistem ao PARAR e INICIAR. Reiniciar não repõe estoques, não fecha caixa e não recria contas. Nunca usar scripts de outros ambientes sobre este banco.\n');
 fs.writeFileSync(path.join(dir,'ACESSOS-TESTE.md'),access.join('\n'),{flag:'wx',mode:0o600});
}