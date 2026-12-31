// Moteur visuel : matières PBR procédurales, ciel, mer, flaques-miroirs, végétation instanciée, bloom et rayons.
window.makeGFX=(T,R,scene,touch,coastGLSL)=>{
const {sin,cos,PI,hypot,min,max,floor,abs,random:rnd}=Math,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
// couleurs écrites en sRGB, calculs en lumière linéaire
const st0=T.Color.prototype.setStyle;T.Color.prototype.setStyle=function(s){st0.call(this,s);return this.convertSRGBToLinear()};
const U={uTime:{value:0},uSun:{value:new T.Vector3(.62,.52,.42).normalize()},tNoise:{value:null},uWind:{value:1},uHor:{value:new T.Vector3()},uZen:{value:new T.Vector3()},uHalo:{value:new T.Vector3()},uNua:{value:.5},uBrume:{value:scene.fog.color},uMer0:{value:new T.Vector3()},uMer1:{value:new T.Vector3()},uCote:{value:[0,1,2,3].map(()=>new T.Vector3())},uBase:{value:97},uNeige:{value:0},uEau:{value:new T.Vector3()}};
let racine=scene;
/* ---- bruit et textures ---- */
let sd=11;const sr=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const Z=512,wrap=v=>((v%Z)+Z)%Z;
function fbm(P,oct){const out=new Float32Array(Z*Z);let amp=.5,tot=0;for(let o=0;o<oct;o++,P*=2,amp*=.5){const g=new Float32Array(P*P).map(sr),s=P/Z;tot+=amp;for(let y=0;y<Z;y++){const fy=y*s,y0=floor(fy),ty=fy-y0,wy=ty*ty*(3-2*ty),a=y0%P*P,b=(y0+1)%P*P;for(let x=0;x<Z;x++){const fx=x*s,x0=floor(fx),tx=fx-x0,wx=tx*tx*(3-2*tx),i=x0%P,j=(x0+1)%P;out[y*Z+x]+=amp*mix(mix(g[a+i],g[a+j],wx),mix(g[b+i],g[b+j],wx),wy)}}}for(let i=0;i<out.length;i++)out[i]/=tot;return out}
const A=fbm(4,6),B=fbm(16,5),F=fbm(96,2),at=(n,x,y)=>n[wrap(y|0)*Z+wrap(x|0)];
const aniso=min(8,R.capabilities.getMaxAnisotropy());
const data=(d,srgb)=>{const t=new T.DataTexture(d,Z,Z,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t};
// rayures : traits tracés sur un canevas, relus en relief
const scr=(()=>{const c=document.createElement('canvas');c.width=c.height=Z;const g=c.getContext('2d');g.fillRect(0,0,Z,Z);for(let i=0;i<230;i++){const x=sr()*Z,y=sr()*Z,a=sr()<.6?sr()*.5-.25:sr()*6.3,l=8+sr()**3*190;g.strokeStyle=`rgba(255,255,255,${.25+sr()*.75})`;g.lineWidth=.5+sr()**4*2.4;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+cos(a)*l/2+sr()*6,y+sin(a)*l/2+sr()*6,x+cos(a)*l,y+sin(a)*l);g.stroke()}const d=g.getImageData(0,0,Z,Z).data,o=new Float32Array(Z*Z);for(let i=0;i<o.length;i++)o[i]=d[i*4]/255;return o})();
// f(x,y) -> [r,g,b, hauteur, rugosité, métal, couleur propre]
function pair(f,str){const a=new Uint8Array(Z*Z*4),n=new Uint8Array(Z*Z*4),h=new Float32Array(Z*Z);for(let y=0,i=0;y<Z;y++)for(let x=0;x<Z;x++,i++){const p=f(x,y);a[i*4]=clamp(p[0],0,1)*255;a[i*4+1]=clamp(p[1],0,1)*255;a[i*4+2]=clamp(p[2],0,1)*255;a[i*4+3]=clamp(p[6]||0,0,1)*255;h[i]=p[3];n[i*4+2]=clamp(p[4],.03,1)*255;n[i*4+3]=clamp(p[5],0,1)*255}
 for(let y=0,i=0;y<Z;y++)for(let x=0;x<Z;x++,i++){n[i*4]=clamp(.5-(at(h,x+1,y)-at(h,x-1,y))*str,0,1)*255;n[i*4+1]=clamp(.5-(at(h,x,y+1)-at(h,x,y-1))*str,0,1)*255}return[data(a),data(n)]}
const cellRnd=(a,b)=>{const s=sin(a*127.1+b*311.7)*43758.5453;return s-floor(s)};
const TEX={
 brique:pair((x,y)=>{const rows=16,cols=6,ry=y/Z*rows,r=floor(ry),wob=(at(A,x*2,y*2)-.5)*.1,cx=x/Z*cols+(r%2)*.5+wob*.3,c=((floor(cx)%cols)+cols)%cols,fx=(cx-floor(cx)),fy=ry-r+wob*.5,d=min(min(fx,1-fx)*2.6,min(fy,1-fy)*1.05),e=ss(.05,.13,d-(at(F,x,y)-.5)*.06),k=cellRnd(c,r),n=at(B,x,y),g=at(F,x*2,y*2),chip=ss(.68,.76,at(B,x+99,y*1.3+k*300));
  const br=[mix(.5,.74,k)+n*.12-.06,mix(.23,.38,k*k)+n*.1-.05,mix(.17,.27,k)+n*.08-.04],mo=.62+g*.14,dirt=.72+at(A,x,y)*.5;return[mix(mo,br[0],e)*dirt,mix(mo*.96,br[1],e)*dirt,mix(mo*.88,br[2],e)*dirt,e*(.72+k*.2-chip*.35)+g*.13+n*.1,mix(.95,.8,e)+chip*.1,0,0]},3.2),
 tole:pair((x,y)=>{const drip=at(B,x*2.2,y*.18),r0=at(A,x,y)*.62+drip*.3+at(B,x,y)*.22,rust=ss(.6,.66,r0),edge=ss(.55,.6,r0)*(1-rust),s=scr[y*Z+x]*(1-rust),n=at(B,x*3,y*3),g=at(F,x,y),q=n*.7+g*.5;
  let c=[.9-edge*.35,.9-edge*.5,.9-edge*.6];const rc=[mix(.26,.62,q),mix(.12,.3,q),mix(.06,.12,q)];c=c.map((v,i)=>mix(mix(v*(.86+at(A,x+70,y)*.25),rc[i],rust),.74,s));return[...c,.6-rust*.28*(.5+n)+g*(rust?.3:.03)-s*.35,mix(mix(.36+at(A,x*2,y)*.25,.93,rust),.25,s),max(s*.95,rust*.12),max(rust,s)]},3),
 acier:pair((x,y)=>{const k=ss(.45,1,scr[y*Z+x])*.55,n=at(B,x*4,y*.5),w=ss(.6,.7,at(A,x*2,y*2));return[.8+n*.15,.8+n*.15,.8+n*.15,.5-k*.2+at(F,x,y)*.04,mix(.34+n*.16+w*.18,.2,k),.82,k*.5].map((v,i)=>i<3?mix(v,.8,k):v)},1.6),
 bois:pair((x,y)=>{const p=floor(x/128),fx=x%128/128,k=cellRnd(p,3),g=at(B,x*3+k*400,y*.22+k*200),r=at(F,x*2,y*.12+k*99),d=min(fx,1-fx),e=ss(.01,.04,d),t=(.55+g*.42+r*.22+k*.12)*mix(.35,1,e);return[t*.98,t*.93,t*.86,e*.6+g*.3+r*.2,.72+g*.2,0,0]},2.4),
 tuile:pair((x,y)=>{const rows=10,cols=10,ry=y/Z*rows,r=floor(ry),fy=ry-r,cx=x/Z*cols+(r%2)*.5,fx=cx-floor(cx),k=cellRnd((floor(cx)%cols+cols)%cols,r),arch=sin(fx*PI),n=at(B,x,y),moss=ss(.62,.72,at(A,x+30,y+60)),t=(.6+k*.3+n*.22)*mix(.45,1,ss(0,.16,fy))*mix(.55,1,ss(0,.2,arch));return[mix(t,.42,moss*.6),mix(t*.98,.45,moss*.6),mix(t*.96,.3,moss*.6),arch*.55+fy*.5+n*.1,.75+n*.15,0,moss*.5]},3),
 roche:pair((x,y)=>{const a=at(A,x,y),b=at(B,x,y),g=at(F,x,y),cr=ss(.045,0,abs(at(A,x*1.7+90,y*1.7)-.5)),li=ss(.6,.68,at(B,x+200,y*.9)),t=.5+a*.35+b*.25-cr*.35;return[t+li*.03,t+li*.06,t-li*.08,a*.7+b*.5+g*.12-cr*.4,.86,0,0]},3.6),
 ecorce:pair((x,y)=>{const a=at(B,x*2.4,y*.35),r=abs(sin((x/Z*14+at(A,x,y*2)*3)*PI)),g=at(F,x*2,y),t=.45+a*.3+r*.35;return[t,t*.97,t*.92,r*.7+a*.5+g*.15,.92,0,0]},3.4),
 enduit:pair((x,y)=>{const a=at(A,x,y),b=at(B,x,y),g=at(F,x,y),cr=ss(.012,0,abs(at(A,x+40,y+90)-.52)),t=.74+a*.22+g*.08-cr*.35;return[t,t*.99,t*.96,a*.3+b*.2+g*.18-cr*.5,.84,0,0]},2),
 tissu:pair((x,y)=>{const w=sin(x*.785)*sin(y*.785),b=at(B,x,y),t=.86+w*.05+b*.12;return[t,t,t,w*.12+b*.22,.78,0,0]},1.6),
 sol:pair((x,y)=>{const a=at(A,x,y),b=at(B,x,y),g=at(F,x,y),s=ss(.7,.8,at(F,x+99,y+31)),t=.62+a*.3+g*.32-s*.12;return[t,t,t,a*.5+b*.5+g*.28+s*.3,.93-s*.2,0,0]},2.6)};
{const d=new Uint8Array(Z*Z*4);for(let i=0;i<Z*Z;i++){d[i*4]=A[i]*255;d[i*4+1]=B[i]*255;d[i*4+2]=F[i]*255;d[i*4+3]=255}U.tNoise.value=data(d)}
/* ---- matière PBR projetée selon la face, sans UV ---- */
function pbr(tex,scale,{obj,roof,ground,rough=1,...m}={}){const M=new T.MeshStandardMaterial({vertexColors:!ground,roughness:rough,metalness:0,envMapIntensity:.85,...m});if(obj)M.defines.OBJ=1;if(roof)M.defines.ROOF=1;if(ground)M.defines.GROUND=1;
 const u={tA:{value:TEX[tex][0]},tN:{value:TEX[tex][1]},uS:{value:1/scale},uNeige:U.uNeige};
 M.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vW;varying vec3 vO;').replace('#include <fog_vertex>',`#include <fog_vertex>
   vec4 wp4=vec4(transformed,1.);vec3 wn=objectNormal;vO=objectNormal;
   #ifdef USE_INSTANCING
   mat3 im=mat3(instanceMatrix);wp4=instanceMatrix*wp4;wn=im*(wn/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
   #endif
   #ifdef OBJ
   vP=transformed;vW=normalize(objectNormal);
   #else
   vP=(modelMatrix*wp4).xyz;vW=normalize(mat3(modelMatrix)*wn);
   #endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;varying vec3 vW;varying vec3 vO;uniform sampler2D tA,tN;uniform float uNeige;uniform float uS;')
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 aW=abs(vW);vec3 Tn,Bn;vec2 uvp;
   if(aW.y>=aW.x&&aW.y>=aW.z*.98){uvp=vP.xz;Tn=vec3(1.,0.,0.);Bn=vec3(0.,0.,1.);
   #ifdef ROOF
   if(aW.x>aW.z){uvp=vec2(vP.z,vP.x*sign(-vW.x));Tn=vec3(0.,0.,1.);Bn=vec3(sign(-vW.x),0.,0.);}else{uvp.y*=sign(-vW.z);Bn*=sign(-vW.z);}
   #endif
   }else if(aW.x>aW.z){uvp=vP.zy;Tn=vec3(0.,0.,1.);Bn=vec3(0.,1.,0.);}else{uvp=vP.xy;Tn=vec3(1.,0.,0.);Bn=vec3(0.,1.,0.);}
   uvp*=uS;vec4 cA=texture2D(tA,uvp),cN=texture2D(tN,uvp);
   #ifdef GROUND
   vec4 cA2=texture2D(tA,uvp*.21+.3),cN2=texture2D(tN,uvp*.21+.3);diffuseColor.rgb*=mix(.62,1.32,cA.r)*mix(.75,1.2,cA2.r);cN.xy=(cN.xy+cN2.xy)*.5;
   #else
   vec3 al=pow(cA.rgb,vec3(2.2));diffuseColor.rgb=mix(diffuseColor.rgb*al*1.25,al,cA.a);
   #ifndef OBJ
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.89,.95),uNeige*smoothstep(.5,.8,vW.y+(cA.r-.5)*.5));
   #endif
   #endif`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*cN.b,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=cN.a;')
  .replace('#include <normal_fragment_maps>',`{vec2 d=(cN.xy-.5)*2.;vec3 wN=normalize(vW+Tn*d.x+Bn*d.y);
   #ifdef OBJ
   normal=normalize(normal+(normalMatrixF*(wN-normalize(vW))));
   #else
   normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
   #endif
   }`).replace('uniform float uS;','uniform float uS;\n#ifdef OBJ\nuniform mat3 normalMatrixF;\n#endif');
  if(obj){s.uniforms.normalMatrixF={value:new T.Matrix3()};M.userData.s=s}};
 if(obj)M.onBeforeRender=()=>{};return M}
// objets mobiles : la matrice des normales suit chaque objet
const track=o=>{o.onBeforeRender=(r,s,c,g,m)=>{const q=m.userData.s;if(q){q.uniforms.normalMatrixF.value.copy(o.normalMatrix);m.uniformsNeedUpdate=true}}};
/* ---- ciel ---- */
const SKY=`uniform sampler2D tNoise;uniform vec3 uSun,uHor,uZen,uHalo;uniform float uTime,uNua;
vec3 sky(vec3 d,float disc){float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(h,.48));c=mix(c,uHalo,pow(s,6.)*.34*(1.-h));c+=uHalo*(pow(s,90.)*.5+pow(s,1400.)*disc);
 vec2 q=d.xz/(h+.12);float n=texture2D(tNoise,q*.055+uTime*.0009).r*.65+texture2D(tNoise,q*.17-uTime*.0006).g*.35,k=smoothstep(uNua,uNua+.22,n)*smoothstep(.02,.22,d.y);vec3 cl=mix(mix(uHor,vec3(.6,.66,.74),.4)*.9,mix(uHor,vec3(1.),.5)*1.4,smoothstep(.75,.48,n)+pow(s,4.)*.35);return mix(c,cl,k*.88);}`;
const dome=new T.Mesh(new T.SphereGeometry(600,32,20),new T.ShaderMaterial({side:1,depthWrite:false,uniforms:{...U,disc:{value:40}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKY+'varying vec3 v;uniform float disc;void main(){gl_FragColor=vec4(sky(normalize(v),disc),1.);\n#include <encodings_fragment>\n}'}));dome.frustumCulled=false;dome.renderOrder=-1;scene.add(dome);
const es=new T.Scene(),dm=dome.clone(),refl=new T.MeshBasicMaterial({color:'#8f8a66'}),pmrem=new T.PMREMGenerator(R);let envRT=null;dm.material=dome.material.clone();dm.material.uniforms={...U,disc:{value:2}};es.add(dm);{const gd=new T.Mesh(new T.CircleGeometry(500,24),refl);gd.rotation.x=-PI/2;gd.position.y=-12;es.add(gd)}
/* ---- mer ---- */
const sea=new T.Mesh(new T.PlaneGeometry(1500,1500),new T.ShaderMaterial({uniforms:{...U,tN:{value:TEX.roche[1]}},vertexShader:'varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
fragmentShader:SKY+`varying vec3 v;uniform sampler2D tN;uniform vec3 uBrume,uMer0,uMer1;${coastGLSL}
void main(){vec3 V=cameraPosition-v;float D=length(V);V/=D;vec2 p=v.xz;float t=uTime;vec2 n=(texture2D(tNoise,p*.045+t*.012).rg+texture2D(tNoise,p*.083-t*.016).gr+texture2D(tNoise,p*.21+vec2(t*.03,-t*.02)).rb-1.5);
 vec2 e=vec2(.02,0.);float h0=texture2D(tNoise,p*.045+t*.012).r+.5*texture2D(tNoise,p*.12-t*.018).g;float hx=texture2D(tNoise,(p+vec2(.4,0.))*.045+t*.012).r+.5*texture2D(tNoise,(p+vec2(.4,0.))*.12-t*.018).g;float hz=texture2D(tNoise,(p+vec2(0.,.4))*.045+t*.012).r+.5*texture2D(tNoise,(p+vec2(0.,.4))*.12-t*.018).g;
 vec3 N=normalize(vec3((h0-hx)*2.6+n.x*.07,1.,(h0-hz)*2.6+n.y*.07));N=normalize(mix(vec3(0.,1.,0.),N,1./(1.+D*.006)));
 float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 r=reflect(-V,N);r.y=abs(r.y);float d=length(p)-coast(atan(p.y,p.x));
 vec3 w=mix(uMer0,uMer1,smoothstep(0.,26.,d));w=mix(uMer0*.6+.2,w,smoothstep(-1.,6.,d));w*=.85+n.x*.4;
 vec3 c=mix(w,sky(r,6.),clamp(F,0.,.92));float wave=sin(d*.75-t*1.1+n.x*5.)*.5+.5,fm=smoothstep(7.,0.,d)*smoothstep(.55,.95,wave*.7+n.y*.6+.25)+smoothstep(1.6,.2,d+n.x*2.);c=mix(c,vec3(.93,.96,.95),clamp(fm,0.,1.)*.85);
 c=mix(uBrume,c,exp(-D*D*.0000145));gl_FragColor=vec4(c,1.);}`}));sea.rotation.x=-PI/2;sea.position.y=-.55;scene.add(sea);
/* ---- flaques : vrai rendu miroir de la scène ---- */
const mirRT=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType}),mirCam=new T.PerspectiveCamera(),pudU={...U,tR:{value:mirRT.texture},uM:{value:1},res:{value:new T.Vector2(1,1)}};let puddles=null;const hideInMirror=[sea];
function addPuddles(list){const P=[],K=[];for(const[x,z,r]of list){const n=26,ph=sr()*6,rad=a=>r*(1+.22*sin(2*a+ph)+.13*sin(3*a+ph*2)+.07*sin(5*a));for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)%n/n*2*PI,q=(a,k)=>[x+cos(a)*rad(a)*k,.028,z+sin(a)*rad(a)*k];P.push(...q(a,0),...q(b,.8),...q(a,.8),...q(a,.8),...q(b,.8),...q(a,1.12),...q(b,.8),...q(b,1.12),...q(a,1.12));K.push(1,1,1,1,1,0,1,0,0)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('k',new T.Float32BufferAttribute(K,1));
 if(!list.length){puddles=null;return}
 puddles=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:pudU,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:'attribute float k;varying float a;varying vec3 v;void main(){a=k;v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:SKY+`varying float a;varying vec3 v;uniform sampler2D tR;uniform vec3 uEau;uniform float uM;uniform vec2 res;void main(){vec3 V=normalize(cameraPosition-v);vec2 n=(texture2D(tNoise,v.xz*.35+uTime*.03).rg+texture2D(tNoise,v.xz*.6-uTime*.025).gr-1.)*.05;vec3 N=normalize(vec3(n.x,1.,n.y));vec3 r=reflect(-V,N);r.y=abs(r.y);
 vec2 s=gl_FragCoord.xy/res;vec3 m=uM>.5?texture2D(tR,vec2(s.x,1.-s.y)+n*.6).rgb:sky(r,8.);float F=.1+.9*pow(1.-max(dot(N,V),0.),3.);vec3 c=mix(uEau,m,F);float e=smoothstep(.12,.55,a+(texture2D(tNoise,v.xz*.12).g-.5)*.5);gl_FragColor=vec4(c,e*mix(.72,.96,F));}`}));puddles.frustumCulled=false;racine.add(puddles);hideInMirror.push(puddles)}
/* ---- végétation : cartes de feuilles et brins par milliers ---- */
const cards={};function card(name,draw){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');draw(g);const id=g.getImageData(0,0,256,256),d=id.data;let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){r+=d[i];gg+=d[i+1];b+=d[i+2];n++}const u=new Uint8Array(d);for(let i=0;i<d.length;i+=4)if(d[i+3]<60){u[i]=r/n;u[i+1]=gg/n;u[i+2]=b/n}
 const t=new T.DataTexture(u,256,256,T.RGBAFormat);t.flipY=false;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.encoding=T.sRGBEncoding;t.needsUpdate=true;return cards[name]=t}
const leaf=(g,x,y,a,l,w,h,s,li)=>{g.save();g.translate(x,y);g.rotate(a);const q=g.createLinearGradient(0,0,l,0);q.addColorStop(0,`hsl(${h},${s}%,${li*.7}%)`);q.addColorStop(1,`hsl(${h+8},${s}%,${li*1.15}%)`);g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.45,-w,l,0);g.quadraticCurveTo(l*.45,w,0,0);g.fill();g.strokeStyle=`hsla(${h+10},${s}%,${li*1.4}%,.5)`;g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()};
card('feuille',g=>{for(let i=0;i<150;i++){const a=sr()*6.28,r=sr()**.6*92;leaf(g,128+cos(a)*r,128+sin(a)*r,a+sr()*1.6-.8,24+sr()*16,7+sr()*4,86+sr()*24,46,20+sr()*22)}});
card('pin',g=>{g.strokeStyle='#4a3826';g.lineWidth=5;g.beginPath();g.moveTo(128,250);g.lineTo(128,20);g.stroke();for(let i=0;i<900;i++){const y=246-sr()*232,w=(y/250)*.75+.2,s=sr()<.5?-1:1,l=(20+sr()*85)*w;g.strokeStyle=`hsl(${128+sr()*26},${32+sr()*16}%,${14+sr()*20}%)`;g.lineWidth=1.6+sr()*1.6;g.beginPath();g.moveTo(128+s*sr()*l*.6,y);g.lineTo(128+s*l,y-10-sr()*22);g.stroke()}});
card('palme',g=>{g.lineCap='round';for(let i=0;i<74;i++){const y=250-i*3.3,l=30+92*sin(min(1,(i+6)/60)*PI*.62+.15)*(i>60?(76-i)/16:1);for(const s of[-1,1]){g.strokeStyle=`hsl(${84+sr()*22},${44+sr()*10}%,${22+sr()*16}%)`;g.lineWidth=4.6;g.beginPath();g.moveTo(128,y);g.quadraticCurveTo(128+s*l*.6,y-14,128+s*l,y-2+sr()*8);g.stroke()}}g.strokeStyle='#a99a52';g.lineWidth=6;g.beginPath();g.moveTo(128,254);g.lineTo(128,14);g.stroke()});
const WIND='uniform float uTime;uniform float uWind;\n',windV=k=>`#include <begin_vertex>
 {vec3 o=vec3(0.);
 #ifdef USE_INSTANCING
 o=instanceMatrix[3].xyz;
 #endif
 float w=sin(uTime*1.7+o.x*.21+o.z*.17)+.5*sin(uTime*4.1+o.x*.9+transformed.y*1.3+o.z);transformed.xz+=vec2(w,w*.6)*uWind*${k};}`;
function leafMat(name,k='.02*max(transformed.y-1.,0.)'){const m=new T.MeshStandardMaterial({map:cards[name],alphaTest:.42,side:2,roughness:.78,vertexColors:true,envMapIntensity:.6});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=WIND+s.vertexShader.replace('#include <begin_vertex>',windV(k));s.fragmentShader='uniform vec3 uSun;uniform float uNeige;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.87,.95),uNeige*smoothstep(.05,.75,dot(normalize(vNormal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.85);').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <emissivemap_fragment>','{vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz);float b=pow(max(dot(-normalize(vViewPosition),-L)*-1.,0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.2,.5)*b*.55;}')};
 m.customProgramCacheKey=()=>'leaf'+k;m.userData.depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:cards[name],alphaTest:.42,side:2});return m}
// quads : [centre, taille, orientation (Euler), normale depuis un point, teinte]
function quads(list){const P=[],N=[],V=[],K=[],E=new T.Euler(),v=new T.Vector3(),nn=new T.Vector3();for(const q of list){E.set(...q.r);const o=[[-.5,-.5,0,1],[.5,-.5,1,1],[.5,.5,1,0],[-.5,-.5,0,1],[.5,.5,1,0],[-.5,.5,0,0]];for(const[a,b,s,t]of o){v.set(a*q.w,b*q.h+(q.up?q.h/2:0),q.bend?-q.bend*(b+.5)**2:0).applyEuler(E);v.x+=q.p[0];v.y+=q.p[1];v.z+=q.p[2];P.push(v.x,v.y,v.z);nn.set(v.x-q.c[0],v.y-q.c[1],v.z-q.c[2]).normalize();N.push(nn.x,nn.y,nn.z);V.push(s,t);const k=(q.k||1)*(q.ao?clamp(.55+(v.y-q.ao[0])/(q.ao[1]-q.ao[0])*.6,.45,1.15):1);K.push(k,k,k)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setAttribute('color',new T.Float32BufferAttribute(K,3));return g}
const cloud=(cs,n,s,ao)=>{const l=[];for(let i=0;i<n;i++){const[x,y,z,r]=cs[i%cs.length],a=sr()*6.28,u=sr()*2-1,q=Math.sqrt(1-u*u),k=r*(.55+sr()*.45);l.push({p:[x+cos(a)*q*k,y+u*k*.85,z+sin(a)*q*k],w:s*(.8+sr()*.5),h:s*(.8+sr()*.5),r:[sr()*2-1,a+sr(),sr()*6],c:[x,y-r*.4,z],k:.75+sr()*.45,ao})}return quads(l)};
const FOL={
 arbre:cloud([[0,3.6,0,1.7],[.9,4.3,.4,1.2],[-1,4,-.5,1.2],[.1,4.7,-.3,1.1],[-.3,3.3,1,1.2]],touch?60:120,1.25,[2,5.6]),
 buisson:cloud([[0,.55,0,.85],[.75,.45,.4,.65],[-.7,.45,.45,.7],[.1,.5,-.75,.65]],touch?40:76,.85,[-.2,1.6]),
 pin:(()=>{const l=[];for(let j=0;j<9;j++){const y=1.1+j*.56,r=2.1*(1-j/9.6);for(let i=0;i<9;i++){const a=i/9*6.283+j*.7+sr()*.3;l.push({p:[0,y,0],up:1,w:r*1.05,h:r*1.12,r:[1.85+sr()*.2,a,0],c:[0,y-1.6,0],k:.72+j*.05+sr()*.2,order:1})}}l.push({p:[0,5.3,0],up:1,w:.9,h:1.5,r:[0,0,0],c:[0,4,0]},{p:[0,5.3,0],up:1,w:.9,h:1.5,r:[0,1.57,0],c:[0,4,0]});return l})(),
 palme:(()=>{const l=[];for(let i=0;i<15;i++){const a=i/15*6.283+sr()*.3,up=i%3;l.push({p:[1.1,5.05,0],up:1,w:1.5,h:3.3-up*.25,r:[.75+up*.36,a,0],bend:-1.5+up*.2,c:[1.1,3.6,0],k:.85+sr()*.3})}return l})()};
for(const k of['pin','palme']){const G=[];for(const q of FOL[k]){const e=new T.Euler(q.r[0],q.r[1],q.r[2],'YXZ');q.e=e;G.push(q)}FOL[k]=(()=>{const P=[],N=[],V=[],K=[],v=new T.Vector3(),n=new T.Vector3();for(const q of G){const S=q.bend?5:1;for(let j=0;j<S;j++)for(const[a,b]of[[-.5,0],[.5,0],[.5,1],[-.5,0],[.5,1],[-.5,1]]){const t=(j+b)/S;v.set(a*q.w,t*q.h,q.bend?-q.bend*t*t:0);v.applyEuler(q.e);v.x+=q.p[0];v.y+=q.p[1];v.z+=q.p[2];P.push(v.x,v.y,v.z);n.set(v.x-q.c[0],v.y-q.c[1],v.z-q.c[2]).normalize();N.push(n.x,n.y,n.z);V.push(a+.5,1-t);const c=(q.k||1)*(.7+t*.4);K.push(c,c,c)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setAttribute('color',new T.Float32BufferAttribute(K,3));return g})()}
// herbe : un seul brin de touffe, copié par dizaines de milliers et rangé par carrés de 20 m
const tuft=(()=>{const P=[],K=[],N=[];for(let i=0;i<7;i++){const a=sr()*6.28,r=sr()*.22,h=.55+sr()*.6,w=.022+sr()*.014,x=cos(a)*r,z=sin(a)*r,b=sr()*6.28,dx=cos(b)*w,dz=sin(b)*w,lx=cos(b+1.57)*h*.35*(sr()+.3),lz=sin(b+1.57)*h*.35*(sr()+.3),m=[x+lx*.3,h*.55,z+lz*.3];const p=[[x-dx,0,z-dz,.35],[x+dx,0,z+dz,.35],[m[0]+dx*.7,m[1],m[2]+dz*.7,.85],[x-dx,0,z-dz,.35],[m[0]+dx*.7,m[1],m[2]+dz*.7,.85],[m[0]-dx*.7,m[1],m[2]-dz*.7,.85],[m[0]-dx*.7,m[1],m[2]-dz*.7,.85],[m[0]+dx*.7,m[1],m[2]+dz*.7,.85],[x+lx,h,z+lz,1.35]];for(const q of p){P.push(q[0],q[1],q[2]);K.push(q[3],q[3],q[3]);N.push(0,1,0)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));return g})();
const grassM=new T.MeshStandardMaterial({vertexColors:true,side:2,roughness:.7,envMapIntensity:.5});grassM.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=WIND+s.vertexShader.replace('#include <begin_vertex>',windV('.09*transformed.y*transformed.y'));s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};grassM.customProgramCacheKey=()=>'grass';
const pebG=(()=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.22*sin(x*3+z*2)+.12*sin(y*5+x);p.setXYZ(i,x*k,y*k*.6,z*k*.8)}g.computeVertexNormals();const c=new Float32Array(p.count*3).fill(1);g.setAttribute('color',new T.BufferAttribute(c,3));return g})();
const chunks=[];let copies=0;
function scatter(geo,mat,list,dist,cast){const m=new Map();for(const e of list){const k=floor((e.x+120)/20)+'_'+floor((e.z+120)/20);m.has(k)||m.set(k,[]);m.get(k).push(e)}const D=new T.Object3D(),C=new T.Color();for(const[k,l]of m){const o=new T.InstancedMesh(geo,mat,l.length),[a,b]=k.split('_').map(Number);l.forEach((e,i)=>{D.position.set(e.x,e.y||0,e.z);D.rotation.set(0,e.a,0);D.scale.set(e.s,e.sy||e.s,e.s);D.updateMatrix();o.setMatrixAt(i,D.matrix);o.setColorAt(i,C.setRGB(...e.c))});o.frustumCulled=false;o.receiveShadow=true;o.castShadow=!!cast;racine.add(o);chunks.push({o,x:a*20-110,z:b*20-110,d:dist});copies+=l.length}}
/* ---- rendu HDR : bloom, rayons de soleil, tons filmiques ---- */
const gl2=R.capabilities.isWebGL2,mk=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});let main,b1,b2,b3,W=1,HH=1;
const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;qs.add(quad);
const pass=(u,f)=>new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t;'+f});
const bright=pass({t:{value:null},px:{value:new T.Vector2()}},'uniform vec2 px;void main(){vec3 c=min(texture2D(t,v+px).rgb,8.)+min(texture2D(t,v-px).rgb,8.)+min(texture2D(t,v+px*vec2(1.,-1.)).rgb,8.)+min(texture2D(t,v+px*vec2(-1.,1.)).rgb,8.);c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.9,l),1.);}');
const blur=pass({t:{value:null},d:{value:new T.Vector2()}},'uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.38).rgb+texture2D(t,v-d*1.38).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}');
const rays=pass({t:{value:null},s:{value:new T.Vector3()}},'uniform vec3 s;void main(){vec2 d=(v-s.xy)/26.;vec2 p=v;vec3 c=vec3(0.);float w=1.;for(int i=0;i<26;i++){p-=d;vec2 q=step(vec2(0.),p)*step(p,vec2(1.));c+=min(texture2D(t,p).rgb,3.)*w*q.x*q.y;w*=.95;}gl_FragColor=vec4(c/26.*s.z,1.);}');
const comp=pass({t:{value:null},b:{value:null},r:{value:null},uTime:U.uTime,ex:{value:.86}},`uniform sampler2D b,r;uniform float uTime,ex;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.42+texture2D(r,v).rgb*vec3(1.,.88,.66)*.85;c*=ex;vec2 q=v-.5;c*=1.-dot(q,q)*.55;c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.1);c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`);
function resize(){const s=R.getDrawingBufferSize(new T.Vector2());W=s.x;HH=s.y;for(const t of[main,b1,b2,b3])t&&t.dispose();main=gl2&&!touch?new T.WebGLMultisampleRenderTarget(W,HH,{type:T.HalfFloatType}):new T.WebGLRenderTarget(W,HH,{type:T.HalfFloatType});const w=max(2,W>>2),h=max(2,HH>>2);b1=mk(w,h);b2=mk(w,h);b3=mk(w,h);mirRT.setSize(max(2,W>>1),max(2,HH>>1));pudU.res.value.set(W,HH)}
const draw=(m,t)=>{quad.material=m;R.setRenderTarget(t);R.render(qs,qc)},sp=new T.Vector3(),fw=new T.Vector3();
// ciel, lumière d'ambiance et mer d'une carte
function ambiance(a,cote){U.uHor.value.set(...a.hor);U.uZen.value.set(...a.zen);U.uHalo.value.set(...a.halo);U.uNua.value=a.nua;U.uSun.value.set(...a.soleil).normalize();U.uMer0.value.set(...a.mer[0]);U.uMer1.value.set(...a.mer[1]);U.uNeige.value=a.neige;U.uBase.value=cote[0];for(let i=0;i<4;i++)U.uCote.value[i].set(...(cote[i+1]||[0,1,0]));scene.fog.color.set(a.brume);scene.fog.density=a.dens;comp.uniforms.ex.value=a.expo;refl.color.set(a.refl);const n=pmrem.fromScene(es,.02,.1,900);scene.environment=n.texture;if(envRT)envRT.dispose();envRT=n}
// neige, sable, pluie, braises : un nuage de points qui suit la caméra
let meteo=null;function temps(o){if(meteo){hideInMirror.splice(hideInMirror.indexOf(meteo),1);scene.remove(meteo);meteo.geometry.dispose();meteo.material.dispose();meteo=null}if(!o)return;const n=touch?o.n>>1:o.n,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=rnd()*40;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
 meteo=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,c:{value:new T.Vector3(...o.c)},v:{value:new T.Vector3(...o.v)},t:{value:o.t},h:{value:pudU.res.value},l:{value:o.long||1}},vertexShader:'uniform float uTime,t,l;uniform vec3 v;uniform vec2 h;varying float a;void main(){vec3 p=position+v*uTime+vec3(sin(uTime*.9+position.y),0.,cos(uTime*.7+position.x))*.5/l;p=mod(p-cameraPosition,40.)-20.;float d=length(p);a=smoothstep(20.,13.,d)*smoothstep(.4,1.6,d);vec4 q=viewMatrix*vec4(p+cameraPosition,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(t*l*h.y/max(.1,-q.z),1.,46.);}',fragmentShader:'uniform vec3 c;uniform float l;varying float a;void main(){vec2 q=gl_PointCoord-.5;q.x*=l;float k=smoothstep(.5,.15,length(q))*a*(l>1.?.35:.85);if(k<.01)discard;gl_FragColor=vec4(c,k);}'}));meteo.frustumCulled=false;scene.add(meteo);hideInMirror.push(meteo)}
const laveM=new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 v;varying vec2 k;void main(){k=uv-.5;vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform sampler2D tNoise;uniform float uTime;varying vec3 v;varying vec2 k;void main(){vec2 p=v.xz;float a=texture2D(tNoise,p*.05+uTime*.006).r,b=texture2D(tNoise,p*.11+vec2(a*.5-uTime*.01,uTime*.008)).g,c=1.-smoothstep(.0,.13,abs(b-.5)),r=length(k)*2.;float h=max(c*.9,smoothstep(.52,.72,a))*(.75+.25*sin(uTime*1.3+a*9.));h=max(h,smoothstep(.8,1.,r)*.55);gl_FragColor=vec4(mix(vec3(.05,.012,.008),mix(vec3(1.7,.16,.02),vec3(3.4,1.15,.18),h),smoothstep(.12,.6,h)),1.);}'});
function lave(l){for(const[x,z,r]of l){const m=new T.Mesh(new T.CircleGeometry(r,48),laveM);m.rotation.x=-PI/2;m.position.set(x,.06,z);racine.add(m)}}
// vide le décor de la carte précédente
function vide(g){for(const c of chunks)c.o.dispose();chunks.length=0;copies=0;if(puddles){hideInMirror.splice(hideInMirror.indexOf(puddles),1);puddles=null}if(racine!==scene){const vus=new Set();racine.traverse(o=>{if(o.geometry&&!vus.has(o.geometry)){vus.add(o.geometry);o.geometry.dispose()}if(o.isInstancedMesh)o.dispose()});scene.remove(racine)}racine=g;scene.add(g)}
const feuilles={};
const X={ambiance,temps,lave,vide,feuillage:(n,k)=>feuilles[n+k]||(feuilles[n+k]=leafMat(n,k)),U,TEX,pbr,track,sea,dome,addPuddles,leafMat,FOL,scatter,tuft,grassM,pebG,resize,hideInMirror,level:touch?1:2,get copies(){return copies},
 render(cam,time,fps){U.uTime.value=time;dome.position.copy(cam.position);const lv=X.level;cam.getWorldDirection(fw);
  const far=lv>1?1:.62;for(const c of chunks){const dx=c.x-cam.position.x,dz=c.z-cam.position.z,d=hypot(dx,dz),up=max(0,cam.position.y-10);c.o.visible=d<c.d*far+up*.8&&(d<26+up||dx*fw.x+dz*fw.z>-16)&&up<34}
  const mirror=lv>1&&puddles&&cam.position.y<26&&cam.position.y>.1;pudU.uM.value=mirror?1:0;R.shadowMap.autoUpdate=true;
  if(mirror){mirCam.projectionMatrix.copy(cam.projectionMatrix);mirCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mirCam.position.copy(cam.position);mirCam.position.y*=-1;fw.y*=-1;mirCam.up.set(0,1,0);mirCam.lookAt(mirCam.position.x+fw.x,mirCam.position.y+fw.y,mirCam.position.z+fw.z);
   const vis=[];for(const o of[...hideInMirror,...chunks.map(c=>c.o)]){vis.push([o,o.visible]);o.visible=false}R.setRenderTarget(mirRT);R.render(scene,mirCam);for(const[o,v]of vis)o.visible=v;R.shadowMap.autoUpdate=false}
  R.setRenderTarget(main);R.render(scene,cam);
  bright.uniforms.t.value=main.texture;bright.uniforms.px.value.set(1/W,1/HH);draw(bright,b1);
  sp.copy(U.uSun.value).multiplyScalar(500).add(cam.position).project(cam);cam.getWorldDirection(fw);const k=clamp(fw.dot(U.uSun.value)*1.6-.35,0,1);rays.uniforms.t.value=b1.texture;rays.uniforms.s.value.set((sp.x+1)/2,(sp.y+1)/2,sp.z<1?k*1.1:0);draw(rays,b3);
  for(let i=0;i<(lv>1?3:2);i++){const s=1+i*1.4;blur.uniforms.t.value=b1.texture;blur.uniforms.d.value.set(s/b1.width,0);draw(blur,b2);blur.uniforms.t.value=b2.texture;blur.uniforms.d.value.set(0,s/b1.height);draw(blur,b1)}
  comp.uniforms.t.value=main.texture;comp.uniforms.b.value=b1.texture;comp.uniforms.r.value=b3.texture;draw(comp,null)}};
return X};
