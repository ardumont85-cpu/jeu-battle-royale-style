// Lance tous les tests l'un après l'autre : node tests/run.js [nom...]
const {spawnSync}=require('child_process'),path=require('path');
const tous=[['simulation'],['cartes'],['aleatoire'],['premiere-personne'],['vue-dessus'],['tactile'],['en-ligne-invite'],['en-ligne'],['en-ligne','ffa'],['en-ligne-direct'],['en-ligne-direct','relais']],choix=process.argv.slice(2);
let rates=0;for(const[t,...a]of tous.filter(([t])=>!choix.length||choix.includes(t))){console.log('\n'+[t,...a].join(' '));const r=spawnSync(process.execPath,[path.join(__dirname,t+'.js'),...a],{stdio:'inherit',timeout:180000});if(r.status!==0){rates++;if(r.error)console.log('  ECHEC  '+r.error.message)}}
console.log(rates?`\n${rates} test(s) en échec`:'\nTout est bon');process.exitCode=rates?1:0;
