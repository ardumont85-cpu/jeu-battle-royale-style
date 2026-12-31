// Six parties accélérées entre bots : elles doivent finir, sans position invalide.
const {run,verifie,O}=require('./lib');
run({viewport:{width:300,height:200}},async p=>{const R=await p.evaluate(()=>{const o=[];for(let k=0;k<6;k++){jeu.start();const G=jeu.G;G.paused=true;if(k>1){G.me.bot=true;G.me.goalDrop=[0,20];G.me.jumpT=4}let s='',t0=performance.now(),mx=0;for(let i=0;i<30*330;i++){const a=performance.now();jeu.update(1/30);mx=Math.max(mx,performance.now()-a);if(i%900==899)s+=G.ents.filter(e=>e.alive).length+(G.me.alive?'* ':' ');if(G.ents.filter(e=>e.alive).length<2)break}
o.push({vivants:s,fin:G.t,vie:G.ents.filter(e=>e.alive).length,nan:G.ents.some(e=>e.x!==e.x||e.z!==e.z),ms:(performance.now()-t0)/(G.t*30)})}return o});
 R.forEach((g,i)=>{verifie('partie '+(i+1)+' terminée, au plus un survivant',g.vie<2,g.vivants+'fin '+g.fin.toFixed(0)+' s, '+g.ms.toFixed(2)+' ms/tick');verifie('partie '+(i+1)+' positions valides',!g.nan)})});
