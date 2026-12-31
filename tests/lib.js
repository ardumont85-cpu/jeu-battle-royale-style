// Outils communs : petit serveur local, navigateur, vérifications.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const RACINE=path.join(__dirname,'..'),O=path.join(__dirname,'captures')+path.sep,MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8'};
fs.mkdirSync(O,{recursive:true});exports.O=O;
exports.verifie=(nom,ok,detail='')=>{console.log((ok?'  ok     ':'  ECHEC  ')+nom+(detail===''?'':' : '+detail));if(!ok)process.exitCode=1};
// f reçoit une fonction qui ouvre le jeu dans un nouvel onglet du même navigateur
exports.session=async(options,f,init)=>{
 const srv=http.createServer((q,r)=>{const n=q.url==='/'?'index.html':path.basename(q.url.split('?')[0]),p=path.join(RACINE,n);if(!MIME[path.extname(n)]||!fs.existsSync(p)){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':MIME[path.extname(n)]});fs.createReadStream(p).pipe(r)});
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));let b;
 try{b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const c=await b.newContext(options);if(init)await c.addInitScript(init);
  const erreurs=[];await f(async(nom='page')=>{const p=await c.newPage();p.on('pageerror',e=>erreurs.push(nom+' '+e.stack.slice(0,500)));p.on('console',m=>m.type()==='error'&&!/favicon|404|wss:.*(emqx|hivemq|mosquitto)/.test(m.text())&&erreurs.push(nom+' '+m.text().slice(0,300)));await p.goto('http://127.0.0.1:'+srv.address().port+'/');await p.waitForFunction(()=>window.jeu,null,{timeout:30000});return p});
  exports.verifie('aucune erreur dans la page',!erreurs.length,erreurs.slice(0,3).join('\n'));
 }catch(e){exports.verifie('test mené à son terme',false,e.message.slice(0,500))}finally{if(b)await b.close();srv.close()}};
exports.run=(options,f)=>exports.session(options,async ouvre=>{const p=await ouvre();await p.waitForTimeout(1500);await f(p)});
