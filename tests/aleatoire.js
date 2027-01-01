// Carte aléatoire : change à chaque partie, et le choix est retenu.
const {run,verifie}=require('./lib');
run({viewport:{width:360,height:680}},async p=>{await p.evaluate(()=>{jeu.X.render=()=>{}});await p.selectOption('#carte','-1');const c=[];for(let i=0;i<10;i++){await p.evaluate(()=>document.getElementById(jeu.G.mode==='jeu'?'again':'play').click());c.push(await p.evaluate(()=>jeu.monde().carte))}
verifie('cartes variées, jamais deux de suite',new Set(c).size>2&&c.every((v,i)=>!i||v!==c[i-1]),c);
await p.reload();await p.waitForFunction(()=>window.jeu);verifie('choix retenu',await p.evaluate(()=>document.getElementById('carte').value)==='-1')});
