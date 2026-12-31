// Salon en ligne sans compte, en étoile autour de l'hôte. Même interface que le salon des pages Claude.
// Deux chemins en parallèle : liaison directe (WebRTC, mise en relation par PeerJS) et relais (MQTT sur WebSocket).
// Le relais sert quand la liaison directe est impossible, ce qui est fréquent en 4G et 5G.
window.salonDirect=(()=>{
const CDN='https://cdnjs.cloudflare.com/ajax/libs/',LIBS={Peer:[CDN+'peerjs/1.5.4/peerjs.min.js','sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR'],mqtt:[CDN+'mqtt/5.10.1/mqtt.min.js','sha384-u4uqeACkFcoKl57rBQJHVGDd1pqhW4w8X3WjTu1ZksPdxoLqdt34jpoNkJisE25W']};
// direct et relais se règlent depuis les tests
const reglages={direct:true,relais:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt']};
const PREFIXE='dernier-debout-',MAX_INVITES=7,MAX_OCTETS=8192,ATTENTE=30000;
const SILENCE_JEU=12000,SILENCE_SALON=60000,DIRECT_MUET=3500; // au salon, on laisse le temps d'aller envoyer le lien dans une autre appli
const erreur=(code,m)=>Object.assign(Error(m||code),{code}),objet=v=>v&&typeof v==='object'&&!Array.isArray(v);
const libs={},charge=n=>libs[n]||(libs[n]=new Promise((ok,non)=>{const s=document.createElement('script');[s.src,s.integrity]=LIBS[n];s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{delete libs[n];non(erreur('reseau'))};document.head.append(s)}));
async function join(nom,hote){
 const idHote=PREFIXE+nom,id=hote?idHote:PREFIXE+crypto.randomUUID(),base='dernier-debout/2/'+nom+'/';
 const liens=new Map(),autres=new Map(),suivis=[],relais=[];let pair,moi={},seq=0,fini=false,verrou,entre,refuse;const pret=new Promise((ok,non)=>{entre=ok;refuse=non});pret.catch(()=>{});
 const liste=()=>[{peer:id,sameTab:true,isMe:true,presence:moi},...[...autres].map(([peer,presence])=>({peer,sameTab:false,isMe:false,presence}))];
 const annonce=(left=[])=>{if(!fini)for(const[f]of suivis)f({peers:liste(),joined:[],left,updated:[]})};
 const vivant=l=>l.c&&l.c.open&&Date.now()-l.vuDirect<DIRECT_MUET;
 const publie=(r,sujet,m)=>{if(r.connected)r.publish(base+sujet,JSON.stringify(m))};
 // Chaque message porte l'état complet : un message perdu, doublé ou en retard est sans conséquence.
 const envoie=()=>{if(fini)return;const m={q:++seq,p:moi},parRelais=new Set();
  if(hote)m.a=[...autres].map(([o,p])=>[o,{n:p.n,s:p.s}]);else if(!liens.size){for(const r of relais)publie(r,'h',{...m,f:id});return}
  for(const l of liens.values()){if(l.c&&l.c.open&&!(l.c.dataChannel&&l.c.dataChannel.bufferedAmount>65536))try{if(vivant(l)||seq%10===0)l.c.send(m)}catch(e){console.warn(e)}if(!vivant(l))for(const r of l.r&&l.r.connected?[l.r]:relais)parRelais.add(r)}
  for(const r of parRelais)publie(r,hote?'g':'h',hote?m:{...m,f:id})};
 const perdu=k=>{if(!liens.has(k))return;const l=liens.get(k);liens.delete(k);try{l.c&&l.c.close()}catch(e){}const p={peer:k,presence:autres.get(k)||{}};autres.delete(k);if(!hote)autres.clear();annonce([p]);if(hote)envoie()};
 const recoit=(k,m,c,r)=>{if(fini||!objet(m))return;if(!hote&&m.plein){if(m.plein===id)refuse(erreur('plein'));return}
  let l=liens.get(k);if(m.bye){if(l&&(!m.q||m.q>l.q))perdu(k);return}
  if(!Number.isFinite(m.q)||!objet(m.p)||JSON.stringify(m).length>MAX_OCTETS)return;
  if(!l){if(hote&&liens.size>=MAX_INVITES){if(c)c.send({plein:k});else publie(r,'g',{plein:k});return}liens.set(k,l={q:0,vu:0,vuDirect:0,c:null,r:null})}
  const neuf=!l.vu;l.vu=Date.now();if(c){l.c=c;l.vuDirect=l.vu}else l.r=r;if(m.q<=l.q)return;l.q=m.q;
  if(hote){const p={...m.p};delete p.h;delete p.g;autres.set(k,p);if(neuf)envoie()}
  else{autres.clear();autres.set(k,m.p);if(Array.isArray(m.a))for(const e of m.a.slice(0,MAX_INVITES))if(Array.isArray(e)&&typeof e[0]==='string'&&e[0]!==id&&objet(e[1]))autres.set(e[0],{n:e[1].n,s:e[1].s});entre()}
  annonce()};
 // --- liaison directe
 const ecoute=c=>{c.on('data',m=>recoit(c.peer,m,c));c.on('open',()=>{if(fini)return;const l=liens.get(c.peer);if(l)l.c=c;try{c.send({q:++seq,p:moi})}catch(e){}});c.on('error',()=>{});c.on('close',()=>{const l=liens.get(c.peer);if(l&&l.c===c)l.vuDirect=0})};
 const appelle=()=>{if(fini||hote||!pair||!pair.open||liens.size&&[...liens.values()][0].c)return;ecoute(pair.connect(idHote,{serialization:'json',reliable:false}))};
 const ouvreDirect=async()=>{await charge('Peer');if(fini)return;await new Promise((ok,non)=>{pair=new Peer(id,{config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}});pair.on('open',()=>{ok();appelle()});pair.on('connection',ecoute);pair.on('error',e=>{if(e.type==='unavailable-id')non(erreur('pris'));else if(e.type==='peer-unavailable')setTimeout(appelle,3000);else non(erreur('reseau',e.message))})})};
 // --- relais : tous les serveurs sont essayés, le premier qui met en contact sert
 const ouvreRelais=async()=>{await charge('mqtt');if(fini)return;await new Promise((ok,non)=>{let n=reglages.relais.length;if(!n)non(erreur('reseau'));for(const u of reglages.relais){const r=mqtt.connect(u,{clientId:'dd'+Math.random().toString(36).slice(2,14),clean:true,keepalive:30,connectTimeout:8000,reconnectPeriod:4000,queueQoSZero:false});let vu=0;relais.push(r);
   r.on('error',()=>{});r.on('close',()=>{if(!vu++&&!--n)non(erreur('reseau'))});r.on('connect',()=>r.subscribe(base+(hote?'h':'g'),e=>{if(!e){ok();if(!hote)envoie()}}));
   r.on('message',(_,o)=>{if(o.length>MAX_OCTETS)return;let m;try{m=JSON.parse(o.toString())}catch(e){return}if(!objet(m))return;if(!hote)recoit(idHote,m,null,r);else if(typeof m.f==='string'&&m.f.startsWith(PREFIXE)&&m.f.length<80)recoit(m.f,m,null,r)})}})};
 const garde=()=>{if(!fini&&document.visibilityState==='visible'){if(navigator.wakeLock)navigator.wakeLock.request('screen').then(v=>fini?v.release():verrou=v).catch(()=>{});for(const l of liens.values())l.vu=Date.now();envoie()}};
 const ferme=()=>{if(fini)return;const m={q:++seq,bye:1,f:id};for(const l of liens.values()){try{l.c&&l.c.open&&l.c.send(m)}catch(e){}if(l.r)publie(l.r,hote?'g':'h',m)}fini=true;clearInterval(pouls);removeEventListener('pagehide',ferme);document.removeEventListener('visibilitychange',garde);if(verrou)verrou.release().catch(()=>{});setTimeout(()=>{if(pair)pair.destroy();for(const r of relais)r.end(true)},400)};
 let tic=Date.now();const pouls=setInterval(()=>{const t=Date.now();if(t-tic>5000)for(const l of liens.values())l.vu=t;tic=t; // de retour de veille : on laisse aux autres le temps de répondre
  const jeu=moi.g||[...autres.values()].some(p=>p.g);for(const[k,l]of[...liens])if(t-l.vu>(jeu?SILENCE_JEU:SILENCE_SALON))perdu(k);envoie();if(pair&&pair.disconnected&&!pair.destroyed)try{pair.reconnect()}catch(e){}},1000);
 addEventListener('pagehide',ferme);document.addEventListener('visibilitychange',garde);garde();
 try{const voies=[ouvreRelais()];if(reglages.direct)voies.push(ouvreDirect());
  const uneVoie=Promise.any(voies).catch(e=>{throw e.errors.find(x=>x.code==='pris')||e.errors[0]});
  if(hote){let h;await Promise.race([uneVoie,new Promise((_,non)=>h=setTimeout(()=>non(erreur('reseau')),20000))]);clearTimeout(h);if(reglages.direct)await Promise.race([voies[1].catch(e=>{if(e.code==='pris')throw e}),new Promise(f=>setTimeout(f,1500))])}
  else{let h;uneVoie.catch(refuse);await Promise.race([pret,new Promise((_,non)=>h=setTimeout(()=>non(erreur('introuvable')),ATTENTE))]);clearTimeout(h)}}
 catch(e){ferme();throw e}
 return{presence:async p=>{const n={...moi};for(const k in p)p[k]===null?delete n[k]:n[k]=p[k];if(JSON.stringify(n).length>MAX_OCTETS)throw Error('trop gros');moi=n;envoie();setTimeout(annonce,0)},peers:liste,onPeers:(f,g)=>{const s=[f,g];suivis.push(s);setTimeout(annonce,0);return()=>suivis.splice(suivis.indexOf(s),1)},leave:async()=>ferme(),
  voie:()=>{const l=[...liens.values()];return!l.length?'':l.every(vivant)?'direct':'relais'}}
}
return{join,reglages}})();
