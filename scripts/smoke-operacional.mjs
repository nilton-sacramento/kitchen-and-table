import { prepararCaixa, smokeCaixa } from './smoke-caixa.mjs';
import { prepararPedidos, smokePedidos } from './smoke-pedidos.mjs';
import { prepararCardapio, smokeCardapioOperacional } from './smoke-cardapio.mjs';
import { prepararMesas, smokeMesasComandas } from './smoke-mesas-comandas.mjs';
// Extensao do smoke principal: API real, Chrome e PostgreSQL 16 descartavel.
export async function smokeOperational({fixture,targetLink,credential,cdp,evaluate,wait,press,pause,pass,ownerEval,artifacts,fs,path}) {
  const base=`/api/v1/estabelecimentos/${fixture.estabelecimentoId}/seguranca-operacional`;
  async function security(suffix,method='GET',body){
    return ownerEval(`(async()=>{const c=await(await fetch('/api/v1/auth/csrf')).json();const r=await fetch(${JSON.stringify(base+suffix)},{method:${JSON.stringify(method)},headers:{[c.headerName]:c.token,'Content-Type':'application/json'},${body===undefined?'':`body:JSON.stringify(${JSON.stringify(body)}),`}});return {status:r.status,body:await r.json()}})()`);
  }
  // O retorno da administracao ja pode restaurar Funcionarios pela URL.
  // Nao iniciar outra navegacao: a tabela anterior poderia existir enquanto
  // openPage ainda revalida a sessao e depois descarta o editor recem-aberto.
  await wait("!document.getElementById('app-view').hidden",'administracao pronta para PIN');
  await prepararCardapio({fixture,evaluate,wait,cdp,pause,pass,artifacts,fs,path});
  await prepararMesas({fixture,targetLink,evaluate,wait,ownerEval,pass,cdp});
  const preparedPedidos=await prepararPedidos({fixture,targetLink,ownerEval});
  const preparedCaixa=await prepararCaixa({fixture,prepared:preparedPedidos,evaluate,wait,pass});
  if(await evaluate("document.getElementById('employee-view').hidden")){
    await evaluate("document.querySelector('[data-page=funcionarios]').click();true");
  }
  await wait("!document.getElementById('app-view').hidden && !document.getElementById('employee-view').hidden && !!document.querySelector('.employee-table')",'equipe atual para PIN');
  async function openSecurity(name){
    await evaluate(`var row=[...document.querySelectorAll('.employee-table tbody tr')].find(r=>r.textContent.includes(${JSON.stringify(name)}));var trigger=row.querySelector('button[data-focus$=":Segurança operacional"]');trigger.focus();trigger.click();true`);
    await wait("!!document.getElementById('security-pin')",'editor de PIN');
  }
  for(const [name,pin] of [['Funcionario permissoes',credential.pin],['ZZZ Gerente de teste',credential.secondPin]]){
    await openSecurity(name);
    await evaluate(`document.getElementById('security-pin').value=${JSON.stringify(pin)};document.getElementById('security-pin-confirm').value=${JSON.stringify(pin)};document.querySelector('.employee-form').requestSubmit();true`);
    await wait("document.querySelector('[data-message]')?.textContent.startsWith('PIN atualizado.') && !document.getElementById('security-pin')",'definicao real de PIN');
  }
  await evaluate("[...document.querySelectorAll('#employee-view button')].find(b=>b.textContent==='Inatividade operacional').click();true");
  await wait("!!document.getElementById('security-idle')",'configuracao de inatividade');
  if(await evaluate("document.getElementById('security-idle').value")!=='300')throw new Error('Prazo padrao inesperado');
  await evaluate("document.getElementById('security-idle').value='30';document.querySelector('.employee-form').requestSubmit();true");
  await wait("document.querySelector('[data-message]')?.textContent==='Prazo de inatividade atualizado.'",'prazo no banco descartavel');
  await openSecurity('Funcionario permissoes');
  for(const [label,width,height] of [['desktop',1366,900],['tablet',768,1024],['mobile',360,800]]){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});await pause(100);
    if(!await evaluate('document.documentElement.scrollWidth<=innerWidth+2'))throw new Error(`Editor PIN transborda em ${label}`);
    const shot=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await fs.writeFile(path.join(artifacts,`seguranca-${label}.png`),Buffer.from(shot.data,'base64'));
  }
  await evaluate("document.getElementById('security-pin').focus();true");await press('Escape','Escape',27);
  if(!await evaluate("document.querySelector('[data-editor]').hidden && document.activeElement.textContent==='Segurança operacional'"))throw new Error('Foco do editor PIN perdido');
  await evaluate("[...document.querySelectorAll('#employee-view button')].find(b=>b.textContent==='Eventos de segurança').click();true");
  await wait("document.querySelector('.employee-form')?.textContent.includes('PIN DEFINIDO')",'eventos reais de seguranca');
  pass('PIN: definicao e politica reais, eventos, teclado e editor desktop/tablet/360px');
  await evaluate("document.getElementById('logout').click();true");await wait("!document.getElementById('login-view').hidden",'sair da administracao antes do PIN');
  await cdp('Page.navigate',{url:fixture.url+'/operacional.html'});
  await wait("document.getElementById('op-enter') && !document.getElementById('op-enter').disabled",'entrada operacional');
  async function login(link,pin,unit=fixture.estabelecimentoId){
    await evaluate(`document.getElementById('op-unit').value=${JSON.stringify(unit)};document.getElementById('op-person').value=${JSON.stringify(link)};document.getElementById('op-pin').value=${JSON.stringify(pin)};document.getElementById('op-form').requestSubmit();true`);
  }
  async function unlocked(name){await wait(`!document.getElementById('op-protected').hidden && document.getElementById('op-protected').textContent.includes(${JSON.stringify(name)})`,'operador validado');if(!await evaluate("document.getElementById('op-pin').value===''") )throw new Error('PIN permaneceu no campo');}
  async function locked(){await wait("document.getElementById('op-protected').hidden && document.getElementById('op-protected').textContent==='' && !document.getElementById('op-locked').hidden",'dados operacionais ocultos');}
  for(const [label,width,height] of [['desktop',1366,900],['tablet',768,1024],['mobile',360,800]]){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});await pause(100);
    if(!await evaluate("document.documentElement.scrollWidth<=innerWidth+2 && document.getElementById('op-pin').type==='password' && document.getElementById('op-pin').inputMode==='numeric'"))throw new Error(`Entrada PIN inadequada em ${label}`);
    const shot=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await fs.writeFile(path.join(artifacts,`operacional-bloqueado-${label}.png`),Buffer.from(shot.data,'base64'));
  }
  await login(targetLink,credential.pin);await unlocked('Funcionario permissoes');
  await smokeMesasComandas({fixture,targetLink,credential,login,cdp,evaluate,wait,pass,pause,artifacts,fs,path});
  await smokeCardapioOperacional({evaluate,wait,cdp,pause,pass,artifacts,fs,path});
  await smokePedidos({fixture,targetLink,credential,prepared:preparedPedidos,login,evaluate,wait,cdp,pause,pass,artifacts,fs,path});
  await smokeCaixa({fixture,targetLink,credential,prepared:preparedPedidos,finance:preparedCaixa,login,evaluate,wait,ownerEval,cdp,pause,pass,artifacts,fs,path});
  for(const [label,width,height] of [['desktop',1366,900],['tablet',768,1024],['mobile',360,800]]){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});await pause(100);
    if(!await evaluate('document.documentElement.scrollWidth<=innerWidth+2'))throw new Error(`Operacional transborda em ${label}`);
    const shot=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await fs.writeFile(path.join(artifacts,`operacional-${label}.png`),Buffer.from(shot.data,'base64'));
  }
  await cdp('Page.reload');await unlocked('Funcionario permissoes');
  if(!await evaluate("(async()=>{const m=await import('/assets/operacional.js');const v=m.createOperationalDrafts();v.bind('A:pessoa');v.set('rascunho',{texto:'teste descartavel'});v.lock();let negado=false;try{v.get('rascunho')}catch{negado=true}v.bind('A:pessoa');const preservado=v.get('rascunho').texto==='teste descartavel';v.bind('B:outra');return negado&&preservado&&v.get('rascunho')===undefined&&localStorage.length===0&&sessionStorage.length===0})()"))throw new Error('Isolamento dos rascunhos ou armazenamento incorreto');
  pass('PIN: login real, F5, tres resolucoes e rascunho em memoria isolado');
  if(!await evaluate("(async()=>{const m=await import('/assets/operacional.js');const v=new Map();const storage={getItem:k=>v.get(k)||null,setItem:(k,x)=>v.set(k,x),removeItem:k=>v.delete(k)};const a=m.createOperationalLockState(storage);if(a.required)return false;a.require();if([...v.values()].some(x=>x!=='1'))return false;const b=m.createOperationalLockState(storage);if(!b.required)return false;b.confirmPin();return v.size===0&&m.createOperationalLockState(null).required})()"))throw new Error('Marca de bloqueio nao e booleana ou armazenamento indisponivel abre acesso');
  await evaluate("document.querySelector('#op-protected button').focus();true");await pause(5200);
  if(!await evaluate("document.activeElement===document.querySelector('#op-protected button')"))throw new Error('Polling removeu foco do teclado');
  // Alternar abas não deve bloquear a sessão nem renovar o prazo de inatividade.
  const outraAba=await cdp('Target.createTarget',{url:'about:blank',background:false});
  try{
    await wait("document.visibilityState==='hidden'",'aba operacional em segundo plano');
    await pause(600);
    await cdp('Page.bringToFront');
    await wait("document.visibilityState==='visible'",'retorno a aba operacional');
    await unlocked('Funcionario permissoes');
    if(await evaluate("(async()=>(await fetch('/api/v1/operacional/contexto')).status)()")!==200)throw new Error('Alternar abas bloqueou a sessao no servidor');
    pass('PIN: alternancia real de abas preserva sessao valida');
  }finally{await cdp('Target.closeTarget',{targetId:outraAba.targetId});}
  // Regressao: bloquear sem rede nao pode ser contornado por F5 ao reconectar.
  await cdp('Network.enable');
  await cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await evaluate("[...document.querySelectorAll('#op-protected button')].find(b=>b.textContent==='Bloquear agora').click();true");
  await locked();await wait("!document.getElementById('op-error').hidden && !document.getElementById('op-enter').disabled",'bloqueio sem conexao');
  await cdp('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await cdp('Page.reload');await wait("document.getElementById('op-enter') && !document.getElementById('op-enter').disabled",'retorno da conexao');
  await pause(500);
  if(!await evaluate("document.getElementById('op-protected').hidden"))throw new Error('F5 contornou bloqueio que falhou por falta de rede');
  if(await evaluate("(async()=>(await fetch('/api/v1/operacional/contexto')).status)()")!==423)throw new Error('Reconexao nao confirmou bloqueio no backend');
  await login(targetLink,credential.pin);await unlocked('Funcionario permissoes');
  pass('PIN: bloqueio offline permanece apos reconexao/F5 e exige novo PIN');
  // Nao gerar eventos de atividade: GET de verificacao nao deve renovar o prazo.
  await pause(31500);await locked();
  if(await evaluate("(async()=>(await fetch('/api/v1/operacional/contexto')).status)()")!==423)throw new Error('Backend aceitou sessao inativa');
  await cdp('Page.reload');await wait("document.getElementById('op-enter') && !document.getElementById('op-enter').disabled",'F5 bloqueado');await locked();
  pass('PIN: inatividade real em 30s bloqueia UI e backend; F5 nao reabre');
  await login(targetLink,credential.pin);await unlocked('Funcionario permissoes');
  let state=await security(`/funcionarios/${targetLink}`);let result=await security(`/funcionarios/${targetLink}/bloqueio`,'PUT',{bloqueado:true,versao:state.body.versao});if(result.status!==200)throw new Error('Bloqueio remoto rejeitado');
  await locked();state=await security(`/funcionarios/${targetLink}`);result=await security(`/funcionarios/${targetLink}/bloqueio`,'PUT',{bloqueado:false,versao:state.body.versao});if(result.status!==200)throw new Error('Desbloqueio remoto rejeitado');
  if(await evaluate("(async()=>(await fetch('/api/v1/operacional/contexto')).status)()")!==423)throw new Error('Desbloqueio administrativo reviveu sessao');
  const wrong=credential.pin==='999999'?'888888':'999999';
  for(let i=0;i<3;i++){await login(targetLink,wrong);await wait("!document.getElementById('op-error').hidden && !document.getElementById('op-enter').disabled",'PIN incorreto');}
  state=await security(`/funcionarios/${targetLink}`);if(!state.body.bloqueado||state.body.tentativasRestantes!==0)throw new Error('Tres falhas nao bloquearam persistentemente');
  await login(targetLink,credential.pin);await wait("!document.getElementById('op-error').hidden && !document.getElementById('op-enter').disabled",'PIN correto enquanto bloqueado');await locked();
  await security(`/funcionarios/${targetLink}/bloqueio`,'PUT',{bloqueado:false,versao:state.body.versao});
  await login(targetLink,credential.pin);await unlocked('Funcionario permissoes');
  pass('PIN: bloqueio remoto, tres erros persistentes e desbloqueio autorizado com nova identificacao');
  await evaluate("[...document.querySelectorAll('#op-protected button')].find(b=>b.textContent==='Trocar operador').click();true");await locked();
  await wait("!document.getElementById('op-enter').disabled",'troca de operador pronta');if(!await evaluate("document.getElementById('op-person').value===''"))throw new Error('Troca manteve identidade anterior');await login(fixture.managerVinculo,credential.secondPin);await unlocked('ZZZ Gerente de teste');
  if(await evaluate("(async()=>(await fetch('/api/v1/estabelecimentos')).status)()")!==403)throw new Error('PIN de gerente elevou autenticacao administrativa');
  // Observar um polling real concluido antes de rotacionar a sessao. Uma consulta
  // em voo com o principal anterior pode receber sessao revogada e bloquear com
  // mensagem generica valida, sem exercitar o ramo especifico "outra aba".
  // Nao suprimir polling, simular respostas ou alterar a protecao da aplicacao.
  const polled=await evaluate("(async()=>{const original=window.fetch;let timeout;try{return await new Promise((resolve,reject)=>{timeout=setTimeout(()=>reject(Error('Polling real nao observado')),12000);window.fetch=async(...args)=>{const response=await original(...args);if(new URL(String(args[0]),location.href).pathname==='/api/v1/operacional/sessao'){window.fetch=original;resolve(response.status);}return response;};});}finally{clearTimeout(timeout);window.fetch=original;}})()");
  if(polled!==200)throw new Error('Sessao nao foi revalidada antes da troca');
  // Outra aba usa o mesmo cookie; a aba anterior nao deve adotar o novo operador sem PIN.
  const swapped=await evaluate(`(async()=>{const c=await(await fetch('/api/v1/auth/csrf')).json();return(await fetch('/api/v1/operacional/entrar',{method:'POST',headers:{[c.headerName]:c.token,'Content-Type':'application/json'},body:JSON.stringify({estabelecimentoId:${JSON.stringify(fixture.estabelecimentoId)},identificacao:${JSON.stringify(targetLink)},pin:${JSON.stringify(credential.pin)}})})).status})()`);
  if(swapped!==204)throw new Error('Simulacao de troca em outra aba rejeitada');
  await locked();if(!await evaluate("document.getElementById('op-state').textContent.includes('outra aba')"))throw new Error('Troca em outra aba nao exigiu identificacao');
  if(!await evaluate("document.getElementById('op-pin').value==='' && sessionStorage.getItem('kt.operational.locked')==='1'"))throw new Error('Troca nao exigiu PIN com bloqueio local persistente');
  await login(fixture.managerVinculo,credential.secondPin);await unlocked('ZZZ Gerente de teste');
  if(!await evaluate("document.getElementById('op-pin').value==='' && sessionStorage.getItem('kt.operational.locked')===null"))throw new Error('Nova identificacao nao limpou PIN ou bloqueio local');
  pass('PIN: mudanca de operador em outra aba nao substitui identidade exibida');
  const events=await security('/eventos');if(!events.body.some(e=>e.tipo==='OPERACIONAL_TROCA_OPERADOR')||!events.body.some(e=>e.tipo==='OPERACIONAL_TENTATIVAS_BLOQUEADO'))throw new Error('Auditoria operacional incompleta');
  // Ordem deterministica: logout deve aguardar o login em voo e invalidar a sessao resultante.
  await evaluate("[...document.querySelectorAll('#op-protected button')].find(b=>b.textContent==='Bloquear agora').click();true");await locked();await wait("!document.getElementById('op-enter').disabled",'preparar login concorrente');
  await evaluate("window.ktNativeFetch=window.fetch;window.ktEntrySeen=false;window.ktLogoutSeen=false;window.fetch=async(input,options)=>{if(String(input).endsWith('/operacional/entrar')){window.ktEntrySeen=true;await new Promise(resolve=>window.ktReleaseEntry=resolve);}const r=await window.ktNativeFetch(input,options);if(String(input).endsWith('/auth/logout')){window.ktLogoutSeen=true;await new Promise(resolve=>window.ktReleaseLogout=resolve);}return r;};true");
  await login(fixture.managerVinculo,credential.secondPin);await wait("window.ktEntrySeen===true",'login em voo');
  await evaluate("document.getElementById('op-exit').click();true");await pause(250);
  if(await evaluate("window.ktLogoutSeen"))throw new Error('Logout ultrapassou login pendente');
  await evaluate("window.ktReleaseEntry();true");await wait("window.ktLogoutSeen===true",'logout posterior ao login');
  await evaluate("window.ktReleaseLogout();true");await wait("document.getElementById('op-enter') && !document.getElementById('op-enter').disabled",'logout operacional');await locked();
  pass('PIN: logout aguarda login pendente e encerra a sessao resultante');
  await cdp('Page.reload');await wait("document.getElementById('op-enter') && !document.getElementById('op-enter').disabled",'F5 apos logout operacional');
  if(await evaluate("(async()=>(await fetch('/api/v1/operacional/contexto')).status)()")!==401)throw new Error('Logout operacional nao encerrou autenticacao');
  pass('PIN: troca auditada, gerente sem elevacao e logout real');
  // Retornar a sessao administrativa para os testes originais de logout/senha.
  await evaluate(`(async()=>{const c=await(await fetch('/api/v1/auth/csrf')).json();return(await fetch('/api/v1/auth/login',{method:'POST',headers:{[c.headerName]:c.token},body:new URLSearchParams({email:${JSON.stringify(credential.email)},password:${JSON.stringify(credential.password)}})})).status})()`);
  await cdp('Page.navigate',{url:fixture.url});await wait("!document.getElementById('app-view').hidden",'administracao preservada apos PIN');
}