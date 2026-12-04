import fs from 'node:fs';
import path from 'node:path';
import {Client} from './preparar.mjs';
import {stateDir} from './config.mjs';
const dir=stateDir;
const c=JSON.parse(fs.readFileSync(path.join(dir,'private.json'),'utf8').replace(/^\uFEFF/,''));
const A=c.units[0].id,B=c.units[1].id;
const owner=await new Client(c).login(c.owner);
async function admin(unit,suffix){const r=await owner.request('estabelecimentos/'+unit+'/'+suffix);if(r.status>=400)throw Error('Snapshot '+suffix+': HTTP '+r.status);return r.body;}
async function catalog(unit){const x=await admin(unit,'cardapio');return {produtos:x.produtos.length,combos:x.produtos.filter(p=>p.tipo==='COMBO').length,estoque:Object.fromEntries(['Pizza','Refrigerante','Água'].map(n=>[n,x.produtos.find(p=>p.nome===n)?.quantidade??null]))};}
const cashier=await new Client(c).enter(c.people.find(p=>p.unit===A&&p.role==='CAIXA'));
const attendant=await new Client(c).enter(c.people.find(p=>p.unit===A&&p.role==='ATENDENTE'));
const turnos=await cashier.okOp('caixa/turnos');
const atual=await cashier.op('caixa/atual');
const resumo=atual.status===200?await cashier.okOp('caixa/turnos/'+atual.body.id):null;
const deliveries=await attendant.okOp('externos?tipo=DELIVERY');
const quicks=await cashier.okOp('externos?tipo=VENDA_RAPIDA');
const health=await (await fetch(c.url+'/api/v1/health',{signal:AbortSignal.timeout(3000)})).json();
console.log(JSON.stringify({
  health:health.status,
  units:(await owner.request('estabelecimentos')).body.length,
  managerUnits:(await new Client(c).login(c.manager).then(m=>m.request('estabelecimentos'))).body.length,
  catalogA:await catalog(A),catalogB:await catalog(B),
  turnos:turnos.length,caixaAtual:atual.status===200?{id:atual.body.id,estado:atual.body.estado}:null,
  resumo:resumo?{dinheiroEsperadoCentavos:resumo.dinheiroEsperadoCentavos,lancamentos:resumo.lancamentos.length}:null,
  deliveries:deliveries.length,deliveryEstados:deliveries.map(d=>d.estado),
  vendasRapidas:quicks.length,vendaEstados:quicks.map(q=>q.estado),
},null,2));
