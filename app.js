(()=>{'use strict';
const {couleurs:COUL,parfums:PARF,depart:DEP,modeles:MOD,simples:SIMPLES}=window.DONNEES;
const $=i=>document.getElementById(i),root=document.documentElement,F=window.Forme,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,BASE=location.origin+location.pathname;
const R=(a,b)=>a+Math.random()*(b-a),Ri=(a,b)=>Math.round(R(a,b)),pick=a=>a[Math.floor(Math.random()*a.length)];
const ORDER=[...SIMPLES,...MOD.map(m=>m.k).filter(k=>!SIMPLES.includes(k))],mod=k=>MOD.find(m=>m.k===k),iC=n=>COUL.findIndex(c=>c[0]===n);
const STY=['Lisse','Côtes','Vagues','Facettes','Étoile','Pétales'];
const NOMS=['Brume','Dune','Aurore','Plume','Écume','Lune','Rosée','Braise','Neige','Ombre','Vague','Perle','Fleur','Nuit','Étincelle','Sirène','Pluie','Soie','Forêt','Comète'];
const ADJ=['douce','dansante','secrète','sauvage','dorée','timide','rêveuse','légère','lointaine','tranquille','gourmande','étoilée','frileuse','joyeuse','malicieuse','immobile','bleutée','fragile','curieuse','ancienne'];
const nomme=()=>pick(NOMS)+' '+pick(ADJ);

/* ---------- état */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let st={m:null,g:{h:100,d:62,b:16,t:-8,c:22,s:1,n:14,p:75,r:22,z:0,v:0,w:0},c:4,c2:-1,p:0,nom:'Dune douce'};
let eff=F.sage(st.g),list=[],note='',hist=[],tab='forme',recu=false;
try{
  const o=JSON.parse(localStorage.getItem('bougies-v2'));
  if(o){list=(o.list||[]).filter(i=>i.q>0&&(i.g||mod(i.m)));note=String(o.note||'');if(o.st&&o.st.g)st={...st,...o.st};}
  else{const a=JSON.parse(localStorage.getItem('bougies-v1'));
    if(a&&a.list)list=a.list.filter(i=>mod(i.k)).map(i=>({m:i.k,g:null,c:Math.max(0,iC(i.c)),c2:-1,p:Math.max(0,PARF.indexOf(i.p)),nom:mod(i.k).nom,q:i.q,img:'img/'+i.k+'.webp'}));}
}catch(e){}
const borne=i=>{i.c=clamp(i.c,0,COUL.length-1);i.c2=clamp(i.c2,-1,COUL.length-1);i.p=clamp(i.p,0,PARF.length-1);return i;};
list.forEach(borne);borne(st);
const save=()=>{try{localStorage.setItem('bougies-v2',JSON.stringify({list,note,st}));}catch(e){}};
const push=()=>{hist.push(JSON.parse(JSON.stringify(st)));if(hist.length>40)hist.shift();$('undo').disabled=false;};
function modele(k){st={...st,m:k,c:iC(DEP[k]),c2:-1,nom:mod(k).nom};tab='couleur';}
function lireHash(){
  let h='';try{h=decodeURIComponent(location.hash.slice(1));}catch(e){}
  const [cd,nm]=h.split('~'),o=F.lire(cd||'');
  if(o){st=borne({m:null,g:o.g,c:o.x[0],c2:o.x[1],p:o.x[2],nom:(nm||nomme()).slice(0,32)});recu=true;tab='forme';return true;}
  const k=h.replace(/-/g,'_');if(mod(k)){modele(k);return true;}
  return false;
}
const lien=i=>BASE+'#'+F.code(i.g,[i.c,i.c2,i.p])+'~'+encodeURIComponent(i.nom);

/* ---------- hasard dirigé : des familles qui donnent toujours quelque chose de joli */
function hasard(){
  const g={h:Ri(65,145),d:Ri(48,88),b:Ri(-34,44),t:Ri(-34,16),c:Math.random()<.55?Ri(0,25):Ri(45,100),s:0,n:12,p:0,r:0,z:0,v:0,w:0},f=Math.random();
  if(f<.24){g.s=1;g.n=Ri(8,24);g.p=Ri(60,100);g.r=Math.random()<.35?0:Ri(-55,55);}
  else if(f<.42){g.s=2;g.n=Ri(5,12);g.p=Ri(55,100);g.r=Ri(-75,75);if(Math.random()<.3)g.z=Ri(30,80);}
  else if(f<.56){g.s=3;g.n=Ri(4,9);g.p=100;g.r=Ri(-30,30);g.c=Ri(0,20);}
  else if(f<.7){g.s=4;g.n=Ri(5,16);g.p=Ri(60,100);if(Math.random()<.6)g.z=Ri(45,100);else g.r=Ri(-45,45);}
  else if(f<.84){g.s=5;g.n=Ri(4,10);g.p=Ri(60,100);g.r=Ri(-60,60);}
  else{g.v=Ri(4,12);g.w=Ri(55,100);if(Math.random()<.4){g.s=2;g.n=Ri(4,8);g.p=Ri(25,55);g.r=Ri(-40,40);}}
  if(g.h/g.d>2.4)g.d=Math.round(g.h/2.4);
  const c=Ri(0,COUL.length-1);let c2=-1;
  if(Math.random()<.38)do c2=Ri(0,COUL.length-1);while(c2===c&&COUL.length>1);
  return{m:null,g,c,c2,p:st.p,nom:nomme()};
}

/* ---------- 3D */
let D3=null;
try{D3=scene3d();}
catch(e){console.error(e);$('cv').hidden=true;$('still').hidden=false;$('fire').hidden=true;root.classList.remove('intro','lit');}

function scene3d(){
const cv=$('cv'),W=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
W.setPixelRatio(Math.min(devicePixelRatio,2));W.outputEncoding=THREE.sRGBEncoding;W.shadowMap.enabled=true;W.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,10,4000),piv=new THREE.Group();S.add(piv);
const hemi=new THREE.HemisphereLight(0xffffff,0xd8c4bc,.5),key=new THREE.DirectionalLight(0xfff4e8,.62),rim=new THREE.DirectionalLight(0xe8ecff,.2);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.5;S.add(hemi,key,key.target,rim);
const U={lit:{value:0},t:{value:0},w:{value:[new THREE.Vector3(),new THREE.Vector3(0,0,-9999)]},s:{value:30},b:{value:new THREE.Color()},g:{value:0},h:{value:100}};
const wax=new THREE.MeshStandardMaterial({roughness:.55});
wax.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uL:U.lit,uW:U.w,uS:U.s,uB:U.b,uG:U.g,uH:U.h});
  s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader='varying vec3 vP;uniform float uL,uS,uG,uH;uniform vec3 uW[2],uB;\n'+s.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,uB,uG*smoothstep(.12,.88,vP.z/uH));')
    .replace('#include <emissivemap_fragment>','float lueur=exp(-distance(vP,uW[0])/uS)+exp(-distance(vP,uW[1])/uS);\ntotalEmissiveRadiance+=uL*lueur*mix(diffuseColor.rgb,vec3(1.),.12)*vec3(1.5,.8,.38);');
};
const tex=(a,b)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,a);g.addColorStop(.35,b);g.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);};
const gr=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.ShadowMaterial({opacity:.2,color:0x3a1c30}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;S.add(gr);
const pool=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex('rgba(255,190,110,.5)','rgba(255,160,80,.2)'),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));pool.rotation.x=-Math.PI/2;pool.position.y=.3;S.add(pool);
const fm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,l:U.lit},
  vertexShader:'varying vec2 u;void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);c.xyz+=vec3(1.,0.,0.)*position.x+up*position.y;gl_Position=projectionMatrix*c;}',
  fragmentShader:'varying vec2 u;uniform float t,l;void main(){float y=u.y,x=(u.x-.5)*2.;x+=(sin(t*5.+y*4.)*.10+sin(t*11.)*.05)*y*y;float h=.93+.05*sin(t*7.3);y/=h;float w=.62*pow(max(y,0.),.42)*pow(max(1.-y,0.),.72)*1.35;float d=abs(x)/max(w,.001);float a=smoothstep(1.,.62,d)*step(y,1.);vec3 c=mix(vec3(1.,.62,.2),vec3(1.,.95,.78),smoothstep(.95,.2,d)*smoothstep(.02,.35,y));c=mix(vec3(.35,.45,1.),c,smoothstep(0.,.22,y));gl_FragColor=vec4(c,a*l*mix(.55,1.,smoothstep(0.,.3,y)));}'});
const fg=new THREE.PlaneGeometry(11,24);fg.translate(0,12,0);
const wg=new THREE.CylinderGeometry(.8,.8,10,10),wm=new THREE.MeshStandardMaterial({color:0xefe6da,roughness:.9});
const halo=new THREE.SpriteMaterial({map:tex('rgba(255,214,150,.55)','rgba(255,170,90,.16)'),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
const wk=[0,1].map(()=>{const a=new THREE.Mesh(wg,wm),b=new THREE.Mesh(fg,fm),c=new THREE.Sprite(halo);a.castShadow=true;b.renderOrder=3;b.frustumCulled=false;c.scale.setScalar(74);c.renderOrder=2;piv.add(a,b,c);return[a,b,c];});
const mesh=new THREE.Mesh(new THREE.BufferGeometry(),wax);mesh.rotation.x=-Math.PI/2;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;piv.add(mesh);
let goal=[60,60,100],lit=false,rot=-.45,tilt=.16,vel=0,touched=false,on=true,need=true,morph=null,shown=null,mixTo=0,teinteOk=false;
const seen=[60,60,100],files={},cache={},ca=new THREE.Color(),cb=new THREE.Color();

function wicks(a){wk.forEach((o,i)=>{const w=a[i];o[0].visible=!!w;if(!w){U.w.value[i].set(0,0,-9999);return;}
  U.w.value[i].set(w[0],w[1],w[2]);o[0].position.set(w[0],w[2]+3.5,-w[1]);o[1].position.set(w[0],w[2]+4,-w[1]);o[2].position.set(w[0],w[2]+15,-w[1]);});}
function put(g){if(!mesh.geometry.userData.keep)mesh.geometry.dispose();mesh.geometry=g;}
function geo(P,K,I){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(K,3,K instanceof Int8Array));g.setIndex(new THREE.BufferAttribute(I,1));return g;}
function lamp(H){U.s.value=clamp(H*.26,14,34);U.h.value=H;const r=H*1.3+60;key.position.set(-r*.8,r*1.25,r*.9);key.target.position.set(0,H*.4,0);rim.position.set(r,r*.5,-r*.7);
  const c=key.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=r*4;c.updateProjectionMatrix();pool.scale.setScalar(H*.9+90);}
function paint(g){const m=F.build(g,264,104);put(geo(m.P,m.K,m.I));wicks([[0,0,g.h]]);lamp(g.h);shown=g;need=true;}
function forme(g,anim){goal=[g.d,g.d,g.h];if(!anim||calm||!shown){morph=null;paint(g);return;}morph={a:{...shown},b:{...g},t:0};need=true;}
const grab=k=>files[k]||(files[k]=fetch('m/'+k+'.bin').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();}).catch(e=>{delete files[k];throw e;}));
function charge(k,ok){const d=mod(k);return grab(k).then(b=>{if(!ok())return;morph=null;shown=null;let g=cache[k];
  if(!g){const q=new Uint16Array(b,0,d.nv*3),p=new Float32Array(d.nv*3);for(let i=0;i<p.length;i++){const a=i%3;p[i]=d.lo[a]+q[i]/65535*(d.hi[a]-d.lo[a]);}
    g=cache[k]=geo(p,new Int8Array(b,d.nv*6+d.ni*2,d.nv*3),new Uint16Array(b,d.nv*6,d.ni));g.userData.keep=1;}
  rot=-.45;tilt=.16;vel=0;touched=false;put(g);wicks(d.wicks);goal=[...d.dims];lamp(d.dims[2]);need=true;});}
function teinte(a,b){ca.set(a).convertSRGBToLinear();if(b)cb.set(b).convertSRGBToLinear();if(b&&!mixTo&&U.g.value<.01)U.b.value.copy(cb);mixTo=b?1:0;
  if(!teinteOk||calm){wax.color.copy(ca);U.b.value.copy(b?cb:ca);U.g.value=mixTo;teinteOk=true;}need=true;}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(w&&h){W.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();need=true;}}
const T13=Math.tan(13*Math.PI/180);
function shot(z=1){piv.rotation.y=rot;const s=seen,H=s[2],rad=Math.hypot(s[0],s[1])/2*(Math.abs(s[0]-s[1])<1?.72:1);
  const D=Math.max((H+34)*.5/T13*1.42,(rad+4)/T13/cam.aspect*1.2)+rad*.6,cy=(H+16)*.5;cam.zoom=z;cam.updateProjectionMatrix();
  cam.position.set(0,cy+Math.sin(tilt)*D,Math.cos(tilt)*D);cam.lookAt(0,cy,0);W.render(S,cam);}
function lumiere(l){const dk=root.classList.contains('intro')?Math.max(l,.72):l;hemi.intensity=.5-.42*dk;key.intensity=.62-.52*dk;rim.intensity=.2-.12*l;
  const fl=.93+.05*Math.sin(U.t.value*9)+.03*Math.sin(U.t.value*23);halo.opacity=l*fl;pool.material.opacity=l*fl*.8;pool.visible=l>.01;
  wk.forEach(o=>{o[1].visible=o[2].visible=o[0].visible&&l>.01;});gr.material.opacity=.2*(1-l*.4);}
const ecart=(a,b)=>Math.abs(a.r-b.r)+Math.abs(a.g-b.g)+Math.abs(a.b-b.b);
let last=0;
function frame(ms){
  const dt=Math.min(.05,Math.max(0,(ms-last)/1000));last=ms;const g=lit?1:0;
  if(Math.abs(U.lit.value-g)>.003){U.lit.value=calm?g:U.lit.value+(g-U.lit.value)*Math.min(1,dt*4);need=true;}else U.lit.value=g;
  const l=U.lit.value;if(l>0&&!calm){U.t.value+=dt;need=true;}
  if(!touched&&!calm){rot+=dt*.22;need=true;}
  if(Math.abs(vel)>.0005){rot+=vel;vel*=.93;need=true;}
  if(morph){ // passage en douceur d'une forme à l'autre ; le relief s'efface quand le nombre de côtes change
    morph.t=Math.min(1,morph.t+dt/.7);const{a,b}=morph,x=morph.t,e=x*x*(3-2*x),o={},f=x<.5,k=f?1-2*x:2*x-1;
    for(const q of F.KEYS)o[q]=a[q]+(b[q]-a[q])*e;
    o.s=b.s;o.n=b.n;o.v=b.v;
    if(a.s!==b.s||a.n!==b.n){o.s=f?a.s:b.s;o.n=f?a.n:b.n;o.p=(f?a.p:b.p)*k;o.z=(f?a.z:b.z)*k;}
    if(a.v!==b.v){o.v=f?a.v:b.v;o.w=(f?a.w:b.w)*k;}
    rot+=dt*3.2*(1-e);if(x>=1){morph=null;paint(b);}else paint(o);
  }
  for(let i=0;i<3;i++){const d=goal[i]-seen[i];if(Math.abs(d)>.05){seen[i]+=calm?d:d*Math.min(1,dt*6);need=true;}else seen[i]=goal[i];}
  const k=Math.min(1,dt*7);
  if(ecart(wax.color,ca)>.002){wax.color.lerp(ca,k);need=true;}
  if(Math.abs(U.g.value-mixTo)>.002){U.g.value+=(mixTo-U.g.value)*k;need=true;}
  if(mixTo&&ecart(U.b.value,cb)>.002){U.b.value.lerp(cb,k);need=true;}
  if(!need)return;need=false;lumiere(l);shot();
}
function photo(bg){ // vignette pour la liste
  const r0=rot,t0=tilt,l0=U.lit.value;if(morph){const b=morph.b;morph=null;paint(b);}
  wax.color.copy(ca);U.g.value=mixTo;if(mixTo)U.b.value.copy(cb);for(let i=0;i<3;i++)seen[i]=goal[i];
  rot=-.45;tilt=.16;U.lit.value=0;W.setPixelRatio(1);W.setSize(180,225,false);cam.aspect=.8;cam.updateProjectionMatrix();lumiere(0);shot(1.28);
  const c=document.createElement('canvas');c.width=180;c.height=225;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,180,225);x.drawImage(W.domElement,0,0);const u=c.toDataURL('image/jpeg',.82);
  rot=r0;tilt=t0;U.lit.value=l0;W.setPixelRatio(Math.min(devicePixelRatio,2));size();lumiere(l0);shot();return u;
}
let px=0,py=0,down=false;
cv.addEventListener('pointerdown',e=>{down=touched=true;vel=0;px=e.clientX;py=e.clientY;try{cv.setPointerCapture(e.pointerId);}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;vel=dx*.009;rot+=vel;tilt=clamp(tilt+dy*.005,.02,1.1);need=true;});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,()=>{down=false;});
const ro=new ResizeObserver(size);ro.observe(cv);size();
W.setAnimationLoop(ms=>{if(on&&!document.hidden&&!window.STOP)frame(ms);});
window.STEP=(ms,o)=>{if(o&&'rot'in o){rot=o.rot;touched=true;}need=true;frame(ms);};
return{forme,charge,teinte,photo,cv,lum:v=>{lit=v;need=true;},redraw:()=>{need=true;},pause:v=>{on=!v;need=true;}};
}

/* ---------- affichage */
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*t+parseInt(b.substr(i,2),16)*(1-t)).toString(16).padStart(2,'0')).join('');
const fond=c=>mix(COUL[c][1],'#fffaf7',.36);
let want=0;
function show(anim){
  const c=COUL[st.c][1],c2=st.c2>=0?COUL[st.c2][1]:null,night=mix(c,'#1b121c',.09);
  root.style.setProperty('--day',fond(st.c));root.style.setProperty('--night',night);
  document.querySelector('meta[name=theme-color]').content=root.classList.contains('lit')?night:fond(st.c);
  if(D3)D3.teinte(c,c2);const id=++want;
  if(st.m){const im='img/'+st.m+'.webp';$('still').src=im;
    if(D3)D3.charge(st.m,()=>id===want).then(()=>{if(id===want){D3.cv.hidden=false;$('still').hidden=true;}}).catch(()=>{if(id===want){D3.cv.hidden=true;$('still').hidden=false;}});}
  else{eff=F.sage(st.g);if(D3){D3.cv.hidden=false;$('still').hidden=true;D3.forme(eff.g,anim);}}
  $('nom').value=st.nom;$('nom').readOnly=!!st.m;info();
}
const cire=()=>st.m?mod(st.m).cire:Math.max(5,Math.round(F.build(eff.g,96,40).vol*.9/5000)*5);
function info(){const h=st.m?mod(st.m).dims[2]:st.g.h;$('inf').textContent=(h/10).toLocaleString('fr',{maximumFractionDigits:1})+' cm, '+cire()+' g de cire';$('add').textContent='Ajouter à ma liste';}
const PCT=v=>Math.round(v)+' %',CM=v=>(v/10).toLocaleString('fr',{minimumFractionDigits:1})+' cm';
const SL={h:['Hauteur',CM],d:['Largeur',CM],b:['Silhouette',v=>v<-4?'fine':v>4?'ronde':'droite'],t:['Haut',v=>v<-4?'étroit':v>4?'large':'égal'],c:['Sommet',v=>v<12?'plat':v>70?'dôme':'arrondi'],
  n:['Nombre',v=>Math.round(v)],p:['Profondeur',PCT],r:['Torsion',v=>Math.round(v*3.6)+'°'],z:['Zigzag',PCT],v:['Anneaux',v=>Math.round(v)||'aucun'],w:['Relief',PCT]};
const part=k=>{const[lo,hi]=F.LIM[k];return(st.g[k]-lo)/(hi-lo)*100+'%';};
const sl=k=>`<label class="sl"><b>${SL[k][0]}</b><input type="range" data-k="${k}" min="${F.LIM[k][0]}" max="${F.LIM[k][1]}" step="1" value="${st.g[k]}" style="--f:${part(k)}"><output>${SL[k][1](st.g[k])}</output></label>`;
const ICO=STY.map((_,s)=>{const f=F.sect(s,[3,10,7,6,7,6][s],100),p=[];for(let i=0;i<=180;i++){const a=i/180*Math.PI*2,r=34*f(a);p.push((50+r*Math.cos(a-Math.PI/2)).toFixed(1)+' '+(50+r*Math.sin(a-Math.PI/2)).toFixed(1));}return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M${p.join('L')}Z"/></svg>`;});
const PC={1:'un tube d\'une pièce avec un poussoir',2:'2 coquilles',4:'4 quartiers',9:'silicone'};
const fab=()=>`<div class="fab"><b>Pour la fabriquer</b><br>Moule conseillé : ${PC[eff.n]}.<button class="go alt" data-a="stl">Télécharger la forme (STL)</button></div>`;
const swatch=w=>COUL.map((k,i)=>`<button data-i="${i}" aria-label="${esc(k[0])}" aria-pressed="${st[w]===i}" style="--c:${k[1]}"><i></i></button>`).join('');
function pan(){
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===tab));
  const c=$('ct');let h;
  if(st.m&&(tab==='forme'||tab==='relief'))h='<p class="hint">Ce modèle a une forme fixe : tu peux choisir sa couleur et son parfum. Pour tout régler, invente la tienne.</p><button class="go alt" data-a="inv">Inventer la mienne</button>';
  else if(tab==='forme')h=(recu?fab():'')+['h','d','b','t','c'].map(sl).join('');
  else if(tab==='relief')h=`<div class="st">${STY.map((s,i)=>`<button data-s="${i}" aria-pressed="${st.g.s===i}">${ICO[i]}${s}</button>`).join('')}</div>`+(st.g.s?['n','p','r','z'].map(sl).join(''):'')+sl('v')+(st.g.v?sl('w'):'')+`<p class="hint" id="lim" ${eff.k<.97?'':'hidden'}>Le relief est au maximum : au-delà, la bougie ne sortirait plus de son moule.</p>`;
  else if(tab==='couleur')h=`<p class="lab">Cire <span>${esc(COUL[st.c][0])}</span></p><div class="sw" data-w="c">${swatch('c')}</div><p class="lab">Dégradé vers le haut <span>${st.c2<0?'aucun':esc(COUL[st.c2][0])}</span></p><div class="sw" data-w="c2"><button class="no" data-i="-1" aria-label="Sans dégradé" aria-pressed="${st.c2<0}"><i></i></button>${swatch('c2')}</div>`;
  else h=`<div class="ch" style="padding-top:4px">${PARF.map((p,i)=>`<button data-p="${i}" aria-pressed="${st.p===i}">${esc(p)}</button>`).join('')}</div>`;
  const y=c.dataset.t===tab?c.scrollTop:0;c.innerHTML=h;c.scrollTop=y;c.dataset.t=tab;
}
const all=a=>{show(a);pan();save();};

/* ---------- réglages */
let drag=false,busy=false;
$('ct').addEventListener('input',e=>{const i=e.target;if(i.type!=='range')return;const k=i.dataset.k;if(!drag){push();drag=true;}
  st.g[k]=+i.value;i.style.setProperty('--f',part(k));i.nextElementSibling.textContent=SL[k][1](st.g[k]);
  if(!busy){busy=true;requestAnimationFrame(()=>{busy=false;show(false);const l=$('lim');if(l)l.hidden=eff.k>=.97;});}});
$('ct').addEventListener('change',e=>{if(e.target.type!=='range')return;drag=false;if(e.target.dataset.k==='v'){if(st.g.v&&!st.g.w)st.g.w=70;all(false);}save();});
$('ct').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.a==='inv'){push();st=hasard();tab='forme';all(true);return;}
  if(d.a==='stl'){const u=URL.createObjectURL(new Blob([F.stl(eff.g)],{type:'model/stl'})),a=document.createElement('a');a.href=u;a.download=(st.nom.normalize('NFD').replace(/[^\w -]/g,'').trim().replace(/ +/g,'_')||'bougie')+'.stl';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return;}
  push();
  if('s'in d){st.g.s=+d.s;if(st.g.s&&!st.g.p)st.g.p=75;all(true);}
  else if('p'in d){st.p=+d.p;all(false);}
  else if('i'in d){st[b.parentNode.dataset.w]=+d.i;if(st.c2===st.c)st.c2=-1;all(false);}});
document.querySelector('.tabs').onclick=e=>{const b=e.target.closest('button');if(b){tab=b.dataset.t;pan();}};
$('rnd').onclick=()=>{push();recu=false;st=hasard();if(tab==='parfum')tab='forme';if(location.hash)history.replaceState(null,'',location.pathname);all(true);};
$('undo').onclick=()=>{if(!hist.length)return;const w=st.m;st=hist.pop();$('undo').disabled=!hist.length;all(!w&&!st.m);};
$('nom').onchange=e=>{st.nom=e.target.value.trim().slice(0,32)||nomme();e.target.value=st.nom;save();};
$('nom').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
const lum=v=>{root.classList.toggle('lit',v);$('fire').setAttribute('aria-pressed',v);$('fire').setAttribute('aria-label',v?'Souffler la bougie':'Allumer la bougie');if(D3)D3.lum(v);document.querySelector('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue(v?'--night':'--day').trim();};
$('fire').onclick=()=>lum(!root.classList.contains('lit'));

/* ---------- ouverture : au premier scan il fait nuit, on allume la bougie */
let going=false;
const entre=()=>{if(!root.classList.contains('intro'))return;root.classList.remove('intro');root.classList.add('rise');$('cv').removeAttribute('tabindex');try{localStorage.setItem('bougies-vu','1');}catch(e){}if(D3)D3.redraw();};
$('cv').addEventListener('click',()=>{if(!root.classList.contains('intro')||going)return;going=true;lum(true);$('hint').textContent='\u00a0';setTimeout(entre,calm?300:2100);});
if(root.classList.contains('intro')){$('cv').tabIndex=0;$('cv').onkeydown=e=>{if(e.key==='Enter')$('cv').click();};}
$('skip').onclick=()=>{entre();if($('fire').getAttribute('aria-pressed')!=='true')lum(false);};

/* ---------- modèles et liste */
$('gr').innerHTML=ORDER.map(k=>`<button class="c" data-k="${k}"><img src="img/${k}.webp" alt="" loading="lazy" width="640" height="800"><b>${esc(mod(k).nom)}</b></button>`).join('');
let back=null;
const open=(s,b)=>{back=b;$(s).hidden=false;$(s).scrollTop=0;if(D3)D3.pause(true);$(s).querySelector('[data-x]').focus({preventScroll:true});};
const close=()=>{for(const s of['sM','sL'])$(s).hidden=true;if(D3)D3.pause(false);if(back){back.focus({preventScroll:true});back=null;}};
$('bM').onclick=()=>open('sM',$('bM'));$('bL').onclick=()=>open('sL',$('bL'));
document.addEventListener('click',e=>{if(e.target.closest('[data-x]'))close();});document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
$('gr').onclick=e=>{const b=e.target.closest('.c');if(!b)return;push();recu=false;modele(b.dataset.k);close();all(false);};
const ligne=i=>COUL[i.c][0].toLowerCase()+(i.c2>=0?' vers '+COUL[i.c2][0].toLowerCase():'')+', '+(i.p?'parfum '+PARF[i.p].toLowerCase():'sans parfum');
const texte=()=>['Mes bougies :',...list.map(i=>`- ${i.q} × ${i.nom}, ${ligne(i)}`+(i.g?'\n  '+lien(i):'')),...(note.trim()?['',note.trim()]:[])].join('\n');
const maj=()=>{$('wa').href='https://wa.me/?text='+encodeURIComponent(texte());$('raw').value=texte();};
function liste(){const n=list.reduce((a,i)=>a+i.q,0);$('cnt').hidden=!n;$('cnt').textContent=n;$('empty').hidden=n>0;$('after').hidden=!n;
  $('ul').innerHTML=list.map((i,x)=>`<li><button class="o" data-o="${x}" aria-label="Revoir ${esc(i.nom)}"><img src="${esc(i.img)}" alt=""></button><div><h3>${esc(i.nom)}</h3><p>${esc(ligne(i))}</p></div><div class="q"><button data-n="${x}" data-d="-1" aria-label="En enlever une">−</button><span>${i.q}</span><button data-n="${x}" data-d="1" aria-label="En ajouter une">+</button></div></li>`).join('');
  $('said').textContent='';$('raw').hidden=true;maj();save();}
const cle=i=>JSON.stringify([i.m,i.g,i.c,i.c2,i.p,i.nom]);
$('add').onclick=()=>{const g=st.m?null:{...eff.g};if(g)for(const k of F.KEYS)g[k]=Math.round(g[k]);
  const it={m:st.m,g,c:st.c,c2:st.c2,p:st.p,nom:st.nom,q:1},same=list.find(i=>cle(i)===cle(it));
  if(same)same.q++;else{it.img=D3&&!D3.cv.hidden?D3.photo(fond(st.c)):'img/'+(st.m||'ondes')+'.webp';list.push(it);}
  liste();$('add').textContent='C\'est dans ta liste';};
$('ul').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if('o'in b.dataset){const i=list[+b.dataset.o];push();st={m:i.m,g:i.g?{...i.g}:st.g,c:i.c,c2:i.c2,p:i.p,nom:i.nom};tab=i.m?'couleur':'forme';close();all(false);return;}
  const x=+b.dataset.n;list[x].q+=+b.dataset.d;if(list[x].q<1)list.splice(x,1);liste();};
$('note').value=note;$('note').oninput=e=>{note=e.target.value;maj();save();};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(texte());$('said').textContent='Liste copiée. Colle-la dans un message.';}catch(e){$('raw').hidden=false;$('raw').select();$('said').textContent='Copie le texte ci-dessous et colle-le dans un message.';}};
addEventListener('hashchange',()=>{if(lireHash())all(false);});
lireHash();all(false);liste();
})();
