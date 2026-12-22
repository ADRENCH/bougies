/* Forme d'une bougie inventée. Tout est décrit par quelques nombres ; la section tourne avec la torsion, donc les arêtes suivent les colonnes du maillage. */
(function(G){
const T=Math.PI*2,tri=x=>{x-=Math.floor(x);return 1-Math.abs(2*x-1);};
// h hauteur mm, d largeur mm, b ventre, t évasement, c dôme, s style, n nombre, p profondeur, r torsion, z zigzag, v ondes, w profondeur des ondes
const LIM={h:[50,160],d:[40,100],b:[-50,50],t:[-50,50],c:[0,100],s:[0,5],n:[3,24],p:[0,100],r:[-100,100],z:[0,100],v:[0,14],w:[0,100]},KEYS=Object.keys(LIM);
function sect(s,n,p){ // rayon relatif selon l'angle
 const A=p/100*1.7/n,k=T/n;
 if(!s||!p)return()=>1;
 if(s===1)return a=>1+A*(Math.sqrt(Math.cos(n*a/2)**2+.012)-.65);
 if(s===2)return a=>1+A*.5*Math.cos(n*a);
 if(s===3)return a=>{const u=a-Math.floor(a/k)*k-k/2;return 1+(Math.cos(k/2)/Math.cos(u)-1)*p/100;};
 if(s===4)return a=>1+A*1.15*(tri(a/k)-.5);
 return a=>1+A*(.65-Math.sqrt(Math.cos(n*a/2)**2+.003));
}
function rows(g,nz){ // [z, rayon, torsion]
 const H=g.h,R=[],raw=u=>(1+.9*g.t/100*(u-.5))*(1+.9*g.b/100*(Math.sin(Math.PI*u)-.6)),wv=g.v?g.w/100*Math.min(3.2,H/g.v*.24):0;
 let m=0;for(let i=0;i<=60;i++)m=Math.max(m,raw(i/60));
 const k=(g.d/2-wv)/m,rad=z=>{const u=z/H,e=Math.min(1,z/5,(H-z)/5);return raw(u)*k+wv*Math.cos(T*g.v*u)*Math.max(0,e);};
 const Rt=raw(1)*k,rr=2+g.c/100*(Math.min(Rt*1.05,H*.45)-2),rx=Math.min(Rt*.93,2+g.c/100*(Rt*.93-2)),tw=u=>T*g.r/100*u+(g.z?g.z/100*T/g.n*.85*(tri(u*4)-.5):0);
 R.push([0,rad(0)-.7,0],[.7,rad(.7),tw(.7/H)]);
 const nb=Math.round(nz*.8),nt=nz-nb,z1=H-rr;for(let i=1;i<=nb;i++){const z=.7+(z1-.7)*i/nb;R.push([z,rad(z),tw(z/H)]);}
 for(let i=1;i<=nt;i++){const a=Math.PI/2*i/nt,z=z1+rr*Math.sin(a);R.push([z,rad(z1)-rx*(1-Math.cos(a)),tw(z/H)]);}
 const e=R[R.length-1];for(const f of[.66,.33])R.push([H+.02*(1-f),e[1]*f,e[2]]);return R;
}
function build(g,na,nz){
 const n=g.s?g.n:12,N=n*Math.max(4,Math.round(na/n)),f=sect(g.s,n,g.p),F=new Float32Array(N);let s2=0;for(let j=0;j<N;j++){F[j]=f(T*j/N);s2+=F[j]*F[j];}s2/=N;
 let mx=0;for(const x of F)mx=Math.max(mx,x);const q=1/mx;s2*=q*q; // la largeur demandée reste la largeur réelle
 const Z=rows(g,nz),M=Z.length,P=new Float32Array((M*N+2)*3),K=new Float32Array((M*N+2)*3),I=new Uint32Array((M*N)*6);let o=0,vol=0;
 for(let i=0;i<M;i++){const[z,r,t]=Z[i];for(let j=0;j<N;j++){const a=T*j/N+t,x=r*F[j]*q;P[o++]=x*Math.cos(a);P[o++]=x*Math.sin(a);P[o++]=z;}if(i)vol+=Math.PI*s2*(r*r+Z[i-1][1]**2)/2*(z-Z[i-1][0]);}
 P[o+2]=0;P[o+5]=g.h+.03;const B=M*N,C=B+1;
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=(i*N+j)*3,b=(i*N+(j+1)%N)*3,c=(i*N+(j+N-1)%N)*3,u=(Math.min(M-1,i+1)*N+j)*3,d=(Math.max(0,i-1)*N+j)*3;
  const x1=P[b]-P[c],y1=P[b+1]-P[c+1],z1=P[b+2]-P[c+2],x2=P[u]-P[d],y2=P[u+1]-P[d+1],z2=P[u+2]-P[d+2];let x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2,l=Math.hypot(x,y,z)||1;K[a]=x/l;K[a+1]=y/l;K[a+2]=z/l;}
 K[B*3+2]=-1;K[C*3+2]=1;let w=0;
 for(let j=0;j<N;j++){const k=(j+1)%N;I[w++]=B;I[w++]=k;I[w++]=j;I[w++]=C;I[w++]=(M-1)*N+j;I[w++]=(M-1)*N+k;}
 for(let i=0;i<M-1;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N,c=a+N,d=b+N;I[w++]=a;I[w++]=b;I[w++]=d;I[w++]=a;I[w++]=d;I[w++]=c;}
 return{P,K,I:I.subarray(0,w),N,M,vol};
}
/* Démoulage : part de surface qui accroche, pour un moule en k pièces qui s'ouvrent vers l'extérieur (0 = tube d'une pièce, la bougie sort par sa base). */
function grip(m,k){const{P,K,N,M}=m,dirs=k?[0,.25,.5,.75]:[0];let best=1;
 for(const o of dirs){let bad=0,tot=0;for(let i=1;i<M-2;i++)for(let j=0;j<N;j++){const a=(i*N+j)*3,r=Math.hypot(P[a],P[a+1])*(P[Math.min(i+1,M-1)*N*3+2]-P[(i-1)*N*3+2]);if(r<=0)continue;tot+=r;let q;
   if(!k)q=K[a+2]+.004;else{const s=T/k,h=Math.atan2(P[a+1],P[a]),c=Math.round(h/s-o)+o;q=K[a]*Math.cos(c*s)+K[a+1]*Math.sin(c*s);}if(q<-.03)bad+=r;}best=Math.min(best,bad/tot);if(best<.002)break;}
 return best;}
function pieces(g){const m=build(g,96,34);if(grip(m,0)<.002)return 1;if(grip(m,2)<.006)return 2;if(grip(m,4)<.003)return 4;return 9;}
/* Si la forme demandée ne peut pas sortir d'un moule imprimé, on adoucit le relief juste assez. */
function sage(g){let e={...g},n=pieces(e);if(n<9)return{g:e,n,k:1};let a=0,b=1;for(let i=0;i<6;i++){const k=(a+b)/2;e={...g,p:g.p*k,z:g.z*k};if(pieces(e)<9)a=k;else b=k;}e={...g,p:g.p*a,z:g.z*a};return{g:e,n:pieces(e),k:a};}
const pad=x=>x.toString(36).padStart(2,'0'),code=(g,x)=>'1'+KEYS.map(k=>pad(Math.round(g[k])-LIM[k][0])).join('')+x.map(v=>pad(v+1)).join('');
const lire=s=>{if(!/^1[0-9a-z]{30}$/.test(s))return null;const v=s.slice(1).match(/../g).map(x=>parseInt(x,36)),g={};KEYS.forEach((k,i)=>{g[k]=Math.min(LIM[k][1],v[i]+LIM[k][0]);});return{g,x:v.slice(12).map(q=>q-1)};};
function stl(g){const m=build(g,480,300),n=m.I.length/3,b=new ArrayBuffer(84+n*50),d=new DataView(b);d.setUint32(80,n,true);let o=84;for(let i=0;i<n;i++){o+=12;for(let j=0;j<3;j++){const v=m.I[i*3+j]*3;for(let c=0;c<3;c++){d.setFloat32(o,m.P[v+c],true);o+=4;}}o+=2;}return b;}
G.Forme={LIM,KEYS,sect,build,pieces,sage,code,lire,stl};
})(typeof window==='undefined'?globalThis:window);
