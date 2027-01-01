{
const $=i=>document.getElementById(i),T=window.THREE,{sin,cos,PI,hypot,atan2,random:rnd,min,max,floor,abs}=Math;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rr=(a,b)=>a+rnd()*(b-a),pickOf=a=>a[floor(rnd()*a.length)];
const angDiff=(a,b)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};
let seed=7;const sr=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},srr=(a,b)=>a+sr()*(b-a);
const touch=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(){try{return JSON.parse(localStorage.getItem('dernier-debout'))||{}}catch(e){return{}}},set(o){try{localStorage.setItem('dernier-debout',JSON.stringify(o))}catch(e){}}};
const save=Object.assign({skin:0,diff:1,carte:0,wins:0,games:0,best:0,mute:false,fp:1,sens:1},store.get());

/* ---------- Règles du jeu ---------- */
const RAR=[['Commun','#b9c7cc'],['Rare','#2f9bff'],['Épique','#c04df0'],['Légendaire','#ffb81c']],RMUL=[1,1.12,1.25,1.4];
const W={
 poing:{n:'Poings',dmg:18,cd:.42,range:2.4,melee:1,v:0,ideal:1.6},
 pistolet:{n:'Pistolet',dmg:15,cd:.24,mag:12,rel:1.1,spr:.035,sp:75,range:38,v:1,ideal:14,auto:0},
 mitraillette:{n:'Mitraillette',dmg:9,cd:.085,mag:30,rel:1.6,spr:.085,sp:75,range:32,v:2.4,ideal:11,auto:1},
 pompe:{n:'Fusil à pompe',dmg:9,cd:.8,mag:5,rel:1.9,spr:.15,sp:65,range:17,pel:8,v:2.5,ideal:6},
 assaut:{n:"Fusil d'assaut",dmg:15,cd:.13,mag:24,rel:1.9,spr:.04,sp:92,range:48,v:3,ideal:18,auto:1},
 sniper:{n:'Sniper',dmg:72,cd:1.25,mag:4,rel:2.4,spr:.003,sp:150,range:78,v:2.8,ideal:30},
 bazooka:{n:'Lance-coco',dmg:70,cd:1.1,mag:2,rel:2.6,spr:.02,sp:38,range:55,boom:5.5,v:3.6,ideal:18}};
const PHASES=[[34,22,70,1],[22,18,42,2],[16,15,22,4],[12,13,9,7],[8,12,0,12]]; // attente, rétrécissement, rayon, dégâts/s
const DIFF=[{n:'Facile',err:.17,react:.75,dmg:.55},{n:'Normal',err:.105,react:.45,dmg:.8},{n:'Difficile',err:.06,react:.25,dmg:1}];
const SKINS=[['Ananas','#f6b52c'],['Requin','#4b84a8'],['Crabe','#ef4a3c'],['Flamant','#ff86b0'],['Cactus','#3fa35b'],['Pirate','#7a4a9c']];
const NAMES='Bernard,Mamie Turbo,Kiki,Gros Dédé,Zoubida,Tonton Flèche,Raclette,Biscotte,Capitaine Slip,Moustache,Jean-Mi,Pépito,La Fouine,Croquette,Sardine,Tartiflette,Bigoudi,Gaston,Pantoufle,Monique,Le Bulot,Cornichon,Ginette,Patapouf,Roudoudou,Saucisson,Chausson,Nénette'.split(',');

if(!T){$('load').textContent="Le moteur 3D n'a pas pu se charger. Recharge la page.";throw Error('three')}
let R;try{R=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'})}catch(e){$('load').textContent='Ce navigateur bloque la 3D (WebGL). Essaie un autre navigateur.';throw e}
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.fog=new T.FogExp2('#b9cfd8',.0042);const X=makeGFX(T,R,scene,touch,'uniform vec3 uCote[4];uniform float uBase;float coast(float a){float r=uBase;for(int i=0;i<4;i++)r+=uCote[i].x*sin(uCote[i].y*a+uCote[i].z);return r;}');
const cam=new T.PerspectiveCamera(42,1,.06,900);
const hemi=new T.HemisphereLight('#cfe4ff','#b59a6a',.5);scene.add(hemi);
const sun=new T.DirectionalLight('#ffe2b4',2.35);sun.castShadow=true;sun.shadow.mapSize.set(touch?1024:2048,touch?1024:2048);
Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:190});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);

/* ---------- Géométries fusionnées, couleurs par sommet ---------- */
const vmat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55}),mBrick=X.pbr('brique',1.28),mTole=X.pbr('tole',2.6,{envMapIntensity:1.1}),mBois=X.pbr('bois',1.1),mTuile=X.pbr('tuile',2.2,{roof:1}),mRoche=X.pbr('roche',2.4),mEcorce=X.pbr('ecorce',1.3),mEnduit=X.pbr('enduit',3),mPeau=X.pbr('tissu',.55,{obj:1}),mArme=X.pbr('acier',.5,{obj:1,envMapIntensity:1.7}),mBoite=X.pbr('tole',1.6,{obj:1}),
 D=new T.Object3D(),C=new T.Color();
const box=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,s=10)=>new T.CylinderGeometry(a,b,h,s>8?24:s),sph=(r,s=10)=>new T.SphereGeometry(r,s>9?24:14,s>9?18:10),ico=(r,d=0)=>new T.IcosahedronGeometry(r,d),cone=(r,h,s=8)=>new T.ConeGeometry(r,h,s);
function merge(parts){ // [geo,couleur,[x,y,z],[rx,ry,rz],[sx,sy,sz],lisse]
 const P=[],N=[],K=[];
 for(const [g0,col,p=[0,0,0],r=[0,0,0],s=[1,1,1],smooth] of parts){const g=g0.index?g0.toNonIndexed():g0.clone();
  D.position.set(...p);D.rotation.set(...r);D.scale.set(...s);D.updateMatrix();g.applyMatrix4(D.matrix);const q=g0.parameters||{};if(!smooth&&!(q.radialSegments>6||q.widthSegments>5&&q.heightSegments>3&&q.phiLength))g.computeVertexNormals();
  P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);C.set(col);for(let i=0;i<g.attributes.position.count;i++)K.push(C.r,C.g,C.b)}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(K,3));
 D.position.set(0,0,0);D.rotation.set(0,0,0);D.scale.set(1,1,1);return o}
const mesh=(g,m=vmat,cast=true)=>{const o=new T.Mesh(g,m);if(m.defines&&m.defines.OBJ)X.track(o);o.castShadow=cast;o.receiveShadow=true;return o};
function inst(g,list,m=vmat,cast=true){if(!list.length)return;const o=new T.InstancedMesh(g,m,list.length);list.forEach((e,i)=>{D.position.set(e.x,e.y||0,e.z);D.rotation.set(0,e.a||0,0);D.scale.set(e.sx||e.s||1,e.sy||e.s||1,e.sz||e.s||1);D.updateMatrix();o.setMatrixAt(i,D.matrix);o.setColorAt(i,C.set(e.c||'#fff'))});
 D.rotation.set(0,0,0);D.scale.set(1,1,1);o.castShadow=cast;o.receiveShadow=true;o.frustumCulled=false;if(m.userData.depth)o.customDepthMaterial=m.userData.depth;monde.add(o);return o}

/* ---------- Île ---------- */
const S=240,H=S/2,CARTES=window.CARTES;let Q=CARTES[0],carte=-1,monde=null,boats=[];const coast=a=>{let r=Q.cote[0];for(let i=1;i<Q.cote.length;i++){const c=Q.cote[i];r+=c[0]*sin(c[1]*a+c[2])}return r};
const POI=[],obs=[],bushes=[],houses=[],walls=[],trees=[],palms=[],rocks=[],conts=[],crates=[],tents=[],cols=[],chestSpots=[],lootSpots=[];
const mc=document.createElement('canvas');mc.width=mc.height=1024;
const PX=2048,gc=document.createElement('canvas');gc.width=gc.height=PX;const g=gc.getContext('2d'),px=v=>(v+H)/S*PX,pl=v=>v/S*PX,gt=new T.CanvasTexture(gc);gt.encoding=T.sRGBEncoding;gt.anisotropy=8;
const mSol=X.pbr('sol',1.7,{ground:1,map:gt,color:'#d3cdc4'}),mToile=X.pbr('tissu',.5);
const BN=S*2,solid=new Uint8Array(BN*BN),nav=new Uint8Array(S*S),cellObs=new Map(),inO=(o,x,z,m)=>o.r?hypot(x-o.x,z-o.z)<o.r+m:abs(x-o.x)<o.hw+m&&abs(z-o.z)<o.hd+m;
const lampBeam=mesh(new T.ConeGeometry(4,30,12,1,true),new T.MeshBasicMaterial({color:'#fff6c4',transparent:true,opacity:.05,side:2,depthWrite:false}),false);
const beamG=new T.Group();lampBeam.rotation.x=-PI/2;lampBeam.position.z=15;beamG.add(lampBeam);beamG.position.set(0,16,-4);scene.add(beamG);
const boat=c=>merge([[cyl(1.7,1.1,1.3,4),c,[0,0,0],[0,PI/4,0],[1,1,2.4]],[box(1.7,1.2,1.8),'#fff6e6',[0,1.1,-.6]],[box(2,.2,2.2),c,[0,1.8,-.6]],[cyl(.07,.07,3,5),'#7d5532',[0,2.6,.7]]]);
// construit la carte k ; même graine partout, donc même décor chez tous les joueurs
function batir(k0){k0=CARTES[k0]?k0:0;if(k0===carte)return;carte=k0;Q=CARTES[k0];seed=7+k0*131;monde=new T.Group();X.vide(monde);for(const l of[POI,obs,bushes,houses,walls,trees,palms,rocks,conts,crates,tents,cols,chestSpots,lootSpots])l.length=0;solid.fill(0);nav.fill(0);cellObs.clear();POI.push(...Q.lieux);
const A0=Q.ciel;X.ambiance(A0,Q.cote);X.temps(Q.temps);hemi.color.set(A0.haut);hemi.groundColor.set(A0.bas);hemi.intensity=A0.amb;sun.color.set(A0.lum);sun.intensity=A0.force;
const circ=(x,z,r,bas)=>obs.push({x,z,r,bas}),rect=(x,z,hw,hd)=>obs.push({x,z,hw,hd});
const vides=[...(Q.lacs||[]),...(Q.laves||[]),...(k0?[[cos(PI*.5-.32)*(coast(PI*.5-.32)-9),sin(PI*.5-.32)*(coast(PI*.5-.32)-9)-4,9]]:[])],horsVide=(x,z,m)=>vides.every(v=>hypot(x-v[0],z-v[1])>v[2]*1.35+m);
const free=(x,z,m)=>horsVide(x,z,m)&&obs.every(o=>o.r?hypot(x-o.x,z-o.z)>o.r+m:abs(x-o.x)>o.hw+m||abs(z-o.z)>o.hd+m)&&houses.every(h=>abs(x-h.x)>h.w/2+m||abs(z-h.z)>h.d/2+m);
const WC=Q.murs,RC=Q.toits;
function house(x,z,w,d,i){houses.push({x,z,w,d,c:RC[i%4]});const c=WC[i%4],t=.5,door=3.2,h=2.7,seg=(X,Z,a,b)=>{walls.push({x:X,z:Z,y:h/2,sx:a,sy:h,sz:b,c});rect(X,Z,a/2,b/2)};
 const s=(w-door)/2;for(const k of[-1,1]){walls.push({x,z:z+k*(d/2-t/2),y:2.45,sx:door,sy:.5,sz:t,c});seg(x-door/2-s/2,z+k*(d/2-t/2),s,t);seg(x+door/2+s/2,z+k*(d/2-t/2),s,t);seg(x+k*(w/2-t/2),z,t,d-2*t)}
 if(!Q.unSurDeux||i%2)chestSpots.push([x-w/2+1.7,z-d/2+1.6]);else{lootSpots.push([x-w/2+2,z]);return}lootSpots.push([x+w/2-2,z+d/2-2],[x+w/2-2,z-d/2+2])}
Q.maisons.forEach((h,i)=>house(...h,i));if(k0)for(const h of houses)for(const s of[-1,1])vides.push([h.x,h.z+s*(h.d/2+.8),1.5]);
if(Q.centre==='phare')circ(0,-4,3.4);if(Q.centre==='clocher')rect(0,0,2.7,2.7);if(Q.centre==='grue')for(const a of[-4,4])for(const b of[-4,4])circ(a,b,.75);for(const[x,z,r]of Q.laves||[])circ(x,z,r,1);for(const[x,z,s,h]of Q.blocs||[]){rocks.push({x,z,sx:s,sy:h,sz:s,a:x,y:h*.25});circ(x,z,s*1.02)}
const CC=['#b8402f','#1f7382','#c9952f','#cfccc0','#2f5f94'];
Q.conts.forEach(([x,z,r],i)=>{conts.push({x,z,y:1.35,sx:r?2.6:7,sy:2.7,sz:r?7:2.6,c:CC[i%5]});if(i%3==1)conts.push({x,z,y:4.05,sx:r?2.6:7,sy:2.7,sz:r?7:2.6,c:CC[(i+2)%5]});rect(x,z,r?1.3:3.5,r?3.5:1.3)});
chestSpots.push(...Q.coffres);
for(const[U0,V0]of Q.ruines){for(let i=0;i<14;i++){const a=i/14*2*PI,x=U0+cos(a)*13,z=V0+sin(a)*13;if(i%5==4)continue;const h=[4.4,2.6,3.6,1.6][i%4];cols.push({x,z,y:0,sy:h/4});circ(x,z,.85)}
[[-6,-1,5,.9],[6,0,.9,5],[0,7,4,.9],[-1,-7,5,.9]].forEach(([x,z,w,d])=>{x+=U0;z+=V0;walls.push({x,z,y:.9,sx:w,sy:1.8,sz:d,c:'#e4d6b8'});rect(x,z,w/2,d/2)})}
Q.tentes.forEach(([x,z],i)=>{tents.push({x,z,a:i,c:RC[i%4]});circ(x,z,2.1)});
for(const [,x,z] of POI)for(let i=0;i<9;i++){const X=x+srr(-20,20),Z=z+srr(-18,18);if(hypot(X,Z)<coast(atan2(Z,X))-8&&free(X,Z,1.5)){if(i<5){const s=srr(1.3,1.8);crates.push({x:X,z:Z,y:s/2,s,a:0});rect(X,Z,s/2,s/2)}else lootSpots.push([X,Z])}}
const paths=[...(Q.routes||[]).map(([a,b])=>[POI[a][1],POI[a][2],POI[b][1],POI[b][2]]),...(Q.rues||[])];if(Q.oasis)for(let i=0;i<9;i++){const a=i*.698+.3,q=11.6+i%3*.9,x=cos(a)*q,z=sin(a)*q;palms.push({x,z,s:.9+i%4*.12,a:i*2});circ(x,z,.45)}
const pathDist=(x,z)=>min(...paths.map(([a,b,c,d])=>{const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);return hypot(x-a-dx*t,z-b-dz*t)}));
for(let i=0;i<2600;i++){const a=sr()*2*PI,r=Math.sqrt(sr())*108,x=cos(a)*r,z=sin(a)*r,edge=coast(a)-r;if(edge<3||pathDist(x,z)<3.6)continue;
 const F=Q.foret,pine=hypot(x-F[0],z-F[1])<F[2],k=sr(),genre=k0?Q.arbre:pine?'pin':'feu';
 if(edge<17){if(Q.bord&&palms.length<60&&k<.22&&free(x,z,3)){palms.push({x,z,s:srr(.85,1.25),a:sr()*6});circ(x,z,.45)}}
 else if(k<(pine?Q.pForet:Q.pArbre)){if(trees.length<190&&free(x,z,pine?1.9:2.4)){trees.push({x,z,s:srr(.8,1.3),a:sr()*6,k:genre==='pin',g:genre});circ(x,z,.6)}}
 else if(k>1-Q.pRoc){if(free(x,z,2.5)){const s=srr(1,2.1);rocks.push({x,z,s,a:sr()*6,y:s*.2});circ(x,z,s*.95)}}
 else if(k>.88&&k<.93&&bushes.length<75&&free(x,z,2)&&bushes.every(b=>hypot(b.x-x,b.z-z)>4)){bushes.push({x,z,s:srr(1.1,1.6),a:sr()*6})}
 else if(k>.7&&k<.73&&lootSpots.length<115&&free(x,z,1.5))lootSpots.push([x,z])}

// sol peint, réutilisé pour la carte
const blob=(f,x=0,z=0)=>{g.beginPath();for(let i=0;i<=160;i++){const a=i/160*2*PI,r=f(a);g.lineTo(px(x+cos(a)*r),px(z+sin(a)*r))}g.closePath();g.fill()};
const L0=Q.sol;g.fillStyle=L0.bord;g.fillRect(0,0,PX,PX);g.fillStyle=L0.plage;blob(a=>coast(a)-2.2);
g.fillStyle=L0.h0;blob(a=>coast(a)-13+1.6*sin(17*a));g.fillStyle=L0.h1;blob(a=>coast(a)-15.5+1.6*sin(17*a));
for(let i=0;i<46;i++){const a=sr()*6.28,r=sr()*66,q=srr(5,14),p=sr()*6;g.fillStyle=i%2?L0.t1:L0.t2;blob(t=>q*(1+.2*sin(3*t+p)+.1*sin(5*t)),cos(a)*r,sin(a)*r)}
g.fillStyle=L0.foret;blob(a=>max(0,Q.foret[2]-3)*(1+.08*sin(5*a)+.05*sin(9*a)),Q.foret[0],Q.foret[1]);
g.lineCap='round';for(const [w,c] of[[7.4,L0.ch1],[6,L0.ch2]]){g.strokeStyle=c;g.lineWidth=pl(w);for(const[a,b,c,d]of paths){g.beginPath();g.moveTo(px(a),px(b));g.lineTo(px(c),px(d));g.stroke()}
 g.fillStyle=c;const e=w-6;for(const[x,z,r,n]of Q.places)blob(a=>r+e+sin(n*a),x,z)}
for(const[x,z,w,d]of Q.dalles||[]){g.fillStyle=L0.dalle;g.fillRect(px(x),px(z),pl(w),pl(d));g.strokeStyle='#fff';g.lineWidth=pl(.35);g.setLineDash([pl(2),pl(1.5)]);g.strokeRect(px(x+2),px(z+2),pl(w-4),pl(d-4));g.setLineDash([])}
g.strokeStyle='#e0c385';g.lineWidth=pl(.5);if(Q.anneaux)for(const r of[6,10,14]){g.beginPath();g.arc(px(Q.anneaux[0]),px(Q.anneaux[1]),pl(r),0,7);g.stroke()}
for(const h of houses){g.fillStyle=L0.maison;g.fillRect(px(h.x-h.w/2),px(h.z-h.d/2),pl(h.w),pl(h.d));g.strokeStyle=L0.lame;g.lineWidth=2;for(let k=1;k<h.d;k++){g.beginPath();g.moveTo(px(h.x-h.w/2),px(h.z-h.d/2+k));g.lineTo(px(h.x+h.w/2),px(h.z-h.d/2+k));g.stroke()}}
for(let i=0;i<5200;i++){const a=sr()*6.28,r=sr()**.5*100,x=cos(a)*r,z=sin(a)*r;if(pathDist(x,z)<4||coast(a)-r<18)continue;g.strokeStyle=i%3?L0.tic1:L0.tic2;g.lineWidth=2.4;g.beginPath();g.moveTo(px(x)-3,px(z)-5);g.lineTo(px(x),px(z));g.lineTo(px(x)+3,px(z)-5);g.stroke()}
if(L0.fleurs)for(let i=0;i<260;i++){const a=sr()*6.28,r=sr()**.5*80,x=cos(a)*r,z=sin(a)*r;if(pathDist(x,z)<4)continue;g.fillStyle=L0.fleurs[i%3];for(let k=0;k<4;k++)g.fillRect(px(x)+srr(-16,16),px(z)+srr(-16,16),4,4)}
for(const[x,z,r,c]of Q.lacs||[]){g.fillStyle=c;blob(()=>r,x,z)}for(const[x,z,r]of Q.laves||[]){g.fillStyle='#1c1718';blob(a=>r*1.25+.3*sin(7*a),x,z);g.fillStyle='#ff6a1f';blob(()=>r,x,z)}gt.needsUpdate=true;
const outline=k=>{const s=new T.Shape();for(let i=0;i<180;i++){const a=i/180*2*PI,r=coast(a)+k;s[i?'lineTo':'moveTo'](cos(a)*r,-sin(a)*r)}s.closePath();return s};
{const G=new T.ExtrudeGeometry(outline(0),{depth:2,bevelEnabled:false,curveSegments:1});G.rotateX(-PI/2);G.translate(0,-2,0);const p=G.attributes.position,u=G.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/S+.5,.5-p.getZ(i)/S);
const m=new T.Mesh(G,[mSol,mRoche]);m.receiveShadow=true;monde.add(m)}
{const TR=new T.Color(Q.roche),id=g.getImageData(0,0,PX,PX).data,L=[],P=[],lin=v=>(v/255)**2.2,n=touch?26000:95000;const ok=(x,z,m)=>{if(k0&&[...(Q.lacs||[]),...(Q.laves||[])].some(v=>hypot(x-v[0],z-v[1])<v[2]*1.4))return false;for(const o of near6(x,z))if(o.r?hypot(x-o.x,z-o.z)<o.r+m:abs(x-o.x)<o.hw+m&&abs(z-o.z)<o.hd+m)return false;return!houses.some(h=>abs(x-h.x)<h.w/2+.1&&abs(z-h.z)<h.d/2+.1)};
 const G6=new Map();for(const o of obs){const e=(o.r||max(o.hw,o.hd))+1;for(let i=floor((o.x-e)/6);i<=floor((o.x+e)/6);i++)for(let j=floor((o.z-e)/6);j<=floor((o.z+e)/6);j++){const k=i*999+j;G6.has(k)||G6.set(k,[]);G6.get(k).push(o)}}function near6(x,z){return G6.get(floor(x/6)*999+floor(z/6))||[]}
 for(let i=0;i<n;i++){const a=sr()*2*PI,q=Math.sqrt(sr())*106,x=cos(a)*q,z=sin(a)*q,e=coast(a)-q;if(e<2)continue;const p=(floor(px(z))*PX+floor(px(x)))*4,R0=id[p],G0=id[p+1],B0=id[p+2],green=G0>R0*1.04&&G0-B0>40;
  if(green?ok(x,z,.05):(e<14&&sr()<.035&&ok(x,z,.3))){const k=.75+sr()*.5,d=sr();L.push({x,z,a:sr()*6.3,s:.75+sr()*.55,sy:(.45+sr()*.55)*(e<18?1.25:1),c:[lin(R0)*k*(.62+d*.5),lin(G0)*k*.72,lin(B0)*k*.55]})}
  else if(Q.touffes&&e>6&&sr()<Q.touffes[0]&&pathDist(x,z)>3&&ok(x,z,.05)){const k=.7+sr()*.6,c=Q.touffes[1];L.push({x,z,a:sr()*6.3,s:.8+sr()*.8,sy:.4+sr()*.6,c:c.map(v=>v*k)})}
  else if(!green&&sr()<.1&&ok(x,z,.1)&&pathDist(x,z)>1){const s=.03+sr()**4*.16,k=.3+sr()*.35;P.push({x,z,a:sr()*6.3,y:s*.2,s,c:[k*1.05*TR.r,k*TR.g,k*.92*TR.b]})}}
 X.scatter(X.tuft,X.grassM,L,touch?34:62);X.scatter(X.pebG,mRoche,P,44)}

// décor instancié
inst(merge([[box(1,1,1),'#fff']]),walls,mBrick);inst(merge([[box(1,1,1),'#fff'],...[...Array(13)].map((_,k)=>[box(.034,.9,1.03),'#eee',[-.45+k*.075,0,0]]),...[...Array(5)].map((_,k)=>[box(1.03,.9,.034),'#eee',[0,0,-.36+k*.18]]),...[-1,1].flatMap(a=>[[box(1.04,.055,1.04),'#ddd',[0,a*.475,0]],...[-1,1].map(b=>[box(.05,1,.05),'#ddd',[a*.497,0,b*.497]])])]),conts,mTole);
inst(merge([[box(.94,.94,.94),'#c79a66'],...[-1,1].flatMap(a=>[[box(1,.14,1),'#8f6a42',[0,a*.43,0]],[box(.14,1,1),'#a37a4c',[a*.43,0,0]],[box(1,1,.14),'#a37a4c',[0,0,a*.43]]])]),crates,mBois);
const pins=trees.filter(t=>t.g==='pin'),feu=trees.filter(t=>t.g==='feu'),morts=trees.filter(t=>t.g==='mort'),cactus=trees.filter(t=>t.g==='cactus'),tr=l=>l.map(t=>({...t,k:0}));
inst(merge([[cyl(.1,.36,5.6,12),'#8a7058',[0,2.8,0]]]),tr(pins),mEcorce);inst(X.FOL.pin,tr(pins).map((t,i)=>({...t,c:['#ffffff','#dfe8cf','#e6ffe0'][i%3]})),X.feuillage('pin'));
inst(merge([[cyl(.2,.42,3,12),'#9a8064',[0,1.5,0]],[cyl(.07,.14,1.7,8),'#9a8064',[.45,3.2,.2],[.3,0,-.7]],[cyl(.07,.14,1.7,8),'#9a8064',[-.5,3.1,-.25],[-.3,0,.75]]]),tr(feu),mEcorce);inst(X.FOL.arbre,tr(feu).map((t,i)=>({...t,c:['#ffffff','#fff3c4','#d9f0c8','#ffe9b0'][i%4]})),X.feuillage('feuille'));
inst(merge([[cyl(.1,.4,4.6,10),'#4a3f3a',[0,2.3,0]],...[[.5,3.1,.2,0,-.8,2],[-.55,2.7,-.3,-.3,.9,1.9],[.1,3.7,.5,.9,-.1,1.5],[-.2,3.9,-.5,-.8,.3,1.4],[.75,4.1,.1,0,-.35,1.3]].map(([x,y,z,a,b,l])=>[cyl(.03,.12,l,7),'#3e3531',[x,y,z],[a,0,b]])]),tr(morts),mEcorce);
inst(merge([[cyl(.34,.38,3.4,12),'#5f8f4a',[0,1.7,0]],[sph(.34,8),'#6a9a52',[0,3.4,0]],...[-1,1].flatMap(k=>[[cyl(.2,.2,.9,10),'#5f8f4a',[k*.62,1.5+k*.35,0],[0,0,PI/2]],[sph(.2,8),'#5f8f4a',[k*1.02,1.5+k*.35,0]],[cyl(.19,.21,1.3,10),'#669650',[k*1.02,2.1+k*.35,0]],[sph(.19,8),'#6a9a52',[k*1.02,2.75+k*.35,0]]]),[sph(.13,7),'#ff7fa0',[.1,3.74,.05]]]),tr(cactus),vmat);
inst(merge([...[...Array(12)].map((_,i)=>[cyl(.17,.215,.46,10),i%2?'#a58d6c':'#8c7556',[(i*.42)**2*.043,.2+i*.42,0],[0,0,-.0175*i]]),[sph(.17,6),'#5b4128',[1.3,4.85,.2]],[sph(.17,6),'#6b4d2c',[.95,4.8,-.22]],[sph(.16,6),'#5b4128',[1.1,4.78,.3]]]),palms,mEcorce);inst(X.FOL.palme,palms,X.feuillage('palme'));
{const g=merge([[ico(1,3),'#c2c0b8'],[ico(.6,3),'#b1b0a6',[.6,-.1,.5]]]),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.13*sin(x*3.1+y*2.3)+.1*sin(z*4.7+x*1.9)+.05*sin(y*9+z*7);p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();inst(g,rocks.map(o=>({...o,c:Q.roche})),mRoche);if(Q.glacons)inst(g,Q.glacons.map(([x,z,s])=>({x,z,s,sy:s*1.3,a:x,y:s*.1,c:'#cfe6f5'})),mRoche)}
inst(X.FOL.buisson,bushes.map(b=>({...b,c:Q.buissons})),X.feuillage('feuille','.03*transformed.y'));
inst(merge([[cyl(.62,.72,3.6,10),'#e2d3b2',[0,2.1,0]],[box(2,.4,2),'#d2c09a',[0,.2,0]],[cyl(.82,.74,.2,10),'#d8c8a4',[0,.5,0]],[cyl(.7,.62,.25,10),'#d8c8a4',[0,3.8,0]],[box(1.9,.35,1.9),'#e8dcc0',[0,4.05,0]]]),cols.map(c=>({...c,c:k0?Q.roche:'#fff'})),mRoche);
inst(merge([[cone(2.5,3,4),'#fff',[0,1.5,0],[0,PI/4,0]],[cone(.8,1.9,3),'#54402f',[0,.9,1.25],[-.45,0,0]]]),tents,mToile);
{const L=(Q.lacs||[]).map(l=>l.slice(0,3));X.U.uEau.value.set(...(Q.eau||[.05,.045,.035]));for(let i=0;i<1400&&L.length<Q.flaques;i++){const k=sr(),D0=Q.dalles&&Q.dalles[0],q=k<.45&&D0,x=q?srr(D0[0]+1,D0[0]+D0[2]-1):srr(-70,70),z=q?srr(D0[1]+1,D0[1]+D0[3]-1):srr(-65,70),r=srr(.9,q?2.7:1.9);if(hypot(x,z)<coast(atan2(z,x))-18&&(q||pathDist(x,z)<2.4)&&free(x,z,r*.8)&&L.every(q=>hypot(q[0]-x,q[1]-z)>q[2]+r+2))L.push([x,z,r])}X.addPuddles(L)}
X.lave(Q.laves||[]);
if(Q.centre==='phare')monde.add(mesh(merge([[cyl(3.3,3.8,1.4,14),'#c9b999',[0,.7,-4]],...[0,1,2,3,4].map(i=>[cyl(2.55-i*.22,2.77-i*.22,2.7,14),i%2?'#b5402f':'#f3ece0',[0,2.6+i*2.7,-4]]),[cyl(2.4,2.1,.5,14),'#0b3440',[0,14.9,-4]],[cyl(1.2,1.2,1.8,10),'#fff2a8',[0,16,-4]],[cone(1.9,1.7,12),'#a83a2c',[0,17.7,-4]]]),mEnduit));
beamG.visible=Q.centre==='phare';
if(Q.centre==='clocher'){monde.add(mesh(merge([[box(5.4,17,5.4),'#fff0e2',[0,8.5,0]]]),mBrick),mesh(merge([[box(6,.5,6),'#d8ccb8',[0,12,0]],[box(6.2,.6,6.2),'#d8ccb8',[0,17.2,0]],...[[0,2.75,0],[0,-2.75,0],[2.75,0,1],[-2.75,0,1]].flatMap(([x,z,r])=>[[box(2,2.9,.14),'#2a2420',[x,14.6,z],[0,r*PI/2,0]],[cyl(1.15,1.15,.16,20),'#f4ead2',[x,9.6,z],[PI/2,0,r*PI/2]]])]),mEnduit),mesh(merge([[cone(4.5,6.5,4),RC[0],[0,20.7,0],[0,PI/4,0]]]),mTuile))}
if(Q.centre==='grue')monde.add(mesh(merge([...[-4,4].flatMap(a=>[-4,4].map(b=>[box(.9,15,.9),'#c9952f',[a,7.5,b]])),...[5,10,15].flatMap(y=>[-4,4].flatMap(k=>[[box(8.8,.5,.5),'#b8842a',[0,y,k]],[box(.5,.5,8.8),'#b8842a',[k,y,0]]])),[box(9.4,.6,9.4),'#7a5a30',[0,15.4,0]],[box(3,2.6,3),'#c9952f',[2,17,2]],[box(1.6,1.8,40),'#c9952f',[-1.5,17.6,9]],[box(3.4,3,4),'#4f5a60',[-1.5,17,-9]],[cyl(.07,.07,8,6),'#2a2a2a',[-1.5,13,24]],[box(7,2.6,2.6),'#b8402f',[-1.5,8,24]]]),mTole));
// jetée, bateaux
if(Q.jetee){const[J,K]=Q.jetee;monde.add(mesh(merge([...[...Array(12)].map((_,i)=>[box(4,.25,1.7),i%2?'#b98350':'#c99461',[J+i*1.9,-.25,K],[0,PI/2,0]]),...[J,J+8,J+16].flatMap(x=>[[cyl(.2,.2,3,6),'#7d5532',[x,-.6,K-2]],[cyl(.2,.2,3,6),'#7d5532',[x,-.6,K+2]]])]),mBois))}
boats=(Q.bateaux||[]).map(([x,z,c,a])=>{const b=mesh(boat(c),mBoite);b.position.set(x,-.3,z);b.rotation.y=a;monde.add(b);return b});
for(const h of houses){h.roof=mesh(merge([[cone(.7071,1,4),h.c,[0,.5,0],[0,PI/4,0]]]),mTuile);h.roof.scale.set(h.w+1.6,2.7,h.d+1.6);h.roof.position.set(h.x,2.65,h.z);monde.add(h.roof)}

/* ---------- Grilles : blocage des tirs (0,5 m) et déplacement (1 m) ---------- */
for(const o of obs){const e=(o.r||max(o.hw,o.hd))+1;
 for(let z=floor((o.z-e+H)*2);z<=(o.z+e+H)*2;z++)for(let x=floor((o.x-e+H)*2);x<=(o.x+e+H)*2;x++)if(inO(o,(x+.5)/2-H,(z+.5)/2-H,.05)&&!o.bas)solid[z*BN+x]=1;
 for(let z=floor(o.z-e+H);z<=o.z+e+H;z++)for(let x=floor(o.x-e+H);x<=o.x+e+H;x++)if(inO(o,x+.5-H,z+.5-H,.72))nav[z*S+x]=1;
 for(let z=floor((o.z-e+H)/6);z<=floor((o.z+e+H)/6);z++)for(let x=floor((o.x-e+H)/6);x<=floor((o.x+e+H)/6);x++){const k=z*64+x;cellObs.has(k)||cellObs.set(k,[]);cellObs.get(k).push(o)}}
for(let z=0;z<S;z++)for(let x=0;x<S;x++){const X=x+.5-H,Z=z+.5-H;if(hypot(X,Z)>coast(atan2(Z,X))-1.5)nav[z*S+x]=1}
dessinePlan()}
const isSolid=(x,z)=>solid[floor((z+H)*2)*BN+floor((x+H)*2)]===1,navB=(x,z)=>nav[floor(z+H)*S+floor(x+H)]!==0;
const clear=(f,a,b,c,d,st)=>{const l=hypot(c-a,d-b),n=max(1,Math.ceil(l/st));for(let i=1;i<n;i++)if(f(a+(c-a)*i/n,b+(d-b)*i/n))return false;return true};
const los=(a,b)=>clear(isSolid,a.x,a.z,b.x,b.z,.4);
function push(e,r=.6){for(let it=0;it<2;it++)for(const o of cellObs.get(floor((e.z+H)/6)*64+floor((e.x+H)/6))||[]){
 if(o.r){const dx=e.x-o.x,dz=e.z-o.z,d=hypot(dx,dz)||.01,m=o.r+r;if(d<m){e.x=o.x+dx/d*m;e.z=o.z+dz/d*m}}
 else{const cx=clamp(e.x,o.x-o.hw,o.x+o.hw),cz=clamp(e.z,o.z-o.hd,o.z+o.hd),dx=e.x-cx,dz=e.z-cz,d=hypot(dx,dz);
  if(d===0){const l=o.hw+r-abs(e.x-o.x),k=o.hd+r-abs(e.z-o.z);if(l<k)e.x+=l*(e.x<o.x?-1:1);else e.z+=k*(e.z<o.z?-1:1)}else if(d<r){e.x=cx+dx/d*r;e.z=cz+dz/d*r}}}
 const a=atan2(e.z,e.x),m=coast(a)-1.2;if(hypot(e.x,e.z)>m){e.x=cos(a)*m;e.z=sin(a)*m}}
const freeSpot=(x,z)=>{for(let r=0;r<22;r+=.8)for(let i=0;i<8;i++){const X=x+cos(i*.785)*r,Z=z+sin(i*.785)*r;if(abs(X)<H-1&&abs(Z)<H-1&&!navB(X,Z))return[X,Z]}return[0,6]};
// A* avec tas binaire
const gS=new Float32Array(S*S),from=new Int32Array(S*S),mark=new Int32Array(S*S);let stamp=0;
function route(ax,az,bx,bz){[ax,az]=freeSpot(ax,az);[bx,bz]=freeSpot(bx,bz);const s=floor(az+H)*S+floor(ax+H),e=floor(bz+H)*S+floor(bx+H),ex=e%S,ez=floor(e/S);stamp+=2;
 const hp=[],hf=[];const add=(k,f)=>{let i=hp.length;while(i){const p=(i-1)>>1;if(hf[p]<=f)break;hp[i]=hp[p];hf[i]=hf[p];i=p}hp[i]=k;hf[i]=f};
 const pop=()=>{const k=hp[0],l=hp.pop(),f=hf.pop(),n=hp.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hf[c+1]<hf[c])c++;if(hf[c]>=f)break;hp[i]=hp[c];hf[i]=hf[c];i=c}hp[i]=l;hf[i]=f}return k};
 gS[s]=0;from[s]=-1;mark[s]=stamp;add(s,0);let n=0,ok=false;
 while(hp.length&&n++<9000){const k=pop();if(k===e){ok=true;break}if(mark[k]===stamp+1)continue;mark[k]=stamp+1;const x=k%S,z=floor(k/S);
  for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const q=k+dz*S+dx;if(nav[q]||mark[q]===stamp+1||(dx&&dz&&(nav[k+dx]||nav[k+dz*S])))continue;const c=gS[k]+(dx&&dz?1.414:1);if(mark[q]===stamp&&gS[q]<=c)continue;mark[q]=stamp;gS[q]=c;from[q]=k;add(q,c+hypot(x+dx-ex,z+dz-ez)*1.25)}}
 stamp++;if(!ok)return null;const p=[];for(let k=e;k!==-1;k=from[k])p.push([k%S+.5-H,floor(k/S)+.5-H]);return p.reverse()}

/* ---------- Mascottes et armes ---------- */
const bodyGeo=SKINS.map(([n,c],i)=>{const eyes=(y=1.62,z=.4,w=.2)=>[-1,1].flatMap(k=>[[sph(.12,8),'#fff',[k*w,y,z],,,1],[sph(.065,6),'#12222a',[k*w,y,z+.09],,,1]]);
 const belly=['#e08c1c','#eef6f7','#ffb199','#ffd3e0','#5cc274','#f4e9d4'][i],P=[[cyl(.46,.56,.75,12),c,[0,.72,0],,,1],[sph(.56,12),c,[0,.42,0],,[1,.55,1],1],[box(.62,.62,.32),'#0f6f7f',[0,.85,-.55]],[box(.5,.18,.36),'#ff4d5e',[0,1.05,-.55]],[sph(.4,10),belly,[0,.72,.24],,[1,1,.85],1]];
 if(i==0)P.push([sph(.52,12),c,[0,1.55,0],,[1,1.1,1]],...[0,1,2,3,4,5].map(k=>[cone(.15,.75,4),k%2?'#3fa35b':'#57c26c',[sin(k)*.17,2.3,cos(k)*.17],[cos(k)*.5,0,-sin(k)*.5]]),...eyes(1.6,.46));
 if(i==1)P.push([sph(.54,12),c,[0,1.5,0],,[1,.95,1.15],1],[cone(.26,.75,4),'#3a6b8b',[0,2.05,-.1],[-.45,0,0],[.45,1,1.3]],[box(.55,.1,.1),'#fff',[0,1.27,.52]],...eyes(1.62,.5,.24));
 if(i==2)P.push([sph(.56,12),c,[0,1.42,0],,[1.25,.75,1],1],...[-1,1].flatMap(k=>[[cyl(.06,.06,.45,6),c,[k*.24,1.95,.1]],[sph(.17,8),'#fff',[k*.24,2.2,.12],,,1],[sph(.09,6),'#12222a',[k*.24,2.2,.25],,,1],[cone(.2,.4,5),'#c9352b',[k*.75,1.55,.1],[0,0,-k*.7]]]),[box(.4,.07,.08),'#7c1a14',[0,1.32,.55]]);
 if(i==3)P.push([cyl(.2,.3,.6,8),c,[0,1.3,0],,,1],[sph(.42,12),c,[0,1.75,.03],,,1],[cone(.17,.55,6),'#ffe9c2',[0,1.66,.6],[2,0,0]],[cone(.11,.22,6),'#1c1c22',[0,1.5,.82],[2.6,0,0]],...[0,1,2].map(k=>[cone(.1,.45,4),'#ff5b90',[0,2.2-k*.07,-.05-k*.17],[-.4-k*.3,0,0]]),...eyes(1.85,.3,.19));
 if(i==4)P.push([sph(.48,12),c,[0,1.5,0],,[1,1.35,1],1],...[-1,1].flatMap(k=>[[cyl(.13,.13,.4,7),c,[k*.58,1.5,0],[0,0,PI/2]],[cyl(.13,.13,.5,7),'#54bd70',[k*.75,1.7,0]]]),...[0,1,2,3,4].map(k=>[sph(.13,6),'#ff6b9a',[sin(k*1.257)*.14,2.2,cos(k*1.257)*.14]]),[sph(.09,6),'#ffd84a',[0,2.28,0]],...eyes(1.66,.42));
 if(i==5)P.push([sph(.46,12),'#f0b98d',[0,1.5,0],,,1],[box(.95,.12,.2),'#ff4d5e',[0,1.68,0],[0,0,0],[1,1,4.7]],[cyl(.75,.85,.12,3),'#1f2730',[0,1.86,0]],[sph(.42,8),'#2b3540',[0,1.95,0],,[1,.75,1]],[sph(.1,6),'#fff',[0,2.08,.36]],...eyes(1.52,.36,.18).slice(0,2),[box(.22,.18,.06),'#14191f',[.18,1.52,.44]],[box(.44,.16,.12),'#6b3f22',[0,1.3,.4]]);
 return merge(P)});
const footG=merge([[box(.28,.24,.46),'#0b3440',[0,.12,.06]]]),handG=c=>merge([[sph(.17,8),c,[0,0,0],,,1]]),handGs=SKINS.map(s=>handG(s[1]));
const gunCache={};function gunGeo(t,r){const k=t+r;if(gunCache[k])return gunCache[k];const c=RAR[r][1],d='#24343c',m='#5b6f78';
 const w='#6b4a2e',S=(r,l,y,z,k=d)=>[cyl(r,r,l,12),k,[0,y,z],[PI/2,0,0]],P={pistolet:[[box(.1,.13,.52),d,[0,.09,.22]],[box(.085,.07,.42),m,[0,.0,.2]],S(.03,.12,.09,.52,m),[box(.09,.3,.15),'#1a2228',[0,-.13,-.0],[.22,0,0]],[box(.095,.1,.12),c,[0,-.1,.02],[.22,0,0]],[box(.02,.02,.14),m,[0,-.06,.15]],[box(.02,.035,.03),m,[0,.17,.44]],[box(.05,.035,.03),m,[0,.17,-.01]],...[0,1,2,3].map(i=>[box(.104,.1,.012),m,[0,.09,.0+i*.026]])],
 mitraillette:[[box(.12,.17,.6),d,[0,.05,.12]],S(.055,.3,.06,.55),S(.025,.42,.06,.62,m),[box(.075,.46,.12),'#1a2228',[0,-.24,.28],[-.12,0,0]],[box(.08,.1,.13),c,[0,-.1,.28]],[box(.08,.26,.12),'#1a2228',[0,-.13,-.06],[.25,0,0]],[box(.05,.05,.34),m,[0,.06,-.32]],[box(.08,.2,.04),c,[0,.0,-.5]],[box(.06,.03,.4),m,[0,.15,.1]],[box(.02,.06,.02),m,[0,.19,.3]],[box(.05,.06,.03),m,[0,.19,-.06]]],
 pompe:[S(.045,1.05,.1,.5,m),S(.04,.85,.01,.42),[box(.12,.17,.42),d,[0,.04,-.08]],S(.075,.32,.01,.46,w),...[0,1,2,3].map(i=>S(.079,.02,.01,.36+i*.065,c)),[box(.09,.17,.42),w,[0,-.06,-.42],[-.2,0,0]],[box(.092,.19,.05),c,[0,-.105,-.63],[-.2,0,0]],[box(.02,.03,.02),'#ffd27a',[0,.16,1]]],
 assaut:[[box(.11,.17,.55),d,[0,.05,.05]],[box(.1,.13,.42),'#1a2228',[0,.06,.5]],...[0,1,2,3,4].map(i=>[box(.106,.05,.035),m,[0,.07,.36+i*.07]]),S(.026,.42,.07,.88,m),S(.042,.13,.07,1.08),[box(.075,.4,.15),c,[0,-.2,.2],[-.22,0,0]],[box(.08,.27,.12),'#1a2228',[0,-.13,-.1],[.3,0,0]],[box(.07,.1,.3),m,[0,.04,-.34]],[box(.085,.22,.2),'#1a2228',[0,.0,-.5]],[box(.06,.025,.75),m,[0,.145,.2]],[box(.09,.02,.16),'#11181d',[0,.165,.1]],[box(.01,.1,.05),'#11181d',[-.05,.215,.14]],[box(.01,.1,.05),'#11181d',[.05,.215,.14]],[box(.11,.01,.05),'#11181d',[0,.265,.14]]],
 sniper:[[box(.1,.15,.62),d,[0,.03,.02]],S(.028,1.15,.07,.85,m),S(.05,.16,.07,1.42),[box(.095,.13,.5),w,[0,-.03,.35]],[box(.09,.17,.45),w,[0,-.06,-.42],[-.12,0,0]],[box(.092,.19,.05),c,[0,-.09,-.65],[-.12,0,0]],[box(.08,.18,.14),c,[0,-.13,.14]],S(.048,.42,.215,.06,'#11181d'),S(.065,.12,.215,.3,'#11181d'),S(.06,.1,.215,-.17,'#11181d'),[box(.04,.07,.05),m,[0,.14,.16]],[box(.04,.07,.05),m,[0,.14,-.05]],[cyl(.012,.012,.14,8),m,[.1,.06,-.1],[0,0,1.2]]],
 bazooka:[S(.16,1.5,.15,.2,c),S(.21,.2,.15,.98),S(.2,.16,.15,-.56),...[0,1,2].map(i=>S(.168,.05,.15,-.2+i*.35)),[sph(.15,7),'#6b4423',[0,.15,1.06]],[box(.07,.26,.1),d,[0,-.12,.2],[.2,0,0]],[box(.07,.22,.1),d,[0,-.1,.55]],[box(.06,.12,.12),m,[-.18,.26,.3]]]}[t];return gunCache[k]=merge(P)}
const chuteG=[...SKINS.map(s=>s[1])].map(c=>merge([[new T.SphereGeometry(1.9,10,5,0,2*PI,0,PI/2.3),c,[0,2.6,0],,[1,.75,1]],[new T.SphereGeometry(1.93,10,2,0,2*PI,0,PI/7),'#fff',[0,2.6,0],,[1,.75,1]],...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[box(.04,1.9,.04),'#fff',[a*.75,2.3,b*.75],[b*.55,0,-a*.55]])]));
const itemG={soin:merge([[box(.7,.5,.5),'#fff'],[box(.36,.12,.52),'#ff4d5e'],[box(.12,.36,.52),'#ff4d5e'],[box(.3,.1,.1),'#ff4d5e',[0,.3,0]]]),bouclier:merge([[cyl(.22,.26,.5,8),'#28a8ff'],[cyl(.1,.2,.18,8),'#8ed4ff',[0,.33,0]],[cyl(.11,.11,.14,7),'#8f5a2c',[0,.46,0]]])};
const discM=RAR.map(r=>new T.MeshBasicMaterial({color:r[1],transparent:true,opacity:.75,depthWrite:false})),discG=new T.RingGeometry(.55,.85,20);discG.rotateX(-PI/2);
const chestG=merge([[box(1.5,.7,.95),'#b3692e',[0,.4,0]],[cyl(.48,.48,1.5,10),'#ce7f3b',[0,.75,0],[0,0,PI/2]],...[-.5,.5].map(x=>[box(.16,1.2,1.02),'#ffcf4a',[x,.62,0]]),[box(.3,.32,.1),'#ffe79a',[0,.72,.5]]]),chestO=merge([[box(1.5,.7,.95),'#7d5a40',[0,.4,0]],[box(1.3,.06,.75),'#33241a',[0,.76,0]],[box(1.5,.9,.16),'#94694a',[0,1.1,-.5],[-.3,0,0]]]);
const mCoffre=X.pbr('bois',.9,{obj:1});const dropG=merge([[box(1.9,1.5,1.9),'#ff4d5e',[0,.75,0]],[box(.35,1.56,1.96),'#fff',[0,.76,0]],[box(1.96,1.56,.35),'#fff',[0,.76,0]]]);
const plane=mesh(merge([[cyl(1.7,1,11,10),'#ff5a4e',[0,0,0],[PI/2,0,0]],[sph(1.7,10),'#fff6e6',[0,0,5.4],,[1,1,.8]],[box(18,.3,3),'#fff6e6',[0,.9,1]],[box(6,.2,1.6),'#fff6e6',[0,.5,-5]],[box(.25,2.6,1.8),'#35616b',[0,1.5,-5]],[box(1.9,.8,1.5),'#0b3440',[0,1.2,3.6]],...[-5,5].map(x=>[cyl(.7,.5,2.4,8),'#1b9bb0',[x,.7,2.2],[PI/2,0,0]])]),mBoite);plane.visible=false;scene.add(plane);
const props=[-5,5].map(x=>{const p=mesh(merge([[box(3.6,.25,.1),'#0b3440']]));p.position.set(x,.7,3.6);plane.add(p);return p});

/* ---------- Tempête, particules, traçantes ---------- */
const sc=document.createElement('canvas');sc.width=64;sc.height=128;{const c=sc.getContext('2d'),q=c.createLinearGradient(0,0,0,128);q.addColorStop(0,'rgba(150,40,75,0)');q.addColorStop(1,'rgba(165,40,75,.8)');c.fillStyle=q;c.fillRect(0,0,64,128);c.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<9;i++)c.fillRect(i*7+2,rr(20,80),2,rr(20,50))}
const st=new T.CanvasTexture(sc);st.wrapS=T.RepeatWrapping;st.repeat.x=40;
const stormW=new T.Mesh(new T.CylinderGeometry(1,1,16,96,1,true),new T.MeshBasicMaterial({map:st,transparent:true,side:2,depthWrite:false,fog:false}));stormW.position.y=8;
const og=new T.RingGeometry(1,60,96);og.rotateX(-PI/2);const stormF=new T.Mesh(og,new T.MeshBasicMaterial({color:'#ff2f6a',transparent:true,opacity:.24,depthWrite:false,fog:false}));stormF.position.y=.07;scene.add(stormW,stormF);
const NP=420,parts=[],pm=new T.InstancedMesh(box(1,1,1),new T.MeshBasicMaterial(),NP);pm.frustumCulled=false;for(let i=0;i<NP;i++)pm.setColorAt(i,C.set('#fff'));scene.add(pm);
const NB=300,bm=new T.InstancedMesh(box(1,1,1),new T.MeshBasicMaterial(),NB);bm.frustumCulled=false;for(let i=0;i<NB;i++)bm.setColorAt(i,C.set('#fff'));scene.add(bm);
const nearView=(x,z,d=55)=>G.view&&abs(x-G.view.x)<d&&abs(z-G.view.z)<d;
function burst(x,y,z,n,c,sp=6,sz=.22,life=.5){if(!nearView(x,z))return;for(let i=0;i<n&&parts.length<NP;i++){const a=rnd()*6.28,v=sp*rnd();parts.push({x,y,z,vx:cos(a)*v,vz:sin(a)*v,vy:rr(.2,1)*sp*.8,s:sz*rr(.6,1.4),t:life*rr(.6,1.2),l:life,c:Array.isArray(c)?pickOf(c):c})}}

/* ---------- Son ---------- */
let AC,master,noise;function audio(){if(AC){AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=save.mute?0:.5;master.connect(AC.destination);noise=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}catch(e){AC=null}}
function env(v,t,x){const q=AC.createGain(),n=AC.currentTime;q.gain.setValueAtTime(v,n);q.gain.exponentialRampToValueAtTime(.0008,n+t);let o=q;if(AC.createStereoPanner){o=AC.createStereoPanner();o.pan.value=clamp(x,-.8,.8);q.connect(o)}o.connect(master);return q}
function nz(v,t,f,x=0){const s=AC.createBufferSource(),b=AC.createBiquadFilter();s.buffer=noise;b.type='lowpass';b.frequency.value=f;s.connect(b);b.connect(env(v,t,x));s.start(0,rnd()*.5,t)}
function tone(v,t,a,b,ty='square',x=0,del=0){const o=AC.createOscillator(),n=AC.currentTime+del;o.type=ty;o.frequency.setValueAtTime(a,n);o.frequency.exponentialRampToValueAtTime(b,n+t);const q=AC.createGain();q.gain.setValueAtTime(.0001,n);q.gain.linearRampToValueAtTime(v,n+.008);q.gain.exponentialRampToValueAtTime(.0008,n+t);q.connect(master);o.start(n);o.stop(n+t)}
function snd(k,x,z){if(!AC||save.mute)return;let v=1,p=0;if(x!=null&&G.view){const d=hypot(x-G.view.x,z-G.view.z);v=clamp(1-d/60,0,1)**2;p=(x-G.view.x)/30;if(v<.02)return}
 ({pistolet:()=>nz(v*.6,.14,2600,p),mitraillette:()=>nz(v*.4,.08,3400,p),pompe:()=>{nz(v,.3,1500,p);},assaut:()=>nz(v*.55,.12,2200,p),sniper:()=>{nz(v,.5,1900,p);tone(v*.2,.3,300,60)},bazooka:()=>{nz(v*.7,.3,700,p)},poing:()=>nz(v*.3,.07,900,p),boom:()=>{nz(v*1.3,.8,500,p);tone(v*.5,.5,120,35,'sine')},
 hit:()=>tone(.12,.06,900,700,'triangle'),kill:()=>[520,660,880].forEach((f,i)=>tone(.14,.14,f,f,'triangle',0,i*.07)),hurt:()=>tone(.2,.14,190,90,'sawtooth'),pick:()=>tone(.13,.1,500,900,'triangle'),chest:()=>[440,554,659,880].forEach((f,i)=>tone(.12,.2,f,f,'triangle',0,i*.06)),reload:()=>{nz(.2,.05,4000)},dash:()=>nz(.25,.16,1200),heal:()=>tone(.13,.3,400,800,'sine'),warn:()=>[0,.22].forEach(t=>tone(.12,.18,620,620,'square',0,t)),win:()=>[523,659,784,1047,784,1047].forEach((f,i)=>tone(.17,.3,f,f,'triangle',0,i*.13)),lose:()=>[400,340,260].forEach((f,i)=>tone(.16,.35,f,f*.9,'triangle',0,i*.2))})[k]?.()}

/* ---------- État de partie ---------- */
const G={mode:'menu',ents:[],loot:[],chests:[],bullets:[],nums:[],view:null,t:0,paused:false};
const dyn=new T.Group();scene.add(dyn);
function mkEnt(i,skin,name,bot){const o=new T.Group(),body=mesh(bodyGeo[skin],mPeau),f1=mesh(footG,mPeau),f2=mesh(footG,mPeau),arm=new T.Group(),h1=mesh(handGs[skin],mPeau),h2=mesh(handGs[skin],mPeau),gun=mesh(gunGeo('pistolet',0),mArme),ch=mesh(chuteG[skin]);
 arm.add(h1,h2,gun);arm.position.set(0,.95,.35);gun.visible=false;f1.position.x=-.22;f2.position.x=.22;ch.visible=false;o.add(body,f1,f2,arm,ch);dyn.add(o);
 return{i,skin,name,bot,o,body,f1,f2,arm,h1,h2,gun,ch,x:0,z:0,y:0,vx:0,vz:0,a:0,hp:100,sh:0,alive:true,st:'avion',slots:[null,null],cur:0,cd:0,rel:0,soin:0,bouclier:0,cast:null,dash:0,dcd:0,dx:0,dz:0,walk:0,kick:0,flash:0,rev:0,kills:0,dealt:0,think:rnd()*.3,mem:0,tgt:null,react:0,path:null,goal:null,sx:1,stuck:0,wander:0}}
const wep=e=>e.slots[e.cur]||null,wdef=e=>W[wep(e)?wep(e).k:'poing'];
function setGun(e){const w=wep(e);e.gun.visible=!!w;if(w)e.gun.geometry=gunGeo(w.k,w.r);const m=!w;e.h1.position.set(m?-.45:-.02,m?0:-.12,m?.25:.02);e.h2.position.set(m?.45:.08,m?0:-.06,m?.25:w&&w.k==='pistolet'?.1:.5)}
function addLoot(x,z,it,from){const o=new T.Group(),m=mesh(it.k==='soin'||it.k==='bouclier'?itemG[it.k]:gunGeo(it.k,it.r),itemG[it.k]?vmat:mArme),d=new T.Mesh(discG,discM[it.r||0]);if(W[it.k])m.scale.setScalar(1.35);d.position.y=.09;o.add(m,d);if(from){x+=rr(-1.7,1.7);z+=rr(-1.7,1.7)}const p={x,z};push(p,.5);o.position.set(p.x,0,p.z);dyn.add(o);const l={id:lootId=(lootId+1)%8000,x:p.x,z:p.z,it,o,m,t:rnd()*6};G.loot.push(l);return l}
let lootId=0;
function rmLoot(l){dyn.remove(l.o);const i=G.loot.indexOf(l);if(i>=0)G.loot.splice(i,1)}
const rarity=b=>{const r=rnd()+b;return r>1.12?3:r>.88?2:r>.55?1:0};
const newGun=(b=0)=>{const r=rarity(b),k=pickOf(b>.4?['pompe','assaut','assaut','sniper','mitraillette','bazooka']:['pistolet','pistolet','mitraillette','mitraillette','pompe','pompe','assaut','sniper']);return{k,r:k==='bazooka'?3:r,ammo:W[k].mag}};
const newItem=b=>rnd()<.62?newGun(b):{k:rnd()<.5?'soin':'bouclier',r:1};
function addChest(x,z,drop){const m=mesh(drop?dropG:chestG,drop?mBoite:mCoffre);m.position.set(x,drop?55:0,z);dyn.add(m);let ch;if(drop){ch=mesh(chuteG[2]);ch.scale.setScalar(1.6);m.add(ch)}const c={x,z,m,open:false,drop,y:drop?55:0,ch};G.chests.push(c);return c}
function openChest(c,e){if(c.open||c.y>0)return;c.open=true;if(c.drop)dyn.remove(c.m);else c.m.geometry=chestO;for(let i=0;i<(c.drop?2:1);i++)addLoot(c.x,c.z+1.2,newGun(c.drop?.65:.25),1);addLoot(c.x,c.z+1.2,{k:'bouclier',r:1},1);if(rnd()<.6||c.drop)addLoot(c.x,c.z+1.2,{k:'soin',r:1},1);burst(c.x,1,c.z,18,['#ffcf4a','#fff','#ff4d5e'],7);if(e===G.me)snd('chest')}

function clearGame(){while(dyn.children.length)dyn.remove(dyn.children[0]);G.ents=[];G.loot=[];G.chests=[];G.bullets=[];G.nums=[];parts.length=0;$('feed').textContent=''}
function start(hu){hu=Array.isArray(hu)?hu:null;clearGame();G.client=false;G.host=!!hu;G.net=!!hu;G.done=false;G.team=!!hu&&N.team;N.ev=[];G.mode='jeu';G.t=0;G.yaw=0;G.pitch=-.35;G.rec=0;inp.ads=false;G.paused=false;G.over=false;G.drops=0;G.diff=DIFF[save.diff];G.keysAct=0;
 const names=[...NAMES].sort(()=>rnd()-.5);G.me=mkEnt(0,save.skin,'Toi',false);G.ents.push(G.me);if(hu)hu.forEach((h,i)=>{if(!i){G.me.name=h.name;G.me.peer=h.peer}else{const e=mkEnt(i,h.skin,h.name,false);e.net=true;e.peer=h.peer;e.cmd=h.cmd;G.ents.push(e)}if(G.team)G.ents[i].team=1});for(let i=G.ents.length;i<24;i++){const e=mkEnt(i,floor(rnd()*6),names[i],true);G.ents.push(e)}G.view=G.me;
 for(const[x,z]of lootSpots)if(rnd()<.8)addLoot(x,z,newItem(0));for(const[x,z]of chestSpots){const[X,Z]=freeSpot(x,z);addChest(X,Z)}
 const a=rnd()*2*PI;G.pl={a,t:0,x:0,z:0};G.zone={x:0,z:0,r:128,ph:0,s:'wait',t:PHASES[0][0]+16,n:null};nextZone();
 G.hu=hu;const sp=[...chestSpots].sort(()=>rnd()-.5);for(const e of G.ents)if(e.bot){const p=sp[e.i-1]||pickOf(lootSpots);e.goalDrop=[p[0]+rr(-5,5),p[1]+rr(-5,5)];const d=e.goalDrop[0]*sin(a)+e.goalDrop[1]*cos(a);e.jumpT=clamp((d+125)/30-.6,1.2,8)+rnd()*.4}
 plane.visible=true;plane.rotation.y=a;G.yaw=a;grabMouse();$('lobby').hidden=$('menu').hidden=$('end').hidden=$('pause').hidden=true;$('hud').hidden=false;$('touch').hidden=!touch;$('bot').style.visibility='hidden';msg(touch?'Touche « Sauter » au bon moment':'Espace pour sauter',4);uiKey='';alive();inp.fire=false;}
function menu(){freeMouse();clearGame();G.client=G.host=G.net=G.team=false;$('lobby').hidden=true;G.mode='menu';plane.visible=false;$('menu').hidden=false;$('hud').hidden=$('end').hidden=$('pause').hidden=$('map').hidden=true;stormW.visible=stormF.visible=false;$('storm').style.opacity=0;
 const a=PI*.5-.32,r=coast(a)-9;const e=mkEnt(0,save.skin,'',false);e.x=cos(a)*r;e.z=sin(a)*r;e.st='sol';e.slots[0]={k:'assaut',r:3,ammo:1};setGun(e);G.ents=[e];G.view=e;G.menuE=e;
 for(let i=0;i<4;i++){const q=mkEnt(i+1,(save.skin+1+i)%6,'',false);q.x=e.x+[-5,4.6,-9.5,9][i];q.z=e.z-[5,6,10,11][i];push(q);q.a=[.5,-.4,1,-.9][i];q.st='sol';q.slots[0]={k:['pompe','sniper','mitraillette','bazooka'][i],r:i%4,ammo:1};setGun(q);G.ents.push(q)}
 addChest(e.x+2.6,e.z-1.4);$('best').textContent=save.games?`${save.wins} victoire${save.wins>1?'s':''} en ${save.games} partie${save.games>1?'s':''}, record ${save.best} élim.`:''}
function nextZone(){const z=G.zone,p=PHASES[z.ph];if(!p){z.n=null;return}const m=max(0,min(z.r,100)-p[2]);let x=0,y=0;for(let i=0;i<30;i++){const a=rnd()*6.28,r=rnd()*m*.75;x=z.x+cos(a)*r;y=z.z+sin(a)*r;if(hypot(x,y)<62&&!navB(x,y))break}z.n={x,z:y,r:p[2]}}
const foe=(a,b)=>a!==b&&!(a.team&&a.team===b.team);
let msgT=0;function msg(t,d=2.2){$('msg').textContent=t;$('msg').style.opacity=1;msgT=d}
function feed(k,v,how){const d=document.createElement('div');d.textContent=k?`${k.name} a éliminé ${v.name} (${how})`:`${v.name}, avalé par la tempête`;if(k===G.me||v===G.me)d.className='me';$('feed').append(d);while($('feed').children.length>(vw<640?3:5))$('feed').firstChild.remove();setTimeout(()=>d.remove(),6000)}
const alive=()=>{const n=G.ents.filter(e=>e.alive).length;$('alive').textContent=n;$('kills').textContent=G.me.kills;return n};

/* ---------- Combat ---------- */
function shoot(e){const w=wep(e),d=wdef(e);if(e.cd>0||e.rel>0||e.st!=='sol'||e.dash>0)return;if(w&&w.ammo<=0){reload(e);return}
 e.calm=0; e.cd=d.cd*(e.bot&&!d.auto?1.35:1);e.cast=null;e.rev=1.5;e.kick=1;if(G.client&&e===G.me)N.fT=.13;if(G.host&&(e.net||!e.bot||humanNear(e)))ev('s',e.i,Math.round(e.a*100));snd(w?w.k:'poing',e.x,e.z);const mul=(w?RMUL[w.r]:1);
 if(d.melee){for(const q of G.ents)if(foe(e,q)&&q.alive&&q.st==='sol'){const l=hypot(q.x-e.x,q.z-e.z);if(l<d.range&&abs(angDiff(e.a,atan2(q.x-e.x,q.z-e.z)))<1){hurt(q,d.dmg,e,'Poings');break}}return}
 w.ammo--;const mx=e.x+sin(e.a)*1.1,mz=e.z+cos(e.a)*1.1;if(e===G.me){G.rec=(G.rec||0)+(d.pel||d.boom||w.k==='sniper'?.05:.011)*(inp.ads?.6:1);G.flashT=.05}if(!(e===G.me&&fpv()))burst(mx,1,mz,3,['#fff2a8','#ffb81c'],4,.2,.14);
 const mv=hypot(e.vx,e.vz)>3?1.35:1;for(let i=0;i<(d.pel||1);i++){const a=e.a+(rnd()+rnd()-1)*d.spr*mv*(e.ads?.5:1.4),vy=e.p!=null?Math.tan(e.p+(rnd()-.5)*d.spr*(e.ads?.4:1)):0,s=d.sp*(d.pel?rr(.9,1.1):1);G.bullets.push({y:e.p!=null?1.62:1.05,dy:vy,tr:0,me:e===G.me&&fpv(),x:e.x+sin(a)*.5,z:e.z+cos(a)*.5,dx:sin(a),dz:cos(a),a,s,l:d.range,e,dmg:d.dmg*mul,k:w.k,boom:d.boom,c:w.r>1?RAR[w.r][1]:'#fff6c0'})}
 if(e===G.me&&!still)G.shake=max(G.shake||0,d.pel||d.boom||w.k==='sniper'?.45:.13);if(w.ammo<=0)reload(e)}
function reload(e){const w=wep(e),d=wdef(e);if(!w||e.rel>0||w.ammo>=d.mag)return;e.rel=d.rel;e.cast=null;if(e===G.me)snd('reload')}
function hurt(q,dmg,by,how){if(G.client)return;if(!q.alive||q.st!=='sol')return;if(!q.bot&&by&&by.bot)dmg*=G.diff.dmg;if(by&&by.bot&&q.bot)dmg*=G.t<75?.08:G.t<130?.11:.25;const s=min(q.sh,how==='zone'?0:dmg);q.sh-=s;q.hp-=dmg-s;q.flash=.12;
 if(by){by.dealt+=dmg;if(q.bot&&(!q.tgt||rnd()<.35)){q.tgt=by;q.mem=3;q.lx=by.x;q.lz=by.z;q.react=max(q.react,G.diff.react*.5)}}
 if(how!=='zone'){burst(q.x,1,q.z,4,s>0?['#28a8ff','#bfe6ff']:['#fff',SKINS[q.skin][1]],5,.17,.35)}
 if(G.host&&how!=='zone'&&((by&&by.net)||q.net))ev('h',by?by.i:-1,q.i,Math.round(dmg),s>0?1:0);if(G.host&&how==='zone'&&q.net&&rnd()<.1)ev('h',-1,q.i,0,0);
 if(by===G.me){const l=G.nums.find(n=>n.q===q&&n.t>.55);if(l){l.v+=dmg;l.t=.9}else G.nums.push({q,x:q.x,z:q.z,v:dmg,t:.9,s:s>0});snd('hit')}
 if(q===G.me){$('hurt').style.opacity=.75;if(how!=='zone')snd('hurt');q.hurtA=by?atan2(by.x-q.x,by.z-q.z):null;q.hurtT=by?1:0}
 if(q.hp<=0)die(q,by,how)}
function die(q,by,how){q.alive=false;q.hp=0;dyn.remove(q.o);burst(q.x,1,q.z,30,[SKINS[q.skin][1],'#fff','#ffcf4a'],9,.32,.8);for(const w of q.slots)if(w)addLoot(q.x,q.z,{...w,ammo:W[w.k].mag},1);for(const k of['soin','bouclier'])if(q[k])addLoot(q.x,q.z,{k,r:1},1);
 if(by&&by!==q){by.kills++;if(by===G.me){msg(`${q.name} éliminé !`,1.6);snd('kill')}}feed(by===q?null:by,q,how);if(G.host)ev('k',by&&by!==q?by.i:-1,q.i,HOW.indexOf(how));const n=alive();
 if(G.host)judge(q,by,n);else if(q===G.me)finish(n+1,by);else if(n===1&&G.me.alive)finish(1);if(G.view===q)G.view=nextView(q,by)}
const nextView=(q,by)=>G.ents.find(e=>e.alive&&q.team&&e.team===q.team&&e.st!=='avion')||(by&&by.alive?by:G.ents.find(e=>e.alive&&e.st==='sol'))||q;
function boomFx(x,z){burst(x,.6,z,60,['#ffb81c','#ff5a4e','#fff','#6b4423'],15,.5,.7);snd('boom',x,z);if(nearView(x,z,25)&&!still)G.shake=1}
function boom(x,z,b){if(G.client)return;boomFx(x,z);if(G.host)ev('b',Math.round(x*10),Math.round(z*10));for(const q of[...G.ents]){const d=hypot(q.x-x,q.z-z);if(q.alive&&(q===b.e||foe(b.e,q))&&d<b.boom&&los({x,z},q))hurt(q,b.dmg*(1-d/b.boom*.6)*(q===b.e?.5:1),b.e,'Lance-coco')}}
function finish(place,by){if(G.over)return;G.over=true;freeMouse();$('map').hidden=true;save.games++;save.best=max(save.best,G.me.kills);if(place===1)save.wins++;store.set(save);snd(place===1?'win':'lose');
 $('et').textContent=place===1?'Dernier debout !':`${place}e sur 24`;$('es').textContent=place===1?'L\'île est à toi.':by?by===G.me?'Tu t\'es explosé tout seul.':`Éliminé par ${by.name}.`:'La tempête t\'a eu.';
 const m=floor(G.t/60),s=String(floor(G.t%60)).padStart(2,'0');$('stats').innerHTML=[[G.me.kills,'éliminations'],[Math.round(G.me.dealt),'dégâts'],[`${m}:${s}`,'survie']].map(([a,b])=>`<span><b>${a}</b>${b}</span>`).join('');
 if(place===1&&G.team)$('es').textContent="L'île est à ton équipe.";const run=G.me;endBtns();setTimeout(()=>{if(G.mode==='jeu'&&G.me===run){$('end').hidden=false;$('hud').hidden=true}},place===1?1500:900)}
const val=w=>w?W[w.k].v+w.r*.7:0;
function take(l,e){if(G.client)return false;const it=l.it;if(it.k==='soin'||it.k==='bouclier'){if(e[it.k]>=3)return false;e[it.k]++}else{const f=e.slots.indexOf(null);let s=f>=0?f:e.cur;if(f<0){if(e.bot)s=val(e.slots[0])<=val(e.slots[1])?0:1;addLoot(e.x,e.z,e.slots[s],1)}const had=wep(e);e.slots[s]=it;if(!had||f<0)e.cur=s;e.rel=0;setGun(e)}rmLoot(l);if(e===G.me)snd('pick');return true}
function heal(e,k){if(e.cast||!e[k]||e.st!=='sol'||(k==='soin'?e.hp>=100:e.sh>=100))return;e.rel=0;e.cast={k,t:0,d:k==='soin'?2.2:1.5}}
function swap(e,i){if(e.cur===i||!e.slots[i])return;e.cur=i;e.rel=0;e.cd=max(e.cd,.25);setGun(e)}
function dash(e,x,z){if(e.dcd>0||e.st!=='sol')return;const l=hypot(x,z);if(l<.1){x=sin(e.a);z=cos(e.a)}else{x/=l;z/=l}e.dash=.2;e.dcd=2.4;e.dx=x;e.dz=z;e.cast=null;burst(e.x,.3,e.z,8,['#fff','#f0d79c'],4,.25,.4);if(e===G.me)snd('dash')}
function jump(e){if(e.st!=='avion')return;e.st='chute';e.x=G.pl.x;e.z=G.pl.z;e.y=44;e.ch.visible=true;if(e===G.me){msg('Vise un coffre !',2)}}

/* ---------- Entrées ---------- */
const inp={k:{},mx:innerWidth/2,my:innerHeight/2-80,fire:false,L:null,R:null};
addEventListener('keydown',e=>{if(G.mode!=='jeu'||e.ctrlKey||e.metaKey)return;const c=e.code;if(['Space','Tab','ArrowUp','ArrowDown'].includes(c))e.preventDefault();if(e.repeat)return;inp.k[c]=1;const m=G.me;
 if(c==='Escape'||c==='KeyP'){pause($('pause').hidden);return}if(c==='KeyV'){setView(!save.fp);return}if(c==='KeyM'||c==='Tab'){$('map').hidden=!$('map').hidden;return}if(G.paused||!m.alive)return;
 if(c==='Space'){act(m.st==='avion'?'e':'d')}if(c==='KeyE'||c==='KeyF')act('e');if(c==='KeyR')act('r');if(c==='Digit1')act('0');if(c==='Digit2')act('1');if(c==='Digit3')act('s');if(c==='Digit4')act('b')});
addEventListener('keyup',e=>{inp.k[e.code]=0});addEventListener('blur',()=>{inp.k={};inp.fire=false;inp.L=inp.R=null;if(G.mode==='jeu'&&!G.over&&!G.net)pause(true)});
const gl=$('gl');gl.addEventListener('contextmenu',e=>e.preventDefault());
gl.addEventListener('pointerdown',e=>{if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();if(e.pointerType==='mouse'){if(G.mode==='jeu'&&fpv()&&!lockOK()&&!inp.free&&!G.over){grabMouse();return}if(e.button===0)inp.fire=inp.tap=true;if(e.button===2)inp.ads=true;return}$('touch').hidden=false;const s={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:0,y:0};if(e.clientX<innerWidth/2)inp.L=s;else inp.R=s;try{gl.setPointerCapture(e.pointerId)}catch(_){}});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){inp.mouse=true;if(fpv()&&G.mode==='jeu'){if(lockOK()||inp.free)look(clamp(e.movementX||0,-220,220),clamp(e.movementY||0,-220,220))}inp.mx=e.clientX;inp.my=e.clientY;return}if(fpv()&&inp.R&&inp.R.id===e.pointerId){look((e.clientX-inp.R.x0)*2.1,(e.clientY-inp.R.y0)*2.1);inp.R.x0=e.clientX;inp.R.y0=e.clientY;return}for(const s of[inp.L,inp.R])if(s&&s.id===e.pointerId){let x=(e.clientX-s.x0)/52,y=(e.clientY-s.y0)/52,l=hypot(x,y);if(l>1){x/=l;y/=l}s.x=x;s.y=y}});
const up=e=>{if(e.pointerType==='mouse'){if(e.button===2)inp.ads=false;else inp.fire=false;return}if(inp.L&&inp.L.id===e.pointerId)inp.L=null;if(inp.R&&inp.R.id===e.pointerId)inp.R=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
gl.addEventListener('wheel',()=>{if(G.mode==='jeu')act(G.me.cur?'0':'1')},{passive:true});
const fpv=()=>!!save.fp;
function moveV(){const v=rawV();if(!fpv())return v;const c=cos(G.yaw),s=sin(G.yaw);return[-c*v[0]-s*v[1],s*v[0]-c*v[1]]}
function look(dx,dy){const k=.0023*save.sens*(inp.ads?.45:1);G.yaw-=dx*k;G.pitch=clamp(G.pitch-dy*k,-1.35,1.35)}
const lockOK=()=>document.pointerLockElement===gl;let everLock=false;
function grabMouse(){if(!fpv()||touch||lockOK()||G.mode!=='jeu')return;try{const p=gl.requestPointerLock();if(p&&p.catch)p.catch(()=>{if(!everLock)inp.free=true})}catch(e){inp.free=true}}
document.addEventListener('pointerlockerror',()=>{if(!everLock)inp.free=true});
document.addEventListener('pointerlockchange',()=>{if(lockOK()){everLock=true;inp.free=false;return}inp.fire=inp.ads=false;if(G.mode==='jeu'&&fpv()&&!G.over&&!inp.keep&&$('pause').hidden&&$('map').hidden)pause(true);inp.keep=false});
const freeMouse=()=>{if(lockOK()){inp.keep=true;document.exitPointerLock()}};
function setView(v){save.fp=v?1:0;store.set(save);inp.ads=false;if(G.mode==='jeu'){if(v)grabMouse();else freeMouse()}$('vfp').setAttribute('aria-pressed',!!v);$('vtop').setAttribute('aria-pressed',!v)}
function rawV(){if(inp.L)return[inp.L.x,inp.L.y];const k=inp.k;return[(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),(k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0)]}
const nearest=(e)=>{let b=null,bd=2.6;for(const c of G.chests){const d=hypot(c.x-e.x,c.z-e.z)-(c.drop?.8:.3);if(!c.open&&c.y<=0&&d<bd){bd=d;b={c}}}for(const l of G.loot){const d=hypot(l.x-e.x,l.z-e.z);if(d<bd){bd=d;b={l}}}return b};
function run(m,c){if(!m.alive)return;if(c==='e')interact(m);else if(c==='d')dash(m,...(m===G.me?moveV():[m.in.x,m.in.z]));else if(c==='r')reload(m);else if(c==='0'||c==='1')swap(m,+c);else if(c==='s')heal(m,'soin');else if(c==='b')heal(m,'bouclier')}
function act(c){const m=G.me;if(G.mode!=='jeu'||!m.alive)return;if(!G.client){run(m,c);return}N.cmds.push([++N.cn,c]);if(N.cmds.length>8)N.cmds.shift();if('d01r'.includes(c)&&m.st==='sol'){run(m,c);if(c==='0'||c==='1')N.curT=.5}}
function interact(m){if(m.st==='avion'){if(G.pl.t>1)jump(m);return}if(m.st!=='sol'||!m.alive)return;const n=nearest(m);if(n)n.c?openChest(n.c,m):take(n.l,m)}
function pause(p){if(G.mode!=='jeu'||(G.over&&p))return;G.paused=p&&!G.net;$('pause').hidden=!p;if(!p)grabMouse();if(p){freeMouse();inp.fire=false;$('resume').focus()}}
const click=(i,f)=>$(i).addEventListener('click',e=>{audio();f();e.currentTarget.blur()});
click('play',()=>{clearTimeout(attente);$('charge').hidden=true;batir(tirage(+$('carte').value));start()});click('again',()=>{if(G.net)return hostGo();if(+$('carte').value<0)batir(tirage(-1));start()});click('home',()=>G.net?lobby():menu());click('leave',()=>{if(N.room)quitRoom();menu()});click('resume',()=>pause(false));click('quit',()=>pause(true));for(const[i,c]of[['act','e'],['tdash','d'],['trel','r'],['s0','0'],['s1','1'],['s2','s'],['s3','b']])click(i,()=>act(c));click('mini',()=>$('map').hidden=false);click('map',()=>{$('map').hidden=true;grabMouse()});
const muteL=()=>$('mute').textContent=save.mute?'Remettre le son':'Couper le son';muteL();click('mute',()=>{save.mute=!save.mute;if(master)master.gain.value=save.mute?0:.5;store.set(save);muteL()});
const group=(id,arr,key)=>{$(id).innerHTML=arr.map((s,i)=>`<button id="${id}-${i}" aria-pressed="${i===save[key]}">${s}</button>`).join('');[...$(id).children].forEach((b,i)=>b.addEventListener('click',()=>{save[key]=i;store.set(save);[...$(id).children].forEach((c,j)=>c.setAttribute('aria-pressed',i===j));if(key==='skin'){menu();if(N.room)lobby()}}))};
group('skins',SKINS.map(s=>s[0]),'skin');group('diff',DIFF.map(d=>d.n),'diff');

/* ---------- IA ---------- */
let routes=0;
function goTo(e,x,z){if(e.goal&&hypot(e.goal[0]-x,e.goal[1]-z)<1.5)return;e.goal=[x,z];e.path=null;e.need=true}
function steer(e){if(!e.goal)return[0,0];if(e.need){if(clear(navB,e.x,e.z,e.goal[0],e.goal[1],.5)){e.path=[e.goal];e.need=false}else if(routes<2){routes++;e.path=route(e.x,e.z,...e.goal);e.need=false;if(!e.path){e.goal=null;return[0,0]}}else return[e.mx||0,e.mz||0]}
 const p=e.path;if(!p||!p.length){e.goal=null;return[0,0]}while(p.length>1&&hypot(p[0][0]-e.x,p[0][1]-e.z)<1)p.shift();for(let i=min(7,p.length-1);i>0;i--)if(clear(navB,e.x,e.z,p[i][0],p[i][1],.4)){p.splice(0,i);break}
 const dx=p[0][0]-e.x,dz=p[0][1]-e.z,l=hypot(dx,dz)||.01;if(p.length===1&&l<.9){e.goal=null;return[0,0]}return[dx/l,dz/l]}
const hidden=(q,by)=>q.bush&&q.rev<=0&&hypot(q.x-by.x,q.z-by.z)>5;
function think(e){const z=G.zone;let best=null,bd=1e9;
 for(const q of G.ents)if(foe(e,q)&&q.alive&&q.st==='sol'&&!(q.calm>0)){const d=hypot(q.x-e.x,q.z-e.z);if(d>(q.bot?G.t<55?9:22:34)||hidden(q,e))continue;const back=abs(angDiff(e.a,atan2(q.x-e.x,q.z-e.z)))>1.5&&d>11&&q.rev<=0;if(back)continue;const s=d*(q===e.tgt?.65:1);if(s<bd&&los(e,q)){bd=s;best=q}}
 if(best){if(best!==e.tgt||e.mem<=0)e.react=G.diff.react*rr(.7,1.5);e.tgt=best;e.mem=3;e.lx=best.x;e.lz=best.z;e.see=true}else{e.see=false;if(e.tgt&&(!e.tgt.alive||e.mem<=0))e.tgt=null}
 const armed=wep(e);if(e.slots[0]&&e.slots[1]&&e.rel<=0){const d=bd<1e9?hypot(e.lx-e.x,e.lz-e.z):15,sc=w=>w.ammo<=0&&best?-1:val(w)-abs(W[w.k].ideal-d)*.12;const i=sc(e.slots[0])>=sc(e.slots[1])?0:1;if(i!==e.cur&&sc(e.slots[i])>sc(e.slots[e.cur])+.5)swap(e,i)}
 const n=z.n||{x:z.x,z:z.z,r:z.r},out=hypot(e.x-z.x,e.z-z.z)>z.r-2,far=hypot(e.x-n.x,e.z-n.z)-n.r*.8;
 if(out||(far>0&&(z.s==='shrink'||z.t<far/6+4))){if(!e.goal||e.mood!=='zone'){const a=rnd()*6.28,r=rnd()*n.r*.65;goTo(e,...freeSpot(n.x+cos(a)*r,n.z+sin(a)*r));e.mood='zone'}return}
 if(e.tgt&&armed){e.mood='combat';if(e.see){e.goal=null;if(rnd()<.18)e.sx*=-1}else if(e.hp<45&&e.soin){heal(e,'soin')}else goTo(e,...freeSpot(e.lx,e.lz));return}
 if(e.tgt&&!armed&&e.see&&bd<5){e.mood='combat';e.goal=null;return}
 if(!e.see&&!e.cast){if(e.hp<60&&e.soin){heal(e,'soin');e.goal=null;return}if(e.sh<=50&&e.bouclier){heal(e,'bouclier');e.goal=null;return}if(armed&&armed.ammo<W[armed.k].mag*.5)reload(e)}
 if(e.cast)return;
 let L=null,ld=armed?32:70;const low=min(val(e.slots[0]),val(e.slots[1]));
 for(const l of G.loot){const k=l.it.k,ok=W[k]?val(l.it)>low+.3:e[k]<2;if(!ok||l.ban===e)continue;const d=hypot(l.x-e.x,l.z-e.z)*(W[k]&&!armed?.5:1);if(d<ld&&hypot(l.x-n.x,l.z-n.z)<max(n.r,20)){ld=d;L=l}}
 for(const c of G.chests)if(!c.open){const d=hypot(c.x-e.x,c.z-e.z)*(c.drop?.5:.7);if(d<ld&&hypot(c.x-n.x,c.z-n.z)<max(n.r,20)){ld=d;L=c}}
 if(L){e.mood='loot';if(hypot(L.x-e.x,L.z-e.z)<2.2){if(L.it)take(L,e);else openChest(L,e);e.goal=null}else goTo(e,...freeSpot(L.x,L.z));return}
 if(!e.goal&&e.wander<=0){e.mood='balade';e.wander=rr(1,4.5);const b=bushes.filter(b=>hypot(b.x-n.x,b.z-n.z)<n.r*.8);if(b.length&&rnd()<.35){const q=pickOf(b);goTo(e,q.x,q.z)}else{const a=rnd()*6.28,r=rnd()*n.r*.7;goTo(e,...freeSpot(n.x+cos(a)*r,n.z+sin(a)*r))}}}
function botAct(e,dt){e.mem-=dt;e.react-=dt;e.wander-=dt;if((e.think-=dt)<0){e.think=rr(.14,.28);think(e)}
 let[mx,mz]=steer(e),aim=null;
 if(e.tgt&&e.tgt.alive&&e.mem>0){const q=e.tgt,d=hypot(q.x-e.x,q.z-e.z)||.01,w=wdef(e);if(e.see){aim=atan2(q.x+q.vx*d/(w.sp||99)*.7-e.x,q.z+q.vz*d/(w.sp||99)*.7-e.z);
   if(e.mood==='combat'&&!e.goal){const k=d>w.ideal*1.25?1:d<w.ideal*.6&&!w.melee?-.9:0,ux=(q.x-e.x)/d,uz=(q.z-e.z)/d,s=w.melee?0:e.sx*.8;mx=ux*k-uz*s;mz=uz*k+ux*s;if(navB(clamp(e.x+mx*1.6,-H+1,H-1),clamp(e.z+mz*1.6,-H+1,H-1))){e.sx*=-1;mx=ux*k;mz=uz*k}}
   e.err=(e.err||0)*(1-dt*1.5)+(rnd()-.5)*G.diff.err*8*dt+(e.errB||0)*dt;if(rnd()<dt*2)e.errB=(rnd()-.5)*G.diff.err*3;aim+=e.err;
   if(e.react<0&&d<(w.range||30)*.95&&abs(angDiff(e.a,aim))<.25)shoot(e);if(q.rev>1.3&&rnd()<dt*.7)dash(e,-(q.z-e.z)*e.sx,(q.x-e.x)*e.sx)}}
 const l=hypot(mx,mz);if(aim==null&&l>.1)aim=atan2(mx,mz);if(aim!=null)e.a+=clamp(angDiff(e.a,aim),-9*dt,9*dt);
 if(l>1){mx/=l;mz/=l}e.mx=mx;e.mz=mz;if(l>.3&&hypot(e.x-(e.px||0),e.z-(e.pz||0))<.02)e.stuck+=dt;else e.stuck=max(0,e.stuck-dt);e.px=e.x;e.pz=e.z;if(e.stuck>.8){e.stuck=0;if(e.goal){e.need=true;e.x+=rr(-.4,.4);e.z+=rr(-.4,.4)}}return[mx,mz]}

/* ---------- Simulation ---------- */
const ray=new T.Raycaster(),gp=new T.Plane(new T.Vector3(0,1,0),-1),v2=new T.Vector2(),v3=new T.Vector3();
function playerAct(e,dt){let[mx,mz]=moveV();const l=hypot(mx,mz);if(l>1){mx/=l;mz/=l}
 if(fpv()){e.a=G.yaw;e.p=G.pitch;e.ads=inp.ads;if(inp.free&&!touch){const m=inp.mx/innerWidth;if(m<.08||m>.92)G.yaw+=(m<.5?1:-1)*dt*2}
  if(touch){let b=null,bd=.09;for(const q of G.ents)if(foe(e,q)&&q.alive&&q.st==='sol'&&!hidden(q,e)&&hypot(q.x-e.x,q.z-e.z)<40){const k=abs(angDiff(e.a,atan2(q.x-e.x,q.z-e.z)));if(k<bd&&los(e,q)){bd=k;b=q}}if(b){const d=hypot(b.x-e.x,b.z-e.z);e.a=atan2(b.x-e.x,b.z-e.z);e.p=clamp(e.p,-.7/d,.5/d)}}
  if(inp.fire||inp.tap){const d=wdef(e);if(d.auto||inp.tap||d.cd>.4){shoot(e);if(e.cd>0)inp.tap=false}}}
 else if(inp.R&&hypot(inp.R.x,inp.R.y)>.25){let a=atan2(inp.R.x,inp.R.y),b=null,bd=.32;for(const q of G.ents)if(foe(e,q)&&q.alive&&q.st==='sol'&&!hidden(q,e)){const d=hypot(q.x-e.x,q.z-e.z);if(d>40)continue;const k=abs(angDiff(a,atan2(q.x-e.x,q.z-e.z)));if(k<bd&&los(e,q)){bd=k;b=q}}if(b){const d=hypot(b.x-e.x,b.z-e.z)/(wdef(e).sp||99);a=atan2(b.x+b.vx*d*.8-e.x,b.z+b.vz*d*.8-e.z)}e.a=a;if(hypot(inp.R.x,inp.R.y)>.55)shoot(e)}
 else if(inp.mouse&&!inp.L){v2.set(inp.mx/innerWidth*2-1,1-inp.my/innerHeight*2);ray.setFromCamera(v2,cam);if(ray.ray.intersectPlane(gp,v3))e.a=atan2(v3.x-e.x,v3.z-e.z);if(inp.fire||inp.tap){const d=wdef(e);if(d.auto||inp.tap||d.cd>.4){shoot(e);if(e.cd>0)inp.tap=false}}}
 else if(l>.1)e.a+=clamp(angDiff(e.a,atan2(mx,mz)),-12*dt,12*dt);
 if(!inp.fire&&e.cd<=0)inp.tap=false;
 grab(e);return[mx,mz]}
function grab(e){for(const q of G.loot)if(hypot(q.x-e.x,q.z-e.z)<1.3&&(!W[q.it.k]||e.slots.includes(null))){if(take(q,e))break}}
function glide(e,mx,mz,dt){const l=hypot(mx,mz);if(l>1){mx/=l;mz/=l}if(e===G.me&&fpv())e.a=G.yaw;else if(l>.1)e.a+=clamp(angDiff(e.a,atan2(mx,mz)),-6*dt,6*dt);e.vx=lerp(e.vx,mx*15,dt*4);e.vz=lerp(e.vz,mz*15,dt*4);e.x=clamp(e.x+e.vx*dt,-H+4,H-4);e.z=clamp(e.z+e.vz*dt,-H+4,H-4);const a=atan2(e.z,e.x),m=coast(a)-2;if(hypot(e.x,e.z)>m){e.x=cos(a)*m;e.z=sin(a)*m}}
function walk(e,mx,mz,dt){const sp=(e.bot?7.2:8)*(e.cast?.45:1);if(e.dash>0){e.dash-=dt;e.vx=e.dx*24;e.vz=e.dz*24}else{const k=min(1,dt*12);e.vx=lerp(e.vx,mx*sp,k);e.vz=lerp(e.vz,mz*sp,k)}
  e.x+=e.vx*dt;e.z+=e.vz*dt;for(const q of G.ents)if(q!==e&&q.alive&&q.st==='sol'){const dx=e.x-q.x,dz=e.z-q.z,d=hypot(dx,dz);if(d<1.1){const a=d<.01?e.i:atan2(dz,dx),k=(1.1-d)*.5;e.x+=cos(a)*k;e.z+=sin(a)*k}}push(e);}
function update(dt){G.t+=dt;routes=0;const P=G.pl,z=G.zone;
 if(plane.visible){P.t+=dt;const d=P.t*30-125;P.x=sin(P.a)*d;P.z=cos(P.a)*d;plane.position.set(P.x,48,P.z);props.forEach(p=>p.rotation.z+=dt*30);
  for(const e of G.ents)if(e.st==='avion'){e.x=P.x;e.z=P.z;e.y=46;if(e.bot?P.t>e.jumpT:d>72)jump(e)}if(d>190)plane.visible=false}
 // zone
 z.t-=dt;if(z.s==='wait'&&z.t<=0&&z.n){z.s='shrink';z.t=PHASES[z.ph][1];z.o={x:z.x,z:z.z,r:z.r};msg('La tempête avance !');snd('warn');if(G.host)ev('m',0)}
 else if(z.s==='shrink'){const k=clamp(1-z.t/PHASES[z.ph][1],0,1);z.x=lerp(z.o.x,z.n.x,k);z.z=lerp(z.o.z,z.n.z,k);z.r=lerp(z.o.r,z.n.r,k);if(z.t<=0){z.dps=PHASES[z.ph][3];z.ph++;nextZone();z.s=z.n?'wait':'fin';z.t=z.n?PHASES[z.ph][0]:0;if(z.ph===1||z.ph===2||z.ph===3){const[x,y]=freeSpot(z.n.x+rr(-1,1)*z.n.r*.5,z.n.z+rr(-1,1)*z.n.r*.5);addChest(x,y,true);msg('Largage en vue, ouvre la carte !',3);snd('warn');if(G.host)ev('m',1)}if(G.team&&!G.done&&z.ph<4)comeBack()}}
 for(const c of G.chests)if(c.y>0){c.y=max(0,c.y-dt*7);c.m.position.y=c.y;if(c.y===0){c.m.remove(c.ch);burst(c.x,.3,c.z,16,['#f0d79c','#fff'],7,.3)}}
 for(const e of G.ents){if(!e.alive||e.st==='avion')continue;
  if(e.st==='chute'){let mx,mz;if(e.net)[mx,mz]=netAct(e,dt);else if(e.bot){mx=e.goalDrop[0]-e.x;mz=e.goalDrop[1]-e.z;const l=max(1,hypot(mx,mz));mx/=l;mz/=l}else[mx,mz]=moveV();glide(e,mx,mz,dt);e.y-=dt*8.5;if(e.y<=0){e.y=0;e.st='sol';e.ch.visible=false;push(e);[e.x,e.z]=navB(e.x,e.z)?freeSpot(e.x,e.z):[e.x,e.z];burst(e.x,.2,e.z,10,['#f0d79c','#fff'],5);if(!e.bot)e.calm=7;if(e===G.me){$('bot').style.visibility='';msg('Trouve une arme',2)}}continue}
  e.cd-=dt;if(e.calm>0)e.calm-=dt;e.cd-=dt;e.dcd-=dt;e.rev-=dt;e.flash-=dt;e.kick=max(0,e.kick-dt*8);if(e.hurtT)e.hurtT=max(0,e.hurtT-dt);
  if(e.rel>0&&(e.rel-=dt)<=0){const w=wep(e);if(w)w.ammo=W[w.k].mag;if(e===G.me)snd('reload')}
  e.bush=bushes.some(b=>abs(b.x-e.x)<b.s*1.15&&abs(b.z-e.z)<b.s*1.15);
  let[mx,mz]=e.net?netAct(e,dt):e.bot?botAct(e,dt):playerAct(e,dt);if(!e.alive)continue;
  if(e.cast){e.cast.t+=dt;if(e.cast.t>=e.cast.d){const k=e.cast.k;e[k]--;if(k==='soin')e.hp=min(100,e.hp+60);else e.sh=min(100,e.sh+50);e.cast=null;burst(e.x,1.4,e.z,12,k==='soin'?['#3ecf5b','#fff']:['#28a8ff','#fff'],4);if(e===G.me)snd('heal')}}
  walk(e,mx,mz,dt);
  if(hypot(e.x-z.x,e.z-z.z)>z.r)hurt(e,(z.s==='shrink'?PHASES[z.ph][3]:z.dps||1)*dt,null,'zone')}
 stepBullets(dt)}
function stepBullets(dt){for(let i=G.bullets.length-1;i>=0;i--){const b=G.bullets[i];let mv=min(b.s*dt,b.l),dead=false;b.l-=mv;while(mv>0&&!dead){const s=min(.45,mv);mv-=s;b.x+=b.dx*s;b.z+=b.dz*s;b.y+=b.dy*s;b.tr+=s;if(b.y<.02){dead=true;if(b.boom)boom(b.x,b.z,b);else burst(b.x,.1,b.z,4,['#8a7a58','#c9b68a'],3,.1,.3);break}
   if(abs(b.x)>H-1||abs(b.z)>H-1){dead=true;break}if(b.y<5&&isSolid(b.x,b.z)){dead=true;if(b.boom)boom(b.x-b.dx*.6,b.z-b.dz*.6,b);else burst(b.x-b.dx*.3,b.y,b.z-b.dz*.3,6,['#ffd9a0','#b9a68a','#fff'],3,.07,.3);break}
   for(const q of G.ents)if(b.y<2.45&&foe(b.e,q)&&q.alive&&q.st==='sol'&&(q.x-b.x)**2+(q.z-b.z)**2<.62){dead=true;if(b.boom)boom(b.x,b.z,b);else hurt(q,b.dmg*(b.k==='pompe'?clamp(b.l/10+.35,.35,1):1),b.e,W[b.k].n);break}}
  if(!dead&&b.l<=0){dead=true;if(b.boom)boom(b.x,b.z,b)}if(dead)G.bullets.splice(i,1)}}

/* ---------- Rendu ---------- */
const fx=$('fx').getContext('2d'),mini=$('mini').getContext('2d'),bigC=$('map').firstElementChild,big=bigC.getContext('2d');let vw,vh,dpr,q=1,cx=0,cy=0,cz=0,zoom=1;
function dessinePlan(){const m=mc.getContext('2d');m.fillStyle=Q.plan[0];m.fillRect(0,0,1024,1024);const p=v=>(v+H)/S*1024,path=k=>{m.beginPath();for(let i=0;i<180;i++){const a=i/180*2*PI,r=coast(a)+k;m.lineTo(p(cos(a)*r),p(sin(a)*r))}m.closePath()};path(6);m.fillStyle=Q.plan[1];m.fill();m.save();path(0);m.clip();m.drawImage(gc,0,0,1024,1024);m.restore();
 for(const t of[...trees,...palms]){m.fillStyle=t.g==='mort'?'#2b2426':t.k?'#2f7d4f':'#4fae4e';m.beginPath();m.arc(p(t.x),p(t.z),6,0,7);m.fill()}for(const c of conts){m.fillStyle=c.c;m.fillRect(p(c.x-c.sx/2),p(c.z-c.sz/2),c.sx/S*1024,c.sz/S*1024)}for(const h of houses){m.fillStyle=h.c;m.fillRect(p(h.x-h.w/2),p(h.z-h.d/2),h.w/S*1024,h.d/S*1024)}m.fillStyle=Q.roche==='#ffffff'?'#9a988e':Q.roche;for(const r of rocks)if(r.sx){m.beginPath();m.arc(p(r.x),p(r.z),r.sx/S*1024,0,7);m.fill()}if(Q.centre==='clocher'){m.fillStyle='#7a3a2c';m.fillRect(p(-2.7),p(-2.7),24,24)}if(Q.centre!=='phare')return;m.fillStyle='#fff';m.beginPath();m.arc(p(0),p(-4),14,0,7);m.fill();m.fillStyle='#ff5a4e';m.beginPath();m.arc(p(0),p(-4),8,0,7);m.fill()}
function drawMap(c,n,x,z,rad,lab){const k=n/(2*rad),X=a=>(a-x)*k+n/2,Z=a=>(a-z)*k+n/2;c.fillStyle=Q.plan[0];c.fillRect(0,0,n,n);c.drawImage(mc,X(-H),Z(-H),S*k,S*k);const zo=G.zone;c.fillStyle='rgba(255,47,106,.42)';c.beginPath();c.rect(0,0,n,n);c.moveTo(X(zo.x)+max(0,zo.r*k),Z(zo.z));c.arc(X(zo.x),Z(zo.z),max(0,zo.r*k),0,7,true);c.fill();if(zo.n){c.strokeStyle='#fff';c.lineWidth=n/90;c.beginPath();c.arc(X(zo.n.x),Z(zo.n.z),max(2,zo.n.r*k),0,7);c.stroke()}
 for(const d of G.chests)if(d.drop&&!d.open){const s=n/16,a=clamp(X(d.x),s/2,n-s/2),b=clamp(Z(d.z),s/2,n-s/2);c.fillStyle='#ff4d5e';c.fillRect(a-s/2,b-s/2,s,s);c.fillStyle='#fff';c.fillRect(a-s/2,b-s/8,s,s/4);c.fillRect(a-s/8,b-s/2,s/4,s)}
 if(plane.visible){c.save();c.translate(X(G.pl.x),Z(G.pl.z));c.rotate(-G.pl.a);c.fillStyle='#fff';c.fillRect(-n/22,-3,n/11,8);c.fillRect(-4,-n/30,8,n/15);c.restore()}
 if(lab){c.font='400 27px "Lilita One",sans-serif';c.textAlign='center';c.lineWidth=7;c.strokeStyle='#0b3440';c.fillStyle='#fff';c.lineJoin='round';for(const[t,a,b]of POI){c.strokeText(t,X(a),Z(b)-24);c.fillText(t,X(a),Z(b)-24)}}
 for(const f of G.ents)if(f.team&&f.alive&&f!==G.view){c.fillStyle='#3ecf5b';c.strokeStyle='#fff';c.lineWidth=n/90;c.beginPath();c.arc(clamp(X(f.x),n/28,n-n/28),clamp(Z(f.z),n/28,n-n/28),n/30,0,7);c.fill();c.stroke()}
 const e=G.view;c.save();c.translate(X(e.x),Z(e.z));c.rotate(PI-e.a);c.fillStyle='#ffe27a';c.strokeStyle='#0b3440';c.lineWidth=n/80;const s=n/22;c.beginPath();c.moveTo(0,-s);c.lineTo(s*.75,s*.8);c.lineTo(0,s*.4);c.lineTo(-s*.75,s*.8);c.closePath();c.stroke();c.fill();c.restore()}
function size(){vw=innerWidth;vh=innerHeight;dpr=min(devicePixelRatio||1,touch?1.5:1.75);R.setPixelRatio(dpr*q);R.setSize(vw,vh,false);cam.aspect=vw/vh;cam.updateProjectionMatrix();const d=min(devicePixelRatio||1,2);X.resize();$('fx').width=vw*d;$('fx').height=vh*d;fx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',size);
const proj=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*vw,(1-v3.y)/2*vh,v3.z<1]};
let uiKey='',clock=0,actKey='';
const setBar=(id,v,t)=>{const b=$(id);b.firstChild.style.width=v+'%';if(b.children[1])b.children[1].textContent=t};
function ui(){const m=G.me,z=G.zone,key=[Math.ceil(m.hp),Math.ceil(m.sh),m.cur,m.soin,m.bouclier,m.rel>0,...m.slots.map(w=>w?w.k+w.r+w.ammo:'')].join();
 if(key!==uiKey){uiKey=key;setBar('hp',max(0,m.hp),Math.ceil(max(0,m.hp))+' PV');setBar('sh',m.sh,m.sh>0?Math.ceil(m.sh)+' bouclier':'');$('hp').classList.toggle('low',m.hp<35);
  m.slots.forEach((w,i)=>{const b=$('s'+i);b.className=i===m.cur?'on':'';b.style.setProperty('--c',w?RAR[w.r][1]:'#7d97a0');b.innerHTML=w?`<b>${i===m.cur&&m.rel>0?'…':w.ammo} / ${W[w.k].mag}</b>${W[w.k].n}`:`<b>Vide</b>${i===m.cur?'Poings':'Arme '+(i+1)}`});
  $('s2').innerHTML=`<b>${m.soin}</b>Soin`;$('s3').innerHTML=`<b>${m.bouclier}</b>Bouclier`;$('s2').style.setProperty('--c','#ff4d5e');$('s3').style.setProperty('--c','#28a8ff')}
 const c=$('cast'),p=m.cast?m.cast.t/m.cast.d:m.rel>0?1-m.rel/wdef(m).rel:-1;c.style.visibility=p<0||m.st!=='sol'?'hidden':'inherit';if(p>=0)c.firstChild.style.width=p*100+'%';
 const out=hypot(m.x-z.x,m.z-z.z)>z.r&&m.st==='sol'&&m.alive,s=max(0,Math.ceil(z.t)),txt=out?'Hors zone, cours !':z.s==='wait'?`Tempête dans ${floor(s/60)}:${String(s%60).padStart(2,'0')}`:z.s==='shrink'?`La zone se ferme : ${s} s`:'Zone finale';if($('zone').textContent!==txt)$('zone').textContent=txt;$('zone').className=out||z.s==='shrink'?'hot':'';$('storm').style.opacity=out?1:0;
 let a='';if(m.alive&&!G.over){if(m.st==='avion'){if(G.pl.t>1)a=touch?'Sauter':'Espace : sauter'}else if(m.st==='sol'){const n=nearest(m);const k=touch?'':'E : ';if(n&&n.c)a=k+(n.c.drop?'Ouvrir le largage':'Ouvrir le coffre');else if(n)a=k+(W[n.l.it.k]?`${W[n.l.it.k].n} ${RAR[n.l.it.r][0].toLowerCase()}`:n.l.it.k==='soin'?'Trousse de soin':'Potion de bouclier')}}
 if(a!==actKey){actKey=a;$('act').hidden=!a;$('act').textContent=a}}
const vm=new T.Group(),vg=mesh(gunGeo('pistolet',0),mArme,false),va=[-1,1].map(()=>{const a=new T.Group();a.add(mesh(merge([[cyl(.042,.06,.5,12),'#3d4a3a',[0,0,-.25],[PI/2,0,0]],[cyl(.048,.048,.05,12),'#20282a',[0,0,-.02],[PI/2,0,0]]]),mPeau,false));const h=mesh(handGs[0],mPeau,false);h.scale.set(.3,.26,.4);h.position.z=.05;a.add(h);a.h=h;return a}),flash=new T.PointLight('#ffc070',0,14,2),fsp=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:'#ffb050',transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'#fff');q.addColorStop(.3,'#ffcf80');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,64,64);g.fillStyle='#fff';for(let i=0;i<5;i++){g.save();g.translate(32,32);g.rotate(i*1.257);g.beginPath();g.moveTo(-3,0);g.lineTo(0,-31);g.lineTo(3,0);g.fill();g.restore()}return new T.CanvasTexture(c)})()}));fsp.material.color.multiplyScalar(5);
vm.add(vg,...va,fsp);vm.visible=false;cam.add(vm);scene.add(cam,flash);X.hideInMirror.push(vm);
const MZ={pistolet:.6,mitraillette:.84,pompe:1.04,assaut:1.16,sniper:1.52,bazooka:1.1},SY={pistolet:.2,mitraillette:.235,pompe:.19,assaut:.215,sniper:.215,bazooka:.3};let fcx=0,fcy=0,fcz=0,swx=0,swy=0,ly=0,lp=0,ads=0,reA=0,bob=0;
function fpCam(V,dt){const me=V===G.me&&V.alive,fp=me&&V.st==='sol',w=wdef(V),wk=wep(V)&&wep(V).k;G.rec=lerp(G.rec||0,0,min(1,dt*9));const y=me?G.yaw:V.a,p=me?G.pitch+G.rec:-.2;
 ads=lerp(ads,fp&&inp.ads&&wk?1:0,min(1,dt*14));const fov=lerp(vw/vh<.8?82:72,wk==='sniper'?17:48,ads);if(abs(cam.fov-fov)>.05){cam.fov=fov;cam.updateProjectionMatrix()}
 cam.rotation.order='YXZ';G.shake=max(0,(G.shake||0)-dt*3);const sh=G.shake*.012;
 if(fp){const v=hypot(V.vx,V.vz);if(v>1)bob+=dt*v*1.25;const b=v>1&&!still?1-ads*.8:0;cam.position.set(V.x-cos(y)*cos(bob)*.025*b,1.66+abs(sin(bob))*.05*b-(V.dash>0?.35:0),V.z+sin(y)*cos(bob)*.025*b);fcx=V.x;fcy=2;fcz=V.z}
 else{const back=V.st==='avion'?25:6,up=V.st==='avion'?6:2.2,k=min(1,dt*(me?14:5));const tx=V.x,ty=V.y+up,tz=V.z;if(hypot(tx-fcx,tz-fcz)>40){fcx=tx;fcy=ty;fcz=tz}fcx=lerp(fcx,tx,k);fcy=lerp(fcy,ty,k);fcz=lerp(fcz,tz,k);let bk=back;if(V.st==='sol')for(let i=1;i<=back;i+=.5)if(isSolid(clamp(fcx-sin(y)*i,-H+1,H-1),clamp(fcz-cos(y)*i,-H+1,H-1))){bk=max(.6,i-.6);break}
  cam.position.set(fcx-sin(y)*bk*cos(p),max(.6,fcy-sin(p)*bk),fcz-cos(y)*bk*cos(p))}
 cam.rotation.set(p+rr(-sh,sh),y+PI+rr(-sh,sh),0);cx=V.x;cz=V.z;cy=V.y;G.cy=cy;G.snap=G.me;
 // arme tenue
 const scope=wk==='sniper'&&ads>.85;$('scope').style.opacity=scope?1:0;vm.visible=fp&&!scope;vm.position.set(0,0,0);if(vm.visible){swx=lerp(swx,clamp(angDiff(ly,y)*2.2,-.06,.06),min(1,dt*10));swy=lerp(swy,clamp((p-lp)*2,-.05,.05),min(1,dt*10));const k=wk||'poing',sc=k==='bazooka'?.34:.4,sy=(SY[k]||0)*sc,rl=V.rel>0?sin(clamp(V.rel/w.rel,0,1)*PI):0;reA=lerp(reA,rl,min(1,dt*12));const b=hypot(V.vx,V.vz)>1&&!still?1-ads*.9:0,hd=V.cast?1:0;
  const gx=lerp(.16,0,ads)+cos(bob)*.012*b+swx,gy=lerp(-.165,-sy-.004,ads)-abs(sin(bob))*.012*b+swy-reA*.12-hd*.4,gz=-lerp(.42,.36,ads)+V.kick*.05;
  vg.visible=!!wk;if(wk)vg.geometry=gunGeo(wk,wep(V).r);vg.scale.setScalar(sc);vg.position.set(gx,gy,gz);vg.rotation.set(V.kick*.06*(1-ads*.7)+reA*.5,PI,reA*.5);
  const[l,q]=va;l.h.geometry=q.h.geometry=handGs[V.skin];if(wk){const f={pistolet:.02,mitraillette:.28,pompe:.46,assaut:.5,sniper:.38,bazooka:.55}[wk];q.position.set(gx+.005,gy-.075,gz+.02);q.rotation.set(.45,PI-.25,0);l.position.set(gx-.012,gy-.05-reA*.1,gz-f*sc+reA*.12);l.rotation.set(.38,PI+.55,0)}else{const j=V.kick;q.position.set(.2+swx-j*.08,-.2+swy+abs(sin(bob))*.01*b+j*.08,-.42-j*.3);q.rotation.set(.35,PI-.2,0);l.position.set(-.2+swx,-.2+swy-abs(sin(bob))*.01*b,-.4);l.rotation.set(.35,PI+.2,0)}
  G.flashT=(G.flashT||0)-dt;const on=G.flashT>0&&wk;fsp.visible=!!on;if(on){fsp.position.set(gx,gy+.05*sc*1.5,gz-(MZ[wk]+.05)*sc);fsp.rotation.z=rnd()*6;fsp.scale.setScalar(.2+rnd()*.12)}flash.intensity=on?7:0;flash.position.set(V.x+sin(y)*1.2,1.6,V.z+cos(y)*1.2)}else flash.intensity=0;ly=y;lp=p}
function draw(dt,now){if(G.mode==='menu'){vm.visible=false;flash.intensity=0;$('scope').style.opacity=0;if(cam.fov!==42){cam.fov=42;cam.updateProjectionMatrix()}}const V=G.view;clock+=dt;
 // caméra
 if(G.mode==='menu'){const p=vw/vh<.85,w=still?0:sin(clock*.3)*.5;cam.position.set(V.x+w+(p?0:-1.4),p?3.3:2.7,V.z+(p?11.5:8.2));cam.lookAt(V.x+(p?0:-1.5*min(1.4,vw/vh/1.3)),p?1.3:1.75,V.z);V.a=.15+(still?0:sin(clock*.8)*.2);G.cy=0}
 else if(fpv())fpCam(V,dt);
 else{const air=V.st!=='sol';if(cam.fov!==42){cam.fov=42;cam.updateProjectionMatrix();vm.visible=false}let tx=V.x,tz=V.z,w=wdef(V);if(V===G.me&&V.st==='sol'&&V.alive){tx+=sin(V.a)*2.4;tz+=cos(V.a)*2.4;if(w===W.sniper){tx+=sin(V.a)*6;tz+=cos(V.a)*6}}zoom=lerp(zoom,(w===W.sniper&&!air?1.3:1)*(vw/vh<.8?1.18:1),min(1,dt*4));if(G.snap!==G.me){G.snap=G.me;cx=tx;cz=tz;cy=V.y}
  const k=min(1,dt*7);cx=lerp(cx,tx,k);cz=lerp(cz,tz,k);cy=lerp(cy,V.y,min(1,dt*6));G.shake=max(0,(G.shake||0)-dt*3);const s=G.shake*.35;cam.position.set(cx+rr(-s,s),cy+25*zoom+(air?8:0),cz+16.5*zoom+rr(-s,s));cam.lookAt(cx,cy+.5,cz-.5);G.cy=cy}
 const fr=G.mode==='jeu'&&fpv()?24:0,fxx=G.mode==='menu'?V.x:cx+sin(G.yaw||0)*fr,fzz=G.mode==='menu'?V.z-10:cz+cos(G.yaw||0)*fr;const sx=Math.round(fxx),sz=Math.round(fzz);sun.target.position.set(sx,0,sz);sun.position.copy(X.U.uSun.value).multiplyScalar(95).add(sun.target.position);
 beamG.rotation.y=clock*.5;boats.forEach((b,i)=>{b.position.y=-.3+sin(clock*1.3+i)*.1;b.rotation.z=sin(clock+i)*.05});
 for(const h of houses){const e=V;h.roof.visible=fpv()||!(G.mode==='jeu'&&e.y<8&&abs(e.x-h.x)<h.w/2+1&&e.z<h.z+h.d/2+.6&&e.z>h.z-h.d/2-4)}
 for(const e of G.ents){if(!e.alive)continue;const vis=e.st!=='avion'&&(G.mode==='menu'||nearView(e.x,e.z,e.st==='chute'?110:fpv()?85:48))&&!(e===G.me&&G.mode==='jeu'&&fpv()&&e.st==='sol');e.o.visible=vis;if(!vis)continue;e.o.position.set(e.x,e.y,e.z);e.o.rotation.y=e.a;const v=e.st==='sol'?hypot(e.vx,e.vz):0;e.walk+=v*dt*1.7;const s=v>.5?1:0;e.f1.position.z=sin(e.walk)*.38*s;e.f2.position.z=-e.f1.position.z;e.f1.position.y=max(0,cos(e.walk))*.22*s;e.f2.position.y=max(0,-cos(e.walk))*.22*s;e.body.position.y=s?abs(sin(e.walk))*.1:sin(clock*2.4+e.i)*.025;e.body.rotation.z=s*sin(e.walk)*.06;e.arm.position.z=.42-e.kick*.2*(wep(e)?1:-3);e.o.scale.setScalar(e.flash>0?1.13:1);e.o.rotation.x=0;e.body.rotation.x=e.dash>0?.6:0}
 for(const l of G.loot){l.o.visible=nearView(l.x,l.z,fpv()?60:42);if(l.o.visible){l.m.position.y=.85+sin(clock*2.5+l.t)*.12;l.m.rotation.y=clock*1.3+l.t}}
 for(const c of G.chests)c.m.visible=c.drop||nearView(c.x,c.z,fpv()?80:48);
 if(G.mode==='jeu'){const z=G.zone,r=max(.01,z.r);stormW.visible=stormF.visible=true;stormW.position.set(z.x,8,z.z);stormW.scale.set(r,1,r);st.offset.x=clock*.15;stormF.position.set(z.x,.07,z.z);stormF.scale.set(r,1,r);if(r<8)stormF.scale.set(max(r,.01),1,max(r,.01))}
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;if(p.t<=0){parts[i]=parts[parts.length-1];parts.pop();continue}p.vy-=18*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=max(.08,p.y+p.vy*dt)}
 parts.forEach((p,i)=>{D.position.set(p.x,p.y,p.z);D.rotation.set(p.t*6,p.t*5,0);D.scale.setScalar(p.s*min(1,p.t/p.l*2));D.updateMatrix();pm.setMatrixAt(i,D.matrix);pm.setColorAt(i,C.set(p.c).multiplyScalar(1.5))});pm.count=parts.length;pm.instanceMatrix.needsUpdate=pm.instanceColor.needsUpdate=true;
 const nb=min(NB,G.bullets.length);for(let i=0;i<nb;i++){const b=G.bullets[i];const of=b.me?max(0,1-b.tr/16):0;D.position.set(b.x-cos(b.a)*.2*of,b.y-.2*of,b.z+sin(b.a)*.2*of);D.rotation.set(0,0,0);D.rotation.order='YXZ';D.rotation.set(-Math.atan(b.dy),b.a,0);const bw=fpv()?.035:.13;b.boom?D.scale.set(.3,.3,.3):D.scale.set(bw,bw,b.k==='sniper'?4:b.k==='pompe'?.8:1.7);D.updateMatrix();bm.setMatrixAt(i,D.matrix);D.rotation.order='XYZ';bm.setColorAt(i,b.boom?C.set('#6b4423'):C.set(b.c).multiplyScalar(6))}bm.count=nb;bm.instanceMatrix.needsUpdate=bm.instanceColor.needsUpdate=true;
 X.render(cam,clock);
 // surcouche 2D
 fx.clearRect(0,0,vw,vh);if(G.mode!=='jeu')return;fx.textAlign='center';fx.lineJoin='round';
 for(const e of G.ents)if(e.alive&&e!==G.me&&e.o.visible&&e.st==='sol'&&(e.team||!hidden(e,V))){if(!e.team&&!los(V,e))continue;const[x,y,fz]=proj(e.x,2.75,e.z);if(!fz||x<0||x>vw||y<0||y>vh)continue;fx.fillStyle='#07303ccc';fx.fillRect(x-16,y-1,32,5);fx.fillStyle=e.team?'#3ecf5b':'#ff4d5e';fx.fillRect(x-15,y,30*e.hp/100,3);if(e.sh>0){fx.fillStyle='#28a8ff';fx.fillRect(x-15,y-1,30*e.sh/100,2)}fx.font='700 13px Rubik,sans-serif';fx.strokeStyle='#07303c';fx.lineWidth=3;fx.strokeText(e.name,x,y-7);fx.fillStyle=e.team?'#9dffb0':'#fff';fx.fillText(e.name,x,y-7)}
 for(let i=G.nums.length-1;i>=0;i--){const n=G.nums[i];n.t-=dt;if(n.t<=0){G.nums.splice(i,1);continue}if(n.q.alive){n.x=n.q.x;n.z=n.q.z}const[x,y,fz]=proj(n.x,2.4,n.z);if(!fz)continue;fx.globalAlpha=min(1,n.t*3);fx.font=`400 ${n.v>45?34:25}px "Lilita One",sans-serif`;fx.lineWidth=5;fx.strokeStyle='#0b3440';const Y=y-22-(.9-n.t)*34;fx.strokeText(Math.round(n.v),x+30,Y);fx.fillStyle=n.s?'#8ed4ff':'#ffe27a';fx.fillText(Math.round(n.v),x+30,Y);fx.globalAlpha=1}
 const m=G.me;if(m.alive&&m.st==='sol'){const F=fpv(),[x,y]=F?[vw/2,vh/2]:proj(m.x,1,m.z);if(m.hurtT>0&&m.hurtA!=null){fx.save();fx.translate(x,y);fx.rotate(F?m.a-m.hurtA:PI-m.hurtA);fx.globalAlpha=m.hurtT;fx.strokeStyle='#ff4d5e';fx.lineWidth=9;fx.beginPath();fx.arc(0,0,92,-PI/2-.4,-PI/2+.4);fx.stroke();fx.restore()}
  if(m.dcd>0){fx.strokeStyle='#ffffffaa';fx.lineWidth=4;fx.beginPath();fx.arc(x,y+(F?54:30),11,-PI/2,-PI/2+2*PI*(1-m.dcd/2.4));fx.stroke()}
  const z=G.zone,t=z.n||z,d=hypot(m.x-t.x,m.z-t.z);if(d>t.r+1){const a=F?-PI/2+m.a-atan2(t.x-m.x,t.z-m.z):atan2(t.z-m.z,t.x-m.x);fx.save();fx.translate(x+cos(a)*72,y+sin(a)*72);fx.rotate(a);fx.fillStyle='#fff';fx.strokeStyle='#0b3440';fx.lineWidth=4;fx.beginPath();fx.moveTo(13,0);fx.lineTo(-7,-10);fx.lineTo(-2,0);fx.lineTo(-7,10);fx.closePath();fx.stroke();fx.fill();fx.restore()}
  if(F){if(ads<.6||wdef(m).melee){const w=wdef(m),g=5+(w.spr||.02)*150*(hypot(m.vx,m.vz)>3?1.35:1)*(1-ads*.6);for(const[c,lw]of[['#000a',4],['#fff',2]]){fx.strokeStyle=c;fx.lineWidth=lw;fx.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){fx.moveTo(x+a*g,y+b*g);fx.lineTo(x+a*(g+8),y+b*(g+8))}fx.stroke()}}else if(wep(m).k!=='sniper'){fx.fillStyle='#ff2a1a';fx.beginPath();fx.arc(x,y,2.6,0,7);fx.fill()}if(G.nums.some(n=>n.t>.78)){fx.strokeStyle='#fff';fx.lineWidth=3;fx.beginPath();for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){fx.moveTo(x+a*9,y+b*9);fx.lineTo(x+a*17,y+b*17)}fx.stroke()}}
  else if(inp.mouse&&!inp.L&&!inp.R){fx.strokeStyle='#0b3440';fx.lineWidth=6;const c=()=>{fx.beginPath();fx.arc(inp.mx,inp.my,11,0,7);fx.moveTo(inp.mx+1,inp.my);fx.arc(inp.mx,inp.my,1,0,7);fx.stroke()};c();fx.strokeStyle='#fff';fx.lineWidth=3;c()}}
 for(const s of fpv()?[inp.L]:[inp.L,inp.R])if(s){fx.fillStyle='#ffffff44';fx.beginPath();fx.arc(s.x0,s.y0,56,0,7);fx.fill();fx.fillStyle=s===inp.R?'#ff4d5e':'#ffffffdd';fx.beginPath();fx.arc(s.x0+s.x*52,s.y0+s.y*52,25,0,7);fx.fill()}
 ui();const h=$('hurt');h.style.opacity=max(0,h.style.opacity-dt*2);if(msgT>0&&(msgT-=dt)<=0)$('msg').style.opacity=0;
 if((G.mt=(G.mt||0)+1)%3===0){drawMap(mini,300,V.x,V.z,V.st==='sol'?52:100);if(!$('map').hidden)drawMap(big,1000,0,0,H,true)}
 gl.style.cursor=inp.mouse&&m.alive&&m.st==='sol'?'none':'default'}
/* ---------- Parties entre copains : l'hôte simule, les invités prédisent leur mascotte ---------- */
const N={room:null,api:null,host:false,team:true,ev:[],en:0,cmds:[],cn:0,fT:0,curT:0,st:0,seq:0,hist:[],gid:0};
const HOW=['Poings','Pistolet','Mitraillette','Fusil à pompe',"Fusil d'assaut",'Sniper','Lance-coco','zone'],WK=Object.keys(W).slice(1),IK=[...WK,'soin','bouclier'],STS=['avion','chute','sol'],MSG=['La tempête avance !','Largage en vue, ouvre la carte !'],MAXP=8;
const AB=[...Array(94)].map((_,i)=>String.fromCharCode(33+i)).filter(c=>!'"\\<&'.includes(c)),AI=Object.fromEntries(AB.map((c,i)=>[c,i])),e2=v=>{v=clamp(Math.round(v)||0,0,8099);return AB[floor(v/90)]+AB[v%90]},e1=v=>AB[clamp(Math.round(v)||0,0,89)],d1=(s,i)=>AI[s[i]]||0,d2=(s,i)=>d1(s,i)*90+d1(s,i+1);
const num=(v,a,b)=>typeof v==='number'&&isFinite(v)?clamp(v,a,b):0,nick=v=>(typeof v==='string'?v:'').replace(/[^\p{L}\p{N} '\-_.!]/gu,'').trim().slice(0,12)||'Copain';
function ev(...a){N.ev.push({t:G.t,a:[++N.en,...a]})}
const humanNear=e=>G.ents.some(q=>q.net&&abs(q.x-e.x)<55&&abs(q.z-e.z)<55);
function netAct(e){const h=e.in;if(G.t-(e.inT||0)>1.5)h.x=h.z=h.f=0;if(e.st==='sol'){e.a=h.a;e.p=h.p;e.ads=h.ad;if(h.f)shoot(e);grab(e)}return[h.x,h.z]}
// fin de partie, vue par l'hôte
function result(e,place,by){if(e.res)return;e.res=[place,by?by.i:-1];if(e===G.me)finish(place,by)}
function judge(q,by){const L=G.ents.filter(e=>e.alive),hum=L.filter(e=>!e.bot),one=L.length===1||(L.length&&L[0].team&&L.every(e=>e.team===L[0].team)),was=G.done;G.done=!hum.length||!!one;
 if(G.team){if(!hum.length)G.ents.forEach(e=>{if(!e.bot)result(e,L.length+1,by)});else if(one)G.ents.forEach(e=>{if(!e.bot)result(e,1)});else if(q===G.me)msg('K.-O. ! Retour à la prochaine zone',3.5)}
 else{if(!q.bot&&!q.alive)result(q,L.length+1,by);if(one&&hum.length)result(hum[0],1)}
 if(G.done&&!was)endBtns()}
function comeBack(){const z=G.zone.n||G.zone;for(const e of G.ents)if(!e.bot&&!e.alive&&!e.res){const a=rnd()*6.28;Object.assign(e,{alive:true,hp:100,sh:50,st:'chute',y:44,x:z.x+cos(a)*z.r*.5,z:z.z+sin(a)*z.r*.5,vx:0,vz:0,slots:[{k:'pistolet',r:1,ammo:12},null],cur:0,rel:0,cast:null,soin:0,bouclier:0});e.ch.visible=true;setGun(e);dyn.add(e.o);if(e===G.me){G.view=e;msg('Te revoilà !',2)}}alive()}
function endBtns(){const n=G.net;$('again').hidden=n&&!(G.host&&G.done);$('home').hidden=n&&G.host&&!G.done;$('home').textContent=n?'Salon':'Menu';$('ew').hidden=!n||(G.host&&G.done);$('ew').textContent=G.host?'Tes copains jouent encore. Reste ici, ta machine fait tourner la partie.':"L'hôte peut relancer une partie."}
// instantané envoyé par l'hôte (4 Kio au plus)
function pack(){const z=G.zone,cut=G.t-.9;N.ev=N.ev.filter(e=>e.t>cut);let evs=N.ev.slice(-46).map(e=>e.a);
 const g={id:N.gid,k:carte,t:+G.t.toFixed(2),tm:G.team?1:0,h:G.hu.map(h=>[h.peer,h.name,h.skin]),r:G.ents.map(e=>e1(max(0,NAMES.indexOf(e.name)))+e1(e.skin)).join(''),
 e:G.ents.map(e=>{const w=wep(e);return e2((e.x+H)*30)+e2((e.z+H)*30)+e2(((e.a%6.2832+6.2832)%6.2832)*1000)+e2(e.y*100)+e1(e.hp>0?max(1,e.hp*.85):0)+e1(e.sh*.85)+e1((e.alive?1:0)+STS.indexOf(e.st)*2+(e.net||!e.bot?8:0)+(e.dash>0?16:0))+e1(w?1+WK.indexOf(w.k)*4+w.r:0)}).join(''),
 u:G.ents.filter(e=>e.net).map(e=>[e.i,e.cur,...e.slots.flatMap(w=>w?[WK.indexOf(w.k),w.r,w.ammo]:[-1,0,0]),e.soin,e.bouclier,Math.round(max(0,e.rel)*100),e.cast?(e.cast.k==='soin'?1:2):0,e.cast?Math.round(e.cast.t*100):0,e.ack||0,e.kills,Math.round(e.dealt),e.res?e.res[0]:0,e.res?e.res[1]:-1,Math.ceil(e.hp),Math.ceil(e.sh)]),
 z:[z.x,z.z,z.r,z.ph,z.s==='wait'?0:z.s==='shrink'?1:2,z.t,z.n?1:0,z.n?z.n.x:0,z.n?z.n.z:0,z.n?z.n.r:0].map(v=>+v.toFixed(2)),p:[+G.pl.a.toFixed(3),+G.pl.t.toFixed(2)],
 c:G.chests.filter(c=>!c.drop).map(c=>c.open?1:0).join(''),d:G.chests.filter(c=>c.drop).map(c=>[+c.x.toFixed(1),+c.z.toFixed(1),+c.y.toFixed(1),c.open?1:0]),
 l:G.loot.slice(-240).map(l=>e2(l.id)+e2((l.x+H)*30)+e2((l.z+H)*30)+e1(IK.indexOf(l.it.k)*4+(l.it.r||0))).join(''),v:evs};
 while(JSON.stringify(g).length>3650){if(evs.length>12)evs=g.v=evs.slice(6);else g.l=g.l.slice(140)}return g}
function hostSend(dt){readInputs();if((N.st-=dt)>0)return;N.st=.066;N.room.presence({g:pack()}).catch(()=>{})}
function readInputs(){for(const p of N.room.peers()){const e=G.ents.find(q=>q.net&&q.peer===p.peer),i=p.presence.i;if(!e||!i||typeof i!=='object'||i.g!==N.gid||i.s===e.ack)continue;const x=num(i.x,-1,1),z=num(i.z,-1,1),l=max(1,hypot(x,z));e.in={x:x/l,z:z/l,a:num(i.a,-1e4,1e4),p:typeof i.p==='number'?num(i.p,-1.4,1.4):null,ad:i.ad?1:0,f:i.f?1:0};e.inT=G.t;e.ack=num(i.s,0,1e9);if(Array.isArray(i.c))for(const c of i.c.slice(-8))if(Array.isArray(c)&&num(c[0],0,1e9)>e.cmd){e.cmd=num(c[0],0,1e9);run(e,c[1])}}}
function hostGo(){const r=N.room,ps=r.peers().filter(p=>!p.sameTab&&p.presence.n&&!p.presence.h).slice(0,MAXP-1),me=r.peers().find(p=>p.sameTab);if(!me)return;N.gid=Date.now();clearTimeout(attente);$('charge').hidden=true;batir(tirage(save.carte));
 start([{peer:me.peer,name:nick(save.nick),skin:save.skin},...ps.map(p=>({peer:p.peer,name:nick(p.presence.n),skin:floor(num(p.presence.s,0,5)),cmd:0}))]);G.ents.forEach(e=>{if(e.net){e.in={x:0,z:0,a:0,f:0}}});N.st=0}
function dropPeer(id){if(!G.host||G.mode!=='jeu')return;const e=G.ents.find(q=>q.net&&q.peer===id);if(!e)return;e.net=false;e.bot=true;e.team=0;e.goalDrop=[0,20];e.jumpT=4;msg(e.name+' est parti',1.8);judge(e)}
// invité
function clientStart(g){const me=g.h.findIndex(h=>h[0]===N.me);if(me<0||me>=24)return false;batir(floor(num(g.k,0,CARTES.length-1)));start();G.client=G.net=true;G.team=!!g.tm;clearGame();N.gid=g.id;N.last=null;N.cmds=[];N.cn=0;N.hist=[];N.fT=0;N.evn=g.v.length?g.v[g.v.length-1][0]:0;
 for(let i=0;i<24;i++){const h=g.h[i],e=mkEnt(i,h?floor(num(h[2],0,5)):min(5,d1(g.r,i*2+1)),h?nick(h[1]):NAMES[d1(g.r,i*2)]||'Bot',!h);if(h&&G.team)e.team=1;G.ents.push(e)}
 G.me=G.view=G.ents[me];for(const[x,z]of chestSpots){const[X,Z]=freeSpot(x,z);addChest(X,Z)}G.lm=new Map();apply(g,true);alive();return true}
function apply(g,first){const now=performance.now(),gap=clamp((now-(N.lt||now))/1000,.03,.4);N.lt=now;G.t=num(g.t,0,1e5);const z=G.zone,q=g.z;[z.x,z.z,z.r,z.ph]=q;z.s=['wait','shrink','fin'][q[4]];z.t=q[5];z.n=q[6]?{x:q[7],z:q[8],r:q[9]}:null;
 if(first)G.yaw=g.p[0];G.pl.a=g.p[0];if(first||abs(G.pl.t-g.p[1])>.3)G.pl.t=g.p[1];plane.rotation.y=G.pl.a;const m=G.me;let died=false;
 G.ents.forEach((e,i)=>{const o=i*12,s=g.e,x=d2(s,o)/30-H,Z=d2(s,o+2)/30-H,f=d1(s,o+10),al=!!(f&1),st=STS[(f>>1)&3]||'sol',far=first||hypot(x-e.x,Z-e.z)>9||e.st!==st;e.svx=far?0:(x-e.tx)/gap;e.svz=far?0:(Z-e.tz)/gap;e.tx=x;e.tz=Z;e.ta=d2(s,o+4)/1000;e.ty=d2(s,o+6)/100;
  if(e.alive!==al){e.alive=al;if(al)dyn.add(e.o);else{dyn.remove(e.o);died=true;burst(e.x,1,e.z,30,[SKINS[e.skin][1],'#fff','#ffcf4a'],9,.32,.8);if(G.view===e)G.view=nextView(e)}if(e===m){if(al){G.view=m;msg('Te revoilà !',2)}else if(G.team&&!first)msg('K.-O. ! Retour à la prochaine zone',3.5)}}
  if(!e.bot&&!(f&8)){e.bot=true;e.team=0}if(e!==m){e.hp=d1(s,o+8)/.85;e.sh=d1(s,o+9)/.85;const w=d1(s,o+11),k=w?WK[(w-1)>>2]:null,r=(w-1)&3,c=e.slots[0];if(k!==(c&&c.k)||(c&&c.r!==r)){e.slots[0]=k?{k,r,ammo:9}:null;setGun(e)}}
  if(e.st!==st){const was=e.st;e.st=st;e.ch.visible=st==='chute';if(e===m||far){e.x=x;e.z=Z;e.y=e.ty}if(e===m){N.hist=[];$('bot').style.visibility=st==='sol'?'':'hidden';if(st==='sol'){e.y=0;if(was==='chute')msg('Trouve une arme',2)}else if(st==='chute'&&was==='avion')msg('Vise un coffre !',2)}if(st==='sol'){e.y=0;e.ty=0;burst(e.x,.2,e.z,10,['#f0d79c','#fff'],5)}}});
 const u=g.u.find(u=>u[0]===m.i);if(u){const inv=[u[2],u[3],u[5],u[6],u[8],u[9]].join(),cur=N.curT>0?m.cur:u[1]?1:0,sl=[2,5].map(j=>WK[u[j]]?{k:WK[u[j]],r:u[j+1]&3,ammo:num(u[j+2],0,99)}:null);
   if(N.inv&&N.inv!==inv&&m.alive)snd('pick');const ch=N.inv!==inv||cur!==m.cur;N.inv=inv;const old=wep(m);m.slots=sl;m.cur=cur;const w=wep(m);if(w&&old&&old.k===w.k&&N.fT>0&&old.ammo<w.ammo&&w.ammo-old.ammo<6)w.ammo=old.ammo;if(ch||first)setGun(m);
   m.soin=num(u[8],0,3);m.bouclier=num(u[9],0,3);m.rel=num(u[10],0,900)/100;m.cast=u[11]?{k:u[11]===1?'soin':'bouclier',t:u[12]/100,d:u[11]===1?2.2:1.5}:null;m.hp=num(u[18],0,100);m.sh=num(u[19],0,100);if(m.kills!==u[14]){m.kills=num(u[14],0,99);died=true}m.dealt=num(u[15],0,1e6);
   const h=N.hist.find(h=>h.s===u[13]);if(h&&m.alive){const ex=m.tx-h.x,ez=m.tz-h.z,k=hypot(ex,ez)>5?1:.12;m.x+=ex*k;m.z+=ez*k;for(const p of N.hist){p.x+=ex*k;p.z+=ez*k}}
   if(u[16]>0&&!G.over){G.done=true;finish(num(u[16],1,24),G.ents[u[17]])}}
 if(died)alive();
 let ci=0;for(const c of G.chests)if(!c.drop){if(g.c[ci++]==='1'&&!c.open){c.open=true;c.m.geometry=chestO;if(!first){burst(c.x,1,c.z,18,['#ffcf4a','#fff','#ff4d5e'],7);if(hypot(c.x-m.x,c.z-m.z)<5)snd('chest')}}}
 const dr=G.chests.filter(c=>c.drop);g.d.forEach((d,i)=>{const c=dr[i]||addChest(num(d[0],-H,H),num(d[1],-H,H),true);c.y=d[2];c.m.position.y=c.y;if(c.y<=0&&c.ch){c.m.remove(c.ch);c.ch=null}if(d[3]&&!c.open){c.open=true;dyn.remove(c.m)}});
 const seen=new Set();for(let i=0;i+6<g.l.length;i+=7){const id=d2(g.l,i),k=d1(g.l,i+6);seen.add(id);if(!G.lm.has(id)&&IK[k>>2]){const l=addLoot(d2(g.l,i+2)/30-H,d2(g.l,i+4)/30-H,{k:IK[k>>2],r:k&3,ammo:9});G.lm.set(id,l)}}for(const[id,l]of G.lm)if(!seen.has(id)){rmLoot(l);G.lm.delete(id)}
 for(const a of g.v){if(a[0]<=N.evn)continue;N.evn=a[0];const E=G.ents[a[2]];
  if(a[1]==='s'&&E&&E!==m&&E.alive){const cd=E.cd;E.cd=E.rel=E.dash=0;E.a=a[3]/100;if(wep(E))wep(E).ammo=9;shoot(E);E.cd=cd}
  else if(a[1]==='h'){const q=G.ents[a[3]];if(!q)continue;q.flash=.12;if(a[4]>0)burst(q.x,1,q.z,4,a[5]?['#28a8ff','#bfe6ff']:['#fff',SKINS[q.skin][1]],5,.17,.35);if(E===m&&q!==m){const l=G.nums.find(n=>n.q===q&&n.t>.55);if(l){l.v+=a[4];l.t=.9}else G.nums.push({q,x:q.x,z:q.z,v:num(a[4],0,999),t:.9,s:!!a[5]});snd('hit')}if(q===m){$('hurt').style.opacity=.75;if(a[4]>0)snd('hurt');m.hurtA=E?atan2(E.x-m.x,E.z-m.z):null;m.hurtT=E?1:0}}
  else if(a[1]==='k'){const v=G.ents[a[3]];if(v){feed(E||null,v,HOW[a[4]]||'');if(E===m){msg(v.name+' éliminé !',1.6);snd('kill')}}}
  else if(a[1]==='b')boomFx(a[2]/10,a[3]/10);else if(a[1]==='m'){msg(MSG[a[2]]||'',2.5);snd('warn')}}}
function clientUpdate(dt){const hp=N.room&&hostPeer(),g=hp&&hp.presence.g;if(g&&g.id===N.gid&&g!==N.last){N.last=g;try{apply(g)}catch(e){console.error(e)}}
 const P=G.pl,m=G.me;G.t+=dt;G.zone.t=max(0,G.zone.t-dt);N.fT-=dt;N.curT-=dt;P.t+=dt;const d=P.t*30-125;P.x=sin(P.a)*d;P.z=cos(P.a)*d;plane.position.set(P.x,48,P.z);plane.visible=d<190;props.forEach(p=>p.rotation.z+=dt*30);
 const age=clamp((performance.now()-(N.lt||0))/1000,0,.16);let mv=[0,0];
 for(const e of G.ents){e.cd-=dt;e.dcd-=dt;e.rev-=dt;e.flash-=dt;e.kick=max(0,e.kick-dt*8);if(e.hurtT)e.hurtT=max(0,e.hurtT-dt);if(!e.alive)continue;if(e.st==='avion'){e.x=P.x;e.z=P.z;e.y=46;continue}
  e.bush=bushes.some(b=>abs(b.x-e.x)<b.s*1.15&&abs(b.z-e.z)<b.s*1.15);e.y=e.st==='sol'?0:lerp(e.y,e.ty,min(1,dt*10));
  if(e===m){if(e.rel>0)e.rel=max(.01,e.rel-dt);if(e.cast)e.cast.t+=dt;if(e.st==='chute'){mv=moveV();glide(e,mv[0],mv[1],dt)}else{mv=playerAct(e,dt);walk(e,mv[0],mv[1],dt)}}
  else{const k=min(1,dt*13);e.x=lerp(e.x,e.tx+e.svx*age,k);e.z=lerp(e.z,e.tz+e.svz*age,k);e.vx=e.svx;e.vz=e.svz;e.a+=angDiff(e.a,e.ta)*k}}
 if(m.st==='avion')mv=moveV();stepBullets(dt);
 if((N.st-=dt)<=0&&N.room){N.st=.05;N.seq++;N.hist.push({s:N.seq,x:m.x,z:m.z});if(N.hist.length>80)N.hist.shift();N.room.presence({i:{g:N.gid,s:N.seq,x:+mv[0].toFixed(2),z:+mv[1].toFixed(2),a:+m.a.toFixed(3),p:fpv()?+(m.p||0).toFixed(3):null,ad:m.ads?1:0,f:N.fT>0?1:0,c:N.cmds}}).catch(()=>{})}}
// salon
const hostPeer=()=>{let h=null;for(const p of N.room.peers())if(p.presence.h&&(!h||p.peer<h.peer))h=p;return h};
const say=t=>$('lmsg').textContent=t||'';
// change de carte depuis le menu ou le salon ; le choix d'un hôte s'affiche chez ses invités
// -1 = aléatoire : la carte est tirée au lancement de chaque partie, jamais deux fois la même de suite
const tirage=k=>k>=0?k:(carte+1+floor(rnd()*(CARTES.length-1)))%CARTES.length;
let attente=0;function choisir(k,garde){clearTimeout(attente);$('carte').value=$('carte2').value=k;if(garde){save.carte=k;store.set(save);if(N.room&&N.host)N.room.presence({k}).catch(()=>{})}if(k<0){$('charge').hidden=true;return}$('charge').hidden=false;attente=setTimeout(()=>{const l=!$('lobby').hidden;if(G.mode==='menu'){batir(k);menu();if(l){$('menu').hidden=true;$('lobby').hidden=false}}$('charge').hidden=true},60)}
for(const i of['carte','carte2']){$(i).replaceChildren(new Option('Aléatoire',-1),...CARTES.map((c,k)=>new Option(c.nom,k)));$(i).addEventListener('change',()=>choisir(+$(i).value,true))}
function lobby(){if(G.mode==='jeu'||G.client||G.host){if(N.host&&N.room)N.room.presence({g:null}).catch(()=>{});menu()}$('menu').hidden=true;$('lobby').hidden=false;$('end').hidden=true;drawLobby()}
function drawLobby(){const on=!!N.room;$('lin').hidden=on;$('lroom').hidden=!on;if(!on)return;$('code').textContent=N.code;const h=hostPeer(),ps=N.room.peers().filter(p=>p.presence.n);$('plist').replaceChildren(...ps.slice(0,MAXP).map(p=>{const li=document.createElement('li'),i=document.createElement('i');i.style.background=SKINS[floor(num(p.presence.s,0,5))][1];li.append(i,nick(p.presence.n)+(p.sameTab?' (toi)':'')+(p===h?', hôte':''));return li}));
 const tm=N.host?N.team:!h||h.presence.tm!==0;$('mteam').setAttribute('aria-pressed',tm);$('mffa').setAttribute('aria-pressed',!tm);$('mteam').disabled=$('mffa').disabled=$('carte2').disabled=!N.host;if(!N.host&&h&&h.presence.k!=null){const k=floor(num(h.presence.k,-1,CARTES.length-1));if(k>=0&&k!==carte&&G.mode==='menu')choisir(k);$('carte2').value=k}if(N.host)$('carte2').value=save.carte;$('lgo').hidden=!N.host;$('lgo').disabled=ps.length<2;
 say(N.host?ps.length<2?'Donne le code à tes copains. Dès que l\'un d\'eux arrive, tu peux lancer.':tm?'Vous êtes alliés contre les bots.':'Chacun pour soi, bots compris.':h&&h.presence.g?'Partie en cours, tu joues la prochaine.':"L'hôte va lancer la partie.")}
function quitRoom(){const r=N.room;N.room=null;N.host=false;if(r)r.leave().catch(()=>{});G.client=G.host=G.net=false}
// sur un site classique (hors page Claude), les joueurs se relient directement, sans compte
const SITE=!(window.claude&&window.claude.use),lien=()=>location.href.split('#')[0]+'#'+N.code;
async function enter(code,host){save.nick=nick($('nick').value);store.set(save);say(host?'Je crée le salon…':'Je cherche la partie… (30 secondes au plus)');$('mk').disabled=$('jn').disabled=true;
 try{if(!N.api)N.api=SITE?window.salonDirect:await Promise.race([window.claude.use('room'),new Promise(f=>setTimeout(f,12000,null))]);if(!N.api){say("Le jeu en ligne n'est pas disponible ici. Ouvre la page sur claude.ai, connecté à ton compte et invité par le propriétaire du jeu.");return}
  const r=await N.api.join('dd-'+code.toLowerCase(),host);N.room=r;N.code=code;N.host=host;N.gid=0;
  await r.presence({n:save.nick,s:save.skin,h:host?1:null,tm:host?(N.team?1:0):null,k:host?save.carte:null,g:null,i:null});
  let had=host;r.onPeers(c=>{if(N.room!==r)return;const me=c.peers.find(p=>p.sameTab);if(me)N.me=me.peer;for(const p of c.left)dropPeer(p.peer);const h=hostPeer();if(h)had=true;
   if(!N.host){if(had&&!h&&!N.gone){N.gone=setTimeout(()=>{N.gone=0;if(N.room===r&&!hostPeer()){quitRoom();menu();lobby();say("L'hôte est parti.")}},4000)}
    const g=h&&h.presence.g;if(g&&N.me&&g.id!==N.gid&&g.id!==N.skip&&g.t<8){try{if(!clientStart(g))N.skip=g.id}catch(e){N.skip=g.id;console.error(e);menu();lobby()}}else if(G.client&&G.mode==='jeu'&&h&&!g){menu();lobby()}}
   if(!$('lobby').hidden)drawLobby()},()=>{if(N.room===r){quitRoom();menu();lobby();say('Connexion perdue.')}});
  drawLobby();if(!host)setTimeout(()=>{if(N.room===r&&!had){quitRoom();drawLobby();say('Aucune partie avec ce code. Vérifie-le avec ton copain.')}},5000);
  if(r.voie){const k=setInterval(()=>{if(N.room!==r){clearInterval(k);$('voie').textContent='';return}$('voie').textContent={direct:'Connexion directe',relais:'Connexion par relais (4G/5G)'}[r.voie()]||''},1000)}
 }catch(e){N.room=null;say({introuvable:'Aucune partie avec ce code. Vérifie-le, et demande à ton copain de garder le jeu ouvert à l\'écran.',plein:'Ce salon est complet.',pris:'Ce code est déjà pris. Recrée un salon.'}[e.code]||'Connexion impossible. Réessaie, ou change de réseau (Wi-Fi ou 4G).');console.warn(e)}finally{$('mk').disabled=$('jn').disabled=false}}
click('friends',()=>{lobby();say('')});click('mk',()=>{let c='';for(let i=0;i<4;i++)c+=pickOf('ABCDEFGHJKLMNPQRSTUVWXYZ23456789');enter(c,true)});
$('jform').addEventListener('submit',e=>{e.preventDefault();audio();const c=$('jcode').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==4)say('Le code a 4 caractères.');else enter(c,false)});
click('lgo',()=>hostGo());click('lback',()=>{if(N.room)quitRoom();menu()});click('cp',()=>{if(SITE&&touch&&navigator.share){navigator.share({title:'Dernier debout',text:'Rejoins ma partie, code '+N.code,url:lien()}).catch(()=>{});return}navigator.clipboard.writeText(SITE?lien():N.code).then(()=>say(SITE?'Lien copié. Envoie-le à tes copains.':'Code copié.')).catch(()=>say('Copie impossible, note le code.'))});
for(const[i,v]of[['mteam',true],['mffa',false]])click(i,()=>{N.team=v;N.room.presence({tm:v?1:0}).catch(()=>{});drawLobby()});$('nick').value=save.nick||'';for(const[i,v]of[['vfp',1],['vtop',0]])click(i,()=>setView(v));setView(save.fp);{const b=$('tfire');b.addEventListener('pointerdown',e=>{e.preventDefault();inp.fire=inp.tap=true;try{b.setPointerCapture(e.pointerId)}catch(_){}});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>inp.fire=false);$('tads').addEventListener('click',()=>inp.ads=!inp.ads)}$('sens').value=save.sens;$('sens').addEventListener('input',()=>{save.sens=+$('sens').value||1;store.set(save)});
// l'hôte continue de simuler même si son onglet passe en arrière-plan
try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));w.onmessage=()=>{if(document.hidden&&G.host&&G.mode==='jeu'){update(1/30);hostSend(1/30)}}}catch(e){}
let last=0,slow=0;function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000||0;last=t;const dt=min(.05,raw);
 if(G.mode==='jeu'&&!G.paused){slow=raw>.03&&raw<.3?slow+1:max(0,slow-2);if(slow>60&&!X.lock){slow=0;if(X.level>1)X.level=1;else if(q>.55){q-=.15;size()}}if(G.client)clientUpdate(dt);else update(dt);if(G.host)hostSend(dt)}else gl.style.cursor='default';draw(G.paused?0:dt,t)}
save.carte=floor(num(save.carte,-1,CARTES.length-1));batir(tirage(save.carte));$('carte').value=$('carte2').value=save.carte;size();menu();$('load').remove();if(SITE){$('cp').textContent=touch&&navigator.share?'Envoyer le lien':'Copier le lien';const c=location.hash.slice(1).toUpperCase();if(/^[A-Z0-9]{4}$/.test(c)){lobby();$('jcode').value=c;say('Ton copain t\'invite. Choisis ton nom, puis rejoins.')}}requestAnimationFrame(frame);
window.jeu={batir,choisir,monde:()=>({carte,Q,obs,houses,chestSpots,lootSpots,trees,palms,rocks,nav,navB,coast,freeSpot,route}),X,R,cam,save,setView,G,N,pack,update,start,inp,draw}; // accès console pour bricoler
}
