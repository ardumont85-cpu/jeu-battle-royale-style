// Les cartes : forme de l'île, plan, végétation, couleurs du sol, ciel et lumière.
// cote : rayon de base puis [amplitude, fréquence, phase]. Coordonnées en mètres, centre (0, 0), z vers le sud.
window.CARTES=(()=>{
const TROP={bord:'#f3cf92',plage:'#ffe2ab',h0:'#c3cf6d',h1:'#8fca62',t1:'#83bf59',t2:'#9cd46c',foret:'#5fa650',tic1:'#6fae4c',tic2:'#b4e07f',fleurs:['#fff','#ffd84a','#ff8fa6'],ch1:'#d9bd7c',ch2:'#f0d79c',dalle:'#8b918e',maison:'#c98f5c',lame:'#b57c4b'};
const MURS=['#fff4ea','#f2d8c4','#e9dcd0','#ffe3d6'],TOITS=['#c8694a','#a9523c','#8a6a5c','#c07a45'];
const BLEU={hor:[.62,.76,.86],zen:[.09,.26,.62],halo:[1,.8,.55],nua:.5,soleil:[.62,.52,.42],lum:'#ffe2b4',force:2.35,haut:'#cfe4ff',bas:'#b59a6a',amb:.5,brume:'#b9cfd8',dens:.0042,mer:[[.16,.62,.55],[.015,.2,.27]],expo:.86,neige:0,refl:'#8f8a66'};
// conteneurs en rangées, avec des trous pour circuler
const rangs=(x0,z0,nx,nz,t)=>{const l=[];for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if((i*7+j*3+t)%5)l.push([x0+i*10.5,z0+j*6.2,0]);return l};
const ville=(()=>{const l=[];for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){if(!i&&!j||Math.hypot(i,j)>3.3||(i===-2&&j===1)||(i===2&&j===-1)||(i===1&&j===2)||(i===-1&&j===-2))continue;l.push([i*18,j*18,10+(i+j+6)%2,10])}return l})();
return[
{nom:'Île Corail',cote:[97,[9,2,1],[6,3,.5],[4,5,2],[1.6,11,0]],centre:'phare',
 lieux:[['Le Phare',0,-4],['Port-Corail',58,38],['Le Village',-48,30],['Les Ruines',44,-46],['La Pinède',-46,-44],['Le Camp',4,64]],routes:[[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[2,4],[1,3]],
 maisons:[[-60,20,11,9],[-44,18,9,9],[-62,38,10,9],[-46,42,12,9],[-30,32,9,10],[-14,-16,10,9],[16,-14,10,9],[16,12,9,9],[-58,-34,9,8],[38,28,11,9],[-2,54,9,8]],murs:MURS,toits:TOITS,
 conts:[[50,40,0],[50,46,0],[58,33,1],[64,34,1],[70,42,0],[62,50,0],[60,57,0],[74,50,1],[52,54,1],[66,24,0]],ruines:[[44,-46]],tentes:[[10,60],[16,68],[0,72],[-12,64],[8,76]],
 coffres:[[57,45],[69,48],[60,28],[44,-46],[36,-54],[-46,-50],[12,66],[-8,70],[0,5],[-52,30],[54,-40]],
 bord:'palme',arbre:'feu',foret:[-46,-44,34],pForet:.42,pArbre:.09,pRoc:.045,buissons:'#ffffff',roche:'#ffffff',
 sol:TROP,places:[[0,-4,15,0],[44,-46,17,4],[4,64,14,3],[-46,31,12,5]],dalles:[[44,20,36,42]],anneaux:[0,-4],flaques:34,jetee:[84,44],bateaux:[[98,37,'#ff5a4e',.3],[102,52,'#f7b733',2],[-110,30,'#1b7fa0',1],[16,112,'#fff6e6',1.6]],plan:['#14b3ba','#7fe6d6'],ciel:BLEU},

{nom:'Pic Glacé',cote:[96,[7,3,.4],[6,2,2.2],[4,7,1],[1.5,13,0]],
 lieux:[['Le Lac Gelé',0,0],['Les Chalets',-46,34],['La Scierie',52,26],['Fort Blanc',42,-46],['Sapins Noirs',-48,-42],['Le Refuge',2,62]],routes:[[0,1],[0,2],[0,3],[0,4],[0,5],[2,5],[1,4],[2,3]],
 maisons:[[-60,24,10,9],[-42,20,9,9],[-60,44,10,9],[-42,47,11,9],[-28,34,9,9],[46,14,14,10],[64,34,9,9],[46,38,9,9],[-22,-22,9,9],[24,-22,9,9],[-62,-28,9,8],[-10,58,9,8],[74,16,9,9]],murs:['#d8c0ae','#c9ab98','#e4d2c6','#b99a88'],toits:['#6b4a3c','#5a4038','#7a5142','#4f4640'],
 conts:[],ruines:[[42,-46]],tentes:[[12,58],[18,67],[8,73]],coffres:[[0,3],[42,-46],[34,-54],[52,-38],[-48,-46],[-34,-56],[14,64],[54,24],[60,20],[-48,32],[-72,-6],[76,-14]],
 arbre:'pin',foret:[-48,-42,38],pForet:.42,pArbre:.16,pRoc:.04,buissons:'#cfe0d8',roche:'#dfe8f2',
 sol:{bord:'#b9c6d2',plage:'#dfe8f0',h0:'#eaf1f7',h1:'#f3f7fb',t1:'#e6eef6',t2:'#fbfdff',foret:'#dce7ef',tic1:'#d3dfe9',tic2:'#ffffff',fleurs:null,ch1:'#c3cbd2',ch2:'#d4d6d6',dalle:'#9aa3aa',maison:'#a97a52',lame:'#8d6340'},
 places:[[42,-46,16,4],[-46,34,13,5],[52,26,13,3]],lacs:[[0,0,14,'#a9d3e6']],eau:[.3,.46,.56],flaques:0,glacons:[[112,20,7],[-108,44,9],[30,122,6],[-60,-112,10],[124,-40,8],[-122,-30,6]],plan:['#3b87a8','#a9d8e8'],
 temps:{c:[.95,.97,1],v:[-.8,-1.7,.5],n:1500,t:.035},
 ciel:{...BLEU,hor:[.74,.82,.9],zen:[.16,.32,.6],halo:[1,.88,.74],nua:.47,soleil:[.7,.4,.3],lum:'#ffe6cc',force:1.9,haut:'#d5e6ff',bas:'#c9d6e6',amb:.45,brume:'#d3dee8',dens:.0062,mer:[[.2,.45,.55],[.02,.13,.22]],expo:.66,neige:1,refl:'#dfe6ee'}},

{nom:'Canyon Rouge',cote:[97,[10,2,.3],[5,4,1.2],[3,9,0]],
 lieux:[["L'Oasis",0,0],['Le Comptoir',48,36],['Vieux Temple',-46,-42],['Les Mesas',46,-42],['Poste Sud',-4,62],['Le Pueblo',-50,28]],routes:[[0,1],[0,2],[0,3],[0,4],[0,5],[1,4],[2,5],[1,3]],
 maisons:[[-62,18,10,9],[-46,14,9,9],[-64,36,9,9],[-48,40,11,9],[-34,28,9,9],[42,28,11,9],[58,42,10,9],[44,48,9,9],[-14,54,9,8],[-22,-16,9,9],[22,-20,9,9],[66,24,9,9]],murs:['#ffc894','#ffb67a','#f0c49a','#ffd2a6'],toits:['#d08a52','#b8683c','#c97f4c','#a8603a'],
 conts:[[64,56,0],[28,60,1]],ruines:[[-46,-42]],tentes:[[6,62],[10,72],[-4,74]],coffres:[[3,11],[-46,-42],[-54,-34],[46,-32],[54,-42],[40,-44],[8,67],[50,36],[-54,28],[-20,-58],[72,-14]],
 bord:'palme',arbre:'cactus',foret:[-10,-52,18],pForet:.16,pArbre:.075,pRoc:.075,buissons:'#ffd68a',roche:'#ff9e63',
 blocs:[[46,-50,5,9],[60,-34,4.2,8],[34,-38,3.6,7],[62,-52,3.4,6],[28,-54,3.2,5],[-20,-66,4,7],[74,2,4.2,7],[-80,-6,3.8,7],[-24,8,2.8,4],[24,14,2.6,4],[-70,-54,3.6,8],[20,42,2.6,4]],
 oasis:1,lacs:[[0,0,7.5,'#3aa6a0']],eau:[.02,.2,.2],flaques:0,touffes:[.035,[.5,.36,.12]],
 sol:{bord:'#dca566',plage:'#f0bd7c',h0:'#e6a662',h1:'#dd9450',t1:'#cf8242',t2:'#e8a865',foret:'#d38a4a',tic1:'#c0743a',tic2:'#f3bd82',fleurs:null,ch1:'#c98a4e',ch2:'#ecc08a',dalle:'#b98a5e',maison:'#c08a5a',lame:'#a87446'},
 places:[[0,0,14,3],[-46,-42,16,4],[-50,28,13,5],[48,36,13,3]],bateaux:[[-112,40,'#d98a3a',1]],plan:['#1d9aa6','#7fd8cf'],
 temps:{c:[.95,.7,.42],v:[3.2,-.12,1.2],n:420,t:.022},
 ciel:{...BLEU,hor:[.88,.7,.5],zen:[.12,.32,.62],halo:[1,.76,.45],nua:.62,soleil:[.5,.62,.4],lum:'#ffdcaa',force:2.5,haut:'#dfe6ff',bas:'#d08a50',amb:.5,brume:'#dfc7a6',dens:.0048,expo:.8,refl:'#c08a55'}},

{nom:'Port Rouille',cote:[96,[8,4,-Math.PI/2],[3,8,1],[1.2,15,0]],centre:'grue',
 lieux:[['La Grue',0,0],['Quai Nord',6,-58],['Quai Sud',2,60],['Les Hangars',-50,-4],['Zone Rouge',52,-6],['La Casse',50,48]],rues:[[-70,-14,78,-14],[-70,33,78,33],[-36,-66,-36,66],[20,-68,20,66]],
 maisons:[[-52,-28,18,14],[-52,-3,18,14],[-52,20,16,12],[-20,-28,12,10],[-18,18,11,9],[-52,46,14,11],[34,46,11,9],[-22,-58,11,9]],murs:['#c9b6a8','#b8a598','#d6c2b2','#a89a90'],toits:['#5d6468','#6f5a50','#4f5a60','#7a5a48'],
 conts:[...rangs(31,-30,5,2,1),...rangs(31,-7,5,5,0),...rangs(-6,-66,2,3,2),...rangs(-24,48,4,3,3),...rangs(48,42,3,3,1),[-8,12,1],[8,-22,1]],ruines:[],tentes:[],coffres:[[0,2],[37,-24],[58,-24],[47,0],[68,6],[2,-52],[-14,56],[8,64],[60,50],[-30,2],[72,30],[-70,40]],
 arbre:'mort',foret:[0,0,0],pForet:0,pArbre:.012,pRoc:.012,buissons:'#c9c98a',roche:'#b9b9b4',touffes:[.05,[.2,.24,.08]],
 sol:{bord:'#8d8b84',plage:'#9b988f',h0:'#8a8a84',h1:'#7d7f7c',t1:'#74777a',t2:'#888a86',foret:'#7d7f7c',tic1:'#6a6d6c',tic2:'#979a96',fleurs:null,ch1:'#5c6063',ch2:'#676b6e',dalle:'#6d7174',maison:'#8a8782',lame:'#767470'},
 places:[[0,0,15,0]],dalles:[[24,-36,56,56],[-30,42,42,24]],flaques:46,jetee:[88,-14],bateaux:[[116,-4,'#a9523c',.2],[112,30,'#2f5f94',1.4],[-116,10,'#6d7174',.4],[10,-118,'#a9523c',1.6]],plan:['#3f6f78','#6f9a9c'],
 temps:{c:[.6,.66,.7],v:[-1,-15,0],n:1100,t:.014,long:14},
 ciel:{...BLEU,hor:[.56,.61,.63],zen:[.25,.31,.37],halo:[.8,.78,.7],nua:.36,soleil:[.5,.6,.45],lum:'#eef0f0',force:1.35,haut:'#cdd8e0',bas:'#8a8378',amb:.85,brume:'#a9b3b6',dens:.0075,mer:[[.16,.32,.32],[.02,.1,.13]],expo:.95,refl:'#77756e'}},

{nom:'Île Volcan',cote:[97,[8,3,2],[5,5,.5],[3,9,2]],
 lieux:[['Le Cratère',0,0],['Fumerolles',-48,32],["L'Observatoire",50,32],['Temple Noir',44,-46],['Bois Brûlé',-46,-44],['Camp Cendre',4,62]],routes:[[1,5],[2,5],[2,3],[3,4],[1,4]],rues:[[0,15,4,62],[14,6,50,32],[13,-9,44,-46],[-13,-9,-46,-44],[-14,6,-48,32]],
 maisons:[[42,24,11,9],[58,26,9,9],[50,44,12,9],[-64,20,9,9],[-30,24,9,9],[-36,48,10,9],[-8,54,9,8],[24,-28,9,9],[-60,-32,9,8],[-22,-24,9,9],[68,40,9,9]],murs:['#8d7f7a','#7a6d6a','#9a8a82','#6f6562'],toits:['#4a3a38','#3e3434','#5a423a','#453c3e'],
 conts:[],ruines:[[44,-46]],tentes:[[12,60],[16,69],[4,73]],coffres:[[0,16],[16,0],[-15,-3],[44,-46],[52,-38],[-46,-50],[-36,-40],[8,66],[50,34],[-50,44],[-70,-8],[72,-10]],
 arbre:'mort',foret:[-46,-44,34],pForet:.34,pArbre:.05,pRoc:.09,buissons:'#7a5a44',roche:'#5a5254',touffes:[.012,[.14,.1,.07]],
 laves:[[0,0,11],[-46,30,4.2],[-56,38,3],[28,-10,3.6],[-28,-2,3.4],[22,20,3],[-6,-32,3.4],[70,8,3.8]],
 sol:{bord:'#2f2b2e',plage:'#3d383a',h0:'#4a4243',h1:'#524848',t1:'#463d3e',t2:'#5e5250',foret:'#3a3334',tic1:'#3b3435',tic2:'#6b5d59',fleurs:null,ch1:'#6a5a52',ch2:'#7d6a5e',dalle:'#5a5250',maison:'#6b5444',lame:'#574436'},
 places:[[44,-46,16,4],[50,32,13,3],[4,62,12,3]],flaques:0,bateaux:[],plan:['#24404c','#46606a'],
 temps:{c:[3.2,.9,.2],v:[.9,1.1,.5],n:380,t:.03},
 ciel:{...BLEU,hor:[.5,.23,.16],zen:[.1,.07,.1],halo:[1,.4,.14],nua:.4,soleil:[.72,.42,.3],lum:'#ffd0aa',force:2.1,haut:'#a9a3b4',bas:'#5a4a48',amb:.9,brume:'#7d5a52',dens:.0072,mer:[[.12,.16,.17],[.02,.05,.08]],expo:1.15,refl:'#3a2a26'}},

{nom:'Vieille Ville',cote:[98,[6,2,.6],[4,4,.2],[3,7,1]],centre:'clocher',
 lieux:[['Le Clocher',0,0],['Quartier Nord',0,-54],['Le Faubourg',0,54],['Rue Haute',-54,0],['Les Halles',54,0],['Le Square',-36,18]],rues:[-45,-27,-9,9,27,45].flatMap(v=>[[-62,v,62,v],[v,-62,v,62]]),
 maisons:ville,unSurDeux:1,murs:MURS,toits:TOITS,conts:[[70,-14,1],[72,16,1]],ruines:[],tentes:[],coffres:[[4,4],[-36,18],[36,-18],[18,36],[-18,-36],[70,4],[-72,6],[2,72],[-4,-72]],
 bord:'palme',arbre:'feu',foret:[-36,18,7],pForet:.3,pArbre:.16,pRoc:.03,buissons:'#ffffff',roche:'#ffffff',
 sol:{...TROP,h0:'#b9b866',h1:'#93b45a',t1:'#87a850',t2:'#a3bd66',tic1:'#7a9a48',tic2:'#b9cf7c',ch1:'#8f857a',ch2:'#a89c8e',maison:'#a8784e',lame:'#94683f'},
 places:[[0,0,11,0]],anneaux:[0,0],flaques:26,jetee:[88,0],bateaux:[[114,10,'#c98a3a',.3],[-114,-20,'#8a3a2c',1]],plan:['#2a7f9a','#8fd0c8'],
 temps:{c:[1.2,.8,.4],v:[.5,.08,.3],n:240,t:.018},
 ciel:{...BLEU,hor:[.98,.56,.32],zen:[.13,.2,.48],halo:[1,.58,.26],nua:.46,soleil:[.72,.33,.5],lum:'#ffbe84',force:2.5,haut:'#c4ccff',bas:'#b0764a',amb:.6,brume:'#e0ad8c',dens:.005,mer:[[.3,.42,.4],[.05,.13,.24]],expo:.86,refl:'#9a7a58'}}
]})();
