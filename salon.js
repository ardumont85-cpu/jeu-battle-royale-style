// Salon en ligne sans compte : les joueurs sont reliés directement (WebRTC), en étoile autour de l'hôte.
// Même interface que le salon des pages Claude : join, presence, peers, onPeers, leave.
// PeerJS ne sert qu'à mettre les joueurs en relation à partir du code.
window.salonDirect=(()=>{
const LIB='https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js',SRI='sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const PREFIXE='dernier-debout-',MAX_INVITES=7,MAX_OCTETS=8192,SILENCE=9000;
const erreur=(code,m)=>Object.assign(Error(m||code),{code});
let lib;const charge=()=>lib||(lib=new Promise((ok,non)=>{const s=document.createElement('script');s.src=LIB;s.integrity=SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{lib=null;non(erreur('reseau'))};document.head.append(s)}));
const objet=v=>v&&typeof v==='object'&&!Array.isArray(v);
async function join(nom,hote){
 await charge();const id=PREFIXE+nom,pair=hote?new Peer(id):new Peer(),liens=new Map(),autres=new Map(),suivis=[];let moi={},seq=0,fini=false;
 const liste=()=>[{peer:pair.id,sameTab:true,isMe:true,presence:moi},...[...autres].map(([peer,presence])=>({peer,sameTab:false,isMe:false,presence}))];
 const annonce=(left=[])=>{if(!fini)for(const[f]of suivis)f({peers:liste(),joined:[],left,updated:[]})};
 // Chaque message porte l'état complet : un message perdu ou en retard est sans conséquence.
 const envoie=()=>{seq++;for(const[k,l]of liens){if(!l.c.open||l.c.dataChannel&&l.c.dataChannel.bufferedAmount>65536)continue;const m={q:seq,p:moi};if(hote)m.a=[...autres].filter(([o])=>o!==k).map(([o,p])=>[o,{n:p.n,s:p.s}]);try{l.c.send(m)}catch(e){console.warn(e)}}};
 const perdu=(k,c)=>{const l=liens.get(k);if(!l||c&&l.c!==c)return;liens.delete(k);try{l.c.close()}catch(e){}const p={peer:k,presence:autres.get(k)||{}};autres.delete(k);annonce([p]);if(hote)envoie()};
 const branche=c=>{const k=c.peer;liens.set(k,{c,q:0,vu:Date.now()});
  c.on('data',m=>{const l=liens.get(k);if(!l||l.c!==c||!objet(m))return;l.vu=Date.now();if(m.bye){perdu(k,c);return}if(!(m.q>l.q)||!objet(m.p)||JSON.stringify(m).length>MAX_OCTETS)return;l.q=m.q;
   if(hote){const p={...m.p};delete p.h;delete p.g;autres.set(k,p)}else{autres.clear();autres.set(k,m.p);if(Array.isArray(m.a))for(const e of m.a.slice(0,MAX_INVITES))if(Array.isArray(e)&&typeof e[0]==='string'&&objet(e[1]))autres.set(e[0],{n:e[1].n,s:e[1].s})}
   annonce()});
  c.on('close',()=>perdu(k,c));c.on('error',()=>perdu(k,c))};
 const ferme=()=>{if(fini)return;fini=true;clearInterval(pouls);removeEventListener('pagehide',ferme);for(const{c}of liens.values())try{c.send({bye:1})}catch(e){}setTimeout(()=>pair.destroy(),300)};
 const pouls=setInterval(()=>{const t=Date.now();for(const[k,l]of[...liens])if(t-l.vu>SILENCE)perdu(k);envoie();if(pair.disconnected&&!pair.destroyed)try{pair.reconnect()}catch(e){}},1000);
 addEventListener('pagehide',ferme);
 try{await new Promise((ok,non)=>{const garde=setTimeout(()=>non(erreur('reseau')),20000),bon=()=>{clearTimeout(garde);ok()};
  pair.on('error',e=>{clearTimeout(garde);non(erreur(e.type==='peer-unavailable'?'introuvable':e.type==='unavailable-id'?'pris':'reseau',e.message))});
  if(hote){pair.on('open',bon);pair.on('connection',c=>c.on('open',()=>{if(fini||liens.size>=MAX_INVITES){c.send({plein:1});setTimeout(()=>c.close(),500);return}branche(c);envoie();annonce()}))}
  else pair.on('open',()=>{const c=pair.connect(id,{serialization:'json',reliable:false});c.on('data',m=>{if(objet(m)&&m.plein){clearTimeout(garde);non(erreur('plein'))}else if(objet(m)&&m.q)bon()});c.on('open',()=>{branche(c);envoie()})})})}
 catch(e){ferme();throw e}
 return{presence:async p=>{const n={...moi};for(const k in p)p[k]===null?delete n[k]:n[k]=p[k];if(JSON.stringify(n).length>MAX_OCTETS)throw Error('trop gros');moi=n;envoie();setTimeout(annonce,0)},peers:liste,onPeers:(f,g)=>{const s=[f,g];suivis.push(s);setTimeout(annonce,0);return()=>suivis.splice(suivis.indexOf(s),1)},leave:async()=>ferme()}
}
return{join}})();
