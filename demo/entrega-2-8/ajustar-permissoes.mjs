import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {Client} from './preparar.mjs';
import {stateDir} from './config.mjs';
const dir=stateDir;
const c=JSON.parse(fs.readFileSync(path.join(dir,'private.json'),'utf8').replace(/^\uFEFF/,''));
const A=c.units[0].id;
const owner=await new Client(c).login(c.owner);
async function admin(suffix,method='GET',body){const r=await owner.request('estabelecimentos/'+A+'/'+suffix,method,body,{'Idempotency-Key':randomUUID()});if(r.status>=400)throw Error('Ajuste '+suffix+': HTTP '+r.status+' '+JSON.stringify(r.body));return r.body;}
async function grant(person,code){
  const p=await admin('permissoes/funcionarios/'+person.id);
  const line=p.permissoes.find(x=>x.permissao.codigo===code);
  if(!line?.permissao.disponivel)throw Error('Capacidade indisponível: '+code);
  if(line.efetiva)return false;
  await admin('permissoes/funcionarios/'+person.id+'/individuais/'+code,'PUT',{estado:'PERMITIR',versao:p.versao});
  return true;
}
const result=[];
for(const label of ['Cozinheiro','Bartender']){
  const person=c.people.find(p=>p.unit===A&&p.label===label);
  if(!person)throw Error('Perfil não encontrado: '+label);
  const granted=[];
  for(const code of ['DELIVERY_CONSULTAR','DELIVERY_STATUS_ALTERAR','PEDIDO_ENTREGAR'])if(await grant(person,code))granted.push(code);
  const final=await admin('permissoes/funcionarios/'+person.id);
  const effective=['DELIVERY_CONSULTAR','DELIVERY_STATUS_ALTERAR','PEDIDO_ENTREGAR'].filter(code=>final.permissoes.some(x=>x.permissao.codigo===code&&x.efetiva));
  result.push({label,granted,effective});
}
console.log(JSON.stringify(result,null,2));
