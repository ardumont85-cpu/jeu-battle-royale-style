// Toutes les cartes : coffres et butin accessibles, partie complète entre bots, mémoire stable.
const {run,verifie}=require('./lib');
run({viewport:{width:300,height:200}},async p=>{await p.evaluate(()=>{jeu.X.render=()=>{}});const n=await p.evaluate(()=>CARTES.length);
for(let k=0;k<n;k++){const r=await p.evaluate(k=>{const t0=performance.now();jeu.batir(k);const ms=performance.now()-t0,M=jeu.monde(),S=240,H=120,vu=new Uint8Array(S*S);
  // zone reliée au plus grand espace libre
  let best=0,racine=-1;for(let s=0;s<S*S;s++){if(M.nav[s]||vu[s])continue;let q=[s],c=0;vu[s]=1;while(q.length){const i=q.pop();c++;for(const d of[1,-1,S,-S])if(!M.nav[i+d]&&!vu[i+d]){vu[i+d]=1;q.push(i+d)}}if(c>best){best=c;racine=s}}
  const lie=new Uint8Array(S*S),q=[racine];lie[racine]=1;while(q.length){const i=q.pop();for(const d of[1,-1,S,-S])if(!M.nav[i+d]&&!lie[i+d]){lie[i+d]=1;q.push(i+d)}}
  const perdu=l=>l.filter(([x,z])=>{const[a,b]=M.freeSpot(x,z);return Math.hypot(a-x,b-z)>4||!lie[Math.floor(b+H)*S+Math.floor(a+H)]}).map(v=>v.map(Math.round).join('/'));
  const bouche=M.houses.filter(h=>[-1,1].every(s=>[0,1.5].some(d=>M.navB(h.x,h.z+s*(h.d/2+d))))).map(h=>h.x+'/'+h.z);
  jeu.start();const G=jeu.G;G.paused=true;G.me.bot=true;G.me.goalDrop=[20,40];G.me.jumpT=4;let mx=0;for(let i=0;i<30*330&&G.ents.filter(e=>e.alive).length>1;i++){const a=performance.now();jeu.update(1/30);mx=Math.max(mx,performance.now()-a)}
  return{nom:M.Q.nom,ms,coffres:M.chestSpots.length,butin:M.lootSpots.length,perdus:[...perdu(M.chestSpots),...perdu(M.lootSpots)],bouche,vie:G.ents.filter(e=>e.alive).length,t:G.t,nan:G.ents.some(e=>e.x!==e.x),mx,arbres:M.trees.length,armes:G.ents.filter(e=>e.slots[0]).length}},k);
 console.log(' '+r.nom+` : ${r.coffres} coffres, ${r.butin} objets, ${r.arbres} arbres, construite en ${Math.round(r.ms)} ms, partie de ${Math.round(r.t)} s, ${r.armes}/24 armés`);
 verifie('coffres et objets accessibles',!r.perdus.length,r.perdus.join(' '));verifie('maisons accessibles',!r.bouche.length,r.bouche.join(' '));verifie('partie terminée sans erreur',r.vie<2&&!r.nan)}
const mem=()=>p.evaluate(()=>{for(let k=0;k<CARTES.length;k++)jeu.batir(k);return jeu.R.info.memory.geometries});const a=await mem(),b=await mem();verifie('mémoire stable',b<=a+2,a+' puis '+b)});
