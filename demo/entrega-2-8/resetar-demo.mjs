// Reinicia somente a demonstração 2.8 do zero, preservando os scripts e a 2.7.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {scriptDir, repo, stateDir, dockerBin, containerPrefix, volumePrefix, privateFile} from './config.mjs';
const dir=stateDir;
const configFile=privateFile;
const docker=dockerBin;
const run=(exe,args,extra={})=>{try{return execFileSync(exe,args,{cwd:repo,encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe'],...extra}).trim();}catch{return null;}};
let c=null;
if(fs.existsSync(configFile))c=JSON.parse(fs.readFileSync(configFile,'utf8').replace(/^\uFEFF/,''));
if(c){
  if(!String(c.container).startsWith(containerPrefix)||!String(c.volume).startsWith(volumePrefix))throw Error('Identidade inesperada; reset recusado.');
  run(process.execPath,[path.join(scriptDir,'demo-control.mjs'),'stop']);
  run(docker,['rm','-f',c.container]);
  const containers=run(docker,['ps','-a','--format','{{.Names}}'])??'';
  if(containers.split(/\r?\n/).includes(c.container))throw Error('Container da demonstração não foi removido; reset interrompido.');
  run(docker,['volume','rm',c.volume]);
  const volumes=run(docker,['volume','ls','--format','{{.Name}}'])??'';
  if(volumes.split(/\r?\n/).includes(c.volume))throw Error('Volume da demonstração não foi removido; reset interrompido.');
}
for(const name of ['private.json','postgres.env','estado.json','ACESSOS-TESTE.md','execucao.lock','parar.sinal'])fs.rmSync(path.join(dir,name),{force:true});
for(const name of ['runtime','logs'])fs.rmSync(path.join(dir,name),{recursive:true,force:true});
console.log('Estado privado da demonstração 2.8 limpo. Scripts versionados preservados; a 2.7 não foi tocada.');
