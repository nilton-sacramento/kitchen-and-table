import fs from 'node:fs';
import path from 'node:path';
import {Client} from './preparar.mjs';
import {stateDir} from './config.mjs';
const dir=stateDir;
const c=JSON.parse(fs.readFileSync(path.join(dir,'private.json'),'utf8').replace(/^\uFEFF/,''));
const owner=await new Client(c).login(c.owner);
const out={base:c.base,url:c.url,units:[],manager:{}};
for(const unit of c.units){
  const admin=async suffix=>{const r=await owner.request('estabelecimentos/'+unit.id+'/'+suffix);if(r.status>=400)throw Error('Dados '+suffix+': HTTP '+r.status);return r.body;};
  const [mesas,catalogo,politica,inatividade,funcionarios]=await Promise.all([admin('mesas'),admin('cardapio'),admin('caixa/politica'),admin('seguranca-operacional/inatividade'),admin('funcionarios')]);
  const roles={};
  for(const f of funcionarios){
    const p=await admin('permissoes/funcionarios/'+f.vinculoId);
    const codes=p.permissoes.filter(x=>x.efetiva).map(x=>x.permissao.codigo).sort();
    roles[f.funcao]??=codes;
  }
  out.units.push({
    name:unit.name,
    mesas:mesas.length,
    produtos:catalogo.produtos.length,
    combos:catalogo.produtos.filter(p=>p.tipo==='COMBO').length,
    cardapio:catalogo.produtos.map(p=>({nome:p.nome,tipo:p.tipo,precoCentavos:p.precoCentavos,setor:p.setor,estoque:p.quantidade,componentes:p.componentes?.map(x=>x.nome)??[]})),
    politica:{limiteOperadores:politica.limiteOperadores,descontoLimiteCentavos:politica.descontoLimiteCentavos,descontoLimiteBps:politica.descontoLimiteBps,sangriaLimiteCentavos:politica.sangriaLimiteCentavos,divergenciaLimiteCentavos:politica.divergenciaLimiteCentavos},
    inatividadeSegundos:inatividade.segundos,
    funcionarios:funcionarios.length,
    permissoesPorFuncao:Object.fromEntries(Object.entries(roles).map(([role,codes])=>[role,{
      delivery:codes.filter(x=>x.startsWith('DELIVERY_')),
      vendaRapida:codes.filter(x=>x.startsWith('VENDA_RAPIDA_')),
      pedidoEntregar:codes.includes('PEDIDO_ENTREGAR'),
    }])),
  });
}
const manager=await new Client(c).login(c.manager);
out.manager.units=(await manager.request('estabelecimentos')).body.length;
out.manager.unitBStatus=(await manager.request('estabelecimentos/'+c.units[1].id+'/funcionarios')).status;
console.log(JSON.stringify(out,null,2));
