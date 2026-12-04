// Demonstração privada da Entrega 2.8: reutiliza o JAR integrado da develop, APIs e bootstrap das fixtures reais.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {scriptDir, repo, stateDir, base, port, url, dockerBin, javaBin, dbName, dbUser, containerPrefix, volumePrefix, jarName, privateFile, stateFile, lockFile as lock, stopFile, accessFile, runtimeDir, logsDir} from './config.mjs';
const dir=stateDir;
const configFile=privateFile;
const docker=dockerBin;
const java=javaBin;
const javac=path.join(path.dirname(java), process.platform==='win32'?'javac.exe':'javac');
const BASE=base;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,v)=>{const tmp=p+'.tmp';fs.writeFileSync(tmp,JSON.stringify(v,null,2));fs.copyFileSync(tmp,p);fs.unlinkSync(tmp);};
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function command(exe,args,extra={}){return execFileSync(exe,args,{cwd:repo,encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe'],...extra}).trim();}
function d(args){return command(docker,args);}
function inspect(c){let x;try{x=JSON.parse(d(['inspect',c.container]))[0];}catch{throw Error('Container da demonstração não encontrado; nenhum banco foi recriado.');}if(x.Config.Labels?.['com.kitchentable.demo']!==c.id||!x.Mounts.some(m=>m.Name===c.volume))throw Error('Identidade do container/volume não corresponde à demonstração.');return x;}
async function available(port){await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',()=>reject(Error('Porta '+port+' ocupada; nenhum processo será encerrado.')));s.listen(port,'127.0.0.1',()=>s.close(resolve));});}
async function health(c){try{const r=await fetch(c.url+'/api/v1/health',{signal:AbortSignal.timeout(2000)});return r.ok&&(await r.json()).status==='UP';}catch{return false;}}
function supervisor(s){if(!s?.pid||!s.token)return false;try{const line=command('powershell.exe',['-NoProfile','-Command',`(Get-CimInstance Win32_Process -Filter 'ProcessId=${Number(s.pid)}').CommandLine`]);return line.includes(fileURLToPath(import.meta.url))&&line.includes('serve')&&line.includes(s.token);}catch{return false;}}
function classpath(){const xml=fs.readFileSync(path.join(repo,'target/surefire-reports/TEST-com.kitchentable.funcionarios.FuncionariosPostgresTest.xml'),'utf8');const raw=xml.match(/<property name="java.class.path" value="([^"]+)"/)?.[1];if(!raw)throw Error('Classpath da compilação anterior indisponível.');return raw.replaceAll('&quot;','"').replaceAll('&apos;',"'").replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>');}
async function create(){
 if(fs.existsSync(configFile))return read(configFile);
 if(command('git',['rev-parse','HEAD'])!==BASE)throw Error('Preparação inicial exige a base integrada autorizada da develop.');
 d(['info','--format','{{.ServerVersion}}']);await available(port);
 const id=crypto.randomUUID(),short=id.slice(0,8),password=()=>crypto.randomBytes(24).toString('base64url');
 const c={id,base:BASE,container:containerPrefix+short,volume:volumePrefix+short,dbName,dbUser,dbPassword:password(),port,url,phase:'CREATED',people:[],units:[{id:crypto.randomUUID(),name:'Restaurante Demonstração'},{id:crypto.randomUUID(),name:'Restaurante Demonstração 2'}],owner:{id:crypto.randomUUID(),name:'Proprietário Demonstração',email:'proprietario.demo.'+short+'@example.com',password:password()},manager:{id:crypto.randomUUID(),link:crypto.randomUUID(),name:'Gerente Demonstração',email:'gerente.demo.'+short+'@example.com',password:password()},created:new Date().toISOString()};
 fs.mkdirSync(runtimeDir,{recursive:true});fs.mkdirSync(logsDir,{recursive:true});
 fs.writeFileSync(configFile,JSON.stringify(c,null,2),{flag:'wx'});
 fs.copyFileSync(path.join(repo,'target/kitchen-table-api-0.1.0-SNAPSHOT.jar'),path.join(runtimeDir,jarName),fs.constants.COPYFILE_EXCL);c.jarSha=digest(path.join(runtimeDir,jarName));write(configFile,c);
 const envFile=path.join(dir,'postgres.env');fs.writeFileSync(envFile,`POSTGRES_DB=${c.dbName}\nPOSTGRES_USER=${c.dbUser}\nPOSTGRES_PASSWORD=${c.dbPassword}\n`,{flag:'wx'});
 d(['volume','create','--label','com.kitchentable.demo='+c.id,c.volume]);
 d(['run','-d','--name',c.container,'--label','com.kitchentable.demo='+c.id,'--restart','no','--env-file',envFile,'--publish','127.0.0.1::5432','--mount','type=volume,source='+c.volume+',target=/var/lib/postgresql/data','postgres:16-alpine']);
 c.phase='DATABASE_CREATED';write(configFile,c);return c;
}
async function serve(c,token){
 let child;const state={pid:process.pid,token,status:'INICIANDO',url:c.url,started:new Date().toISOString()};write(stateFile,state);
 try{
  if(c.jarSha!==digest(path.join(runtimeDir,jarName)))throw Error('JAR da demonstração foi alterado; inicialização interrompida.');
  await available(c.port);let container=inspect(c);if(!container.State.Running)d(['start',c.container]);container=inspect(c);const bind=container.NetworkSettings.Ports['5432/tcp'];if(bind.length!==1||bind[0].HostIp!=='127.0.0.1')throw Error('PostgreSQL não está isolado em loopback.');
  c.dbUrl='jdbc:postgresql://127.0.0.1:'+bind[0].HostPort+'/'+c.dbName;write(configFile,c);
  let pgReady=false;for(let i=0;i<60;i++){try{d(['exec',c.container,'pg_isready','-U',c.dbUser,'-d',c.dbName]);pgReady=true;break;}catch{await pause(1000);}}if(!pgReady)throw Error('PostgreSQL da demonstração não ficou pronto.');
  const stamp=new Date().toISOString().replaceAll(':','-'),out=fs.openSync(path.join(logsDir,'backend-'+stamp+'.log'),'a');
  const env={...process.env,DB_URL:c.dbUrl,DB_USER:c.dbUser,DB_PASSWORD:c.dbPassword,PORT:String(c.port),SERVER_ADDRESS:'127.0.0.1',KT_COOKIE_SECURE:'false',KT_SESSION_TIMEOUT:'30m',KT_SETUP_KEY:'',SPRING_APPLICATION_JSON:JSON.stringify({spring:{datasource:{url:c.dbUrl,username:c.dbUser,password:c.dbPassword},flyway:{enabled:true,url:c.dbUrl,user:c.dbUser,password:c.dbPassword,locations:['classpath:db/migration'],cleanDisabled:true},sql:{init:{mode:'never'}}},server:{address:'127.0.0.1',port:c.port,servlet:{session:{timeout:'30m',trackingModes:'cookie',cookie:{httpOnly:true,secure:false,sameSite:'lax'}}}}})};
  child=spawn(java,['-jar',path.join(runtimeDir,jarName),'--debug=false','--logging.level.org.springframework=INFO'],{cwd:repo,env,windowsHide:true,stdio:['ignore',out,out]});fs.closeSync(out);state.javaPid=child.pid;write(stateFile,state);
  let ready=false;for(let i=0;i<180;i++){if(child.exitCode!==null)throw Error('Backend encerrou; consulte o log privado.');if(await health(c)){ready=true;break;}await pause(1000);}if(!ready)throw Error('Backend não ficou disponível no prazo.');
  if(c.phase==='DATABASE_CREATED'){
   const cp=classpath();command(javac,['-encoding','UTF-8','-cp',cp,'-d',runtimeDir,path.join(scriptDir,'DemoBootstrap.java')]);
   command(java,['-cp',runtimeDir+path.delimiter+cp,'DemoBootstrap'],{input:JSON.stringify(c)});c.phase='IDENTITIES_CREATED';write(configFile,c);
  }
  if(c.phase==='IDENTITIES_CREATED'){const {prepare}=await import('./preparar.mjs');await prepare(c);c.phase='READY';write(configFile,c);}
  if(c.phase!=='READY')throw Error('Preparação parcial identificada; dados preservados para diagnóstico.');
  state.status='DISPONIVEL';write(stateFile,state);
  while(child.exitCode===null&&!fs.existsSync(stopFile))await pause(1000);
  if(child.exitCode!==null&&!fs.existsSync(stopFile))throw Error('Backend encerrou inesperadamente; dados permanecem no volume.');
  child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),pause(10000)]);
  inspect(c);d(['stop','--time','15',c.container]);state.status='PARADO';state.stopped=new Date().toISOString();write(stateFile,state);
 }catch(e){if(child&&child.exitCode===null)child.kill();state.status='ERRO';state.error=e.message;write(stateFile,state);}
 finally{if(fs.existsSync(stopFile))fs.unlinkSync(stopFile);if(fs.existsSync(lock)&&read(lock).token===token)fs.unlinkSync(lock);}
}
const action=process.argv[2];
try{
 if(action==='serve'){await serve(read(configFile),process.argv[3]);}
 else if(action==='start'){
  try{d(['info','--format','{{.ServerVersion}}']);}catch{throw Error('Docker Desktop indisponível. Abra o Docker Desktop, aguarde iniciar e tente novamente.');}const c=await create();if(fs.existsSync(stateFile)){const s=read(stateFile);if(supervisor(s)){if(s.status==='DISPONIVEL'&&await health(c)){console.log('Já está disponível: '+c.url);process.exit(0);}throw Error('A demonstração já tem um processo de inicialização; consulte STATUS.');}}
  if(fs.existsSync(lock)){const s=fs.existsSync(stateFile)?read(stateFile):null;if(supervisor(s)||Date.now()-fs.statSync(lock).mtimeMs<240000)throw Error('Inicialização já em andamento; aguarde e consulte STATUS.');fs.unlinkSync(lock);}
  if(fs.existsSync(stopFile))fs.unlinkSync(stopFile);
  const token=crypto.randomUUID();fs.writeFileSync(lock,JSON.stringify({token}),{flag:'wx'});
  const proc=spawn(process.execPath,[fileURLToPath(import.meta.url),'serve',token],{cwd:repo,windowsHide:true,detached:true,stdio:'ignore'});proc.unref();
  console.log('Iniciando somente a demonstração 2.8. Aguarde...');
  let ok=false;for(let i=0;i<240;i++){await pause(1000);if(!fs.existsSync(stateFile))continue;const s=read(stateFile);if(s.token!==token)continue;if(s.status==='ERRO')throw Error(s.error);if(s.status==='DISPONIVEL'){ok=true;break;}}if(!ok)throw Error('Inicialização ainda não confirmada. Consulte STATUS; não inicie outros servidores.');
  console.log('Disponível: '+c.url+'\nOperacional: '+c.url+'/operacional.html\nAcessos privados: '+accessFile+'\nBanco persistente exclusivo. Consulte o README.md e o LEIA-ME-DEMO.md.');
 }else if(action==='status'){
  if(!fs.existsSync(configFile)){console.log('Demonstração ainda não preparada.');process.exit(0);}const c=read(configFile),s=fs.existsSync(stateFile)?read(stateFile):{};const x=inspect(c);console.log(JSON.stringify({estado:s.status,supervisorAtivo:supervisor(s),backendSaudavel:supervisor(s)&&await health(c),url:c.url,container:c.container,banco:c.dbName,postgresAtivo:x.State.Running,volume:c.volume,base:c.base,acessos:accessFile},null,2));
 }else if(action==='stop'){
  const c=read(configFile),s=fs.existsSync(stateFile)?read(stateFile):{};inspect(c);
  if(supervisor(s)){fs.writeFileSync(stopFile,'Parada solicitada pelo proprietário');for(let i=0;i<45;i++){await pause(1000);if(!supervisor(s))break;}if(supervisor(s))throw Error('Parada não confirmada; nenhum outro processo será encerrado.');}
  else{const x=inspect(c);if(x.State.Running)d(['stop','--time','15',c.container]);}
  console.log('Demonstração parada. Banco e volume preservados; INICIAR retoma os mesmos dados.');
 }else throw Error('Use start, status ou stop.');
}catch(e){console.error('Demonstração: '+e.message);process.exitCode=1;}