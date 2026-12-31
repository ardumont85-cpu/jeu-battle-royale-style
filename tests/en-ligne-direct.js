// En ligne sans compte, par le lien d'invitation. Sans argument : liaison directe (demande Internet).
// Avec « relais » : liaison directe coupée comme en 4G/5G, tout passe par un relais MQTT local.
const {session,verifie}=require('./lib'),RELAIS=process.argv[2]==='relais';
(async()=>{let url='',srv,aedes;if(RELAIS){const{Aedes}=require('aedes'),{WebSocketServer,createWebSocketStream}=require('ws');aedes=await Aedes.createBroker();srv=new WebSocketServer({port:0,host:'127.0.0.1',handleProtocols:()=>'mqtt'});await new Promise(f=>srv.on('listening',f));srv.on('connection',(w,q)=>aedes.handle(createWebSocketStream(w),q));url='ws://127.0.0.1:'+srv.address().port}
const regle=p=>p.evaluate(u=>{jeu.X.render=()=>{};if(u){salonDirect.reglages.direct=false;salonDirect.reglages.relais=[u]}},url);
await session({viewport:{width:640,height:480}},async ouvre=>{
const mk=async n=>{const p=await ouvre(n);await regle(p);return p},A=await mk('Alice'),B=await mk('Bob');
await A.click('#friends');await A.fill('#nick','Alice');await A.click('#mk');await A.waitForSelector('#lroom:not([hidden])',{timeout:25000}).catch(async()=>{throw Error('salon non créé : '+await A.textContent('#lmsg'))});const code=await A.textContent('#code');verifie('salon créé',/^[A-Z0-9]{4}$/.test(code),code);
await B.click('#friends');await B.fill('#nick','Bob');await B.fill('#jcode',code==='ZZZZ'?'YYYY':'ZZZZ');await B.click('#jn');await B.waitForFunction(()=>/Aucune partie/.test(document.getElementById('lmsg').textContent),null,{timeout:36000}).then(()=>verifie('mauvais code signalé',true),()=>verifie('mauvais code signalé',false));
await B.evaluate(c=>{location.hash=c;location.reload()},code);await B.waitForFunction(()=>window.jeu&&!document.getElementById('lobby').hidden);await regle(B);verifie('le lien remplit le code',await B.inputValue('#jcode')===code);
await B.click('#jn');await B.waitForSelector('#lroom:not([hidden])',{timeout:25000}).catch(async()=>{throw Error('entrée refusée : '+await B.textContent('#lmsg'))});await A.waitForFunction(()=>!document.getElementById('lgo').disabled,null,{timeout:10000});verifie("l'hôte voit l'invité",/Bob/.test(await A.textContent('#plist')));verifie("l'invité voit l'hôte",/Alice/.test(await B.textContent('#plist')));
{const v=RELAIS?'relais':'directe';verifie('connexion '+v,await B.waitForFunction(v=>document.getElementById('voie').textContent.includes(v),v,{timeout:8000}).then(()=>true,()=>false),await B.textContent('#voie'))}
await A.click('#lgo');await B.waitForFunction(()=>jeu.G.client&&jeu.G.mode==='jeu',null,{timeout:10000});verifie("partie lancée chez l'invité",true);
await A.waitForFunction(()=>Math.hypot(jeu.G.me.x,jeu.G.me.z)<50,null,{timeout:20000});await B.evaluate(()=>{if(jeu.G.me.st==='avion')dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true}))});
await B.waitForFunction(()=>jeu.G.me.st==='sol',null,{timeout:30000});const s=await Promise.all([A,B].map(p=>p.evaluate(()=>[jeu.G.ents[1].x,jeu.G.ents[1].z])));verifie('positions synchronisées',Math.hypot(s[0][0]-s[1][0],s[0][1]-s[1][1])<2,JSON.stringify(s));
await A.close();await B.waitForFunction(()=>/est parti/.test(document.getElementById('lmsg').textContent),null,{timeout:25000}).then(()=>verifie("départ de l'hôte annoncé",true),()=>verifie("départ de l'hôte annoncé",false))});
if(srv){for(const w of srv.clients)w.terminate();srv.close();aedes.close()}})();
