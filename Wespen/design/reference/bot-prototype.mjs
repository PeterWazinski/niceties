// Wegwerf-Prototyp zum Implementationsplan (Vorversuch Bots, 2026-12-24): vergleicht Bot-Verfahren im Grundspiel mit
// 4 Spielern. Gehört nicht zum Spiel und wird nicht weitergepflegt; Phase 7 baut die Bots und den Simulator neu.
// Aufruf: node bot-prototype.mjs <seed> <vier Verfahren> <Durchgänge>, z. B. node bot-prototype.mjs 2 anf,mc30,mc300,mc1000 400
// rnd = zufällig, anf = Heuristik mit 25 % Zufallszügen, heu = Heuristik, mcN = Monte-Carlo mit N Simulationen und
// heuristischen Rollouts, mrN = dasselbe mit zufälligen Rollouts. "z" ist der gepaarte z-Wert gegenüber der nächsten Zeile.
let a=Number(process.argv[2]||1)>>>0;const R=()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};const I=n=>Math.floor(R()*n);
const W=new Uint8Array(105);for(let n=1;n<105;n++)W[n]=n==55?7:n%11==0?5:n%10==0?3:n%5==0?2:1;
const shuf=x=>{for(let i=x.length-1;i>0;i--){const j=I(i+1);[x[i],x[j]]=[x[j],x[i]]}return x};
// Tisch: end[4], len[4], sum[4]
const minRow=T=>{let b=0;for(let r=1;r<4;r++)if(T.s[r]<T.s[b])b=r;return b};
function put(T,c){let r=-1,e=-1;for(let i=0;i<4;i++)if(T.e[i]<c&&T.e[i]>e){e=T.e[i];r=i}
 let p=0;if(r<0){r=minRow(T);p=T.s[r];T.l[r]=0;T.s[r]=0}else if(T.l[r]==5){p=T.s[r];T.l[r]=0;T.s[r]=0}
 T.e[r]=c;T.l[r]++;T.s[r]+=W[c];return p}
const cp=T=>({e:T.e.slice(),l:T.l.slice(),s:T.s.slice()});
function cost(T,c){let r=-1,e=-1;for(let i=0;i<4;i++)if(T.e[i]<c&&T.e[i]>e){e=T.e[i];r=i}
 if(r<0)return T.s[minRow(T)]+.5;const gap=c-e-1,free=5-T.l[r];if(free==0)return T.s[r]+1;
 const lam=gap*.33;/* erwartete Fremdkarten dazwischen */ return T.s[r]*Math.max(0,Math.min(1,(lam-free+1)/3))+gap*.02}
const heur=(T,h)=>{let b=0,bc=1e9;for(let i=0;i<h.length;i++){const k=cost(T,h[i]);if(k<bc){bc=k;b=i}}return b};
const EPS=.15;const quick=(T,h)=>R()<EPS?I(h.length):heur(T,h);
function turn(T,cs,pen){const o=[0,1,2,3].sort((x,y)=>cs[x]-cs[y]);for(const p of o)pen[p]+=put(T,cs[p])}
function pimc(T,h,seen,N,roll){const un=[];for(let c=1;c<105;c++)if(!seen[c])un.push(c);const k=h.length;if(k==1)return 0;
 const n=new Float64Array(k),v=new Float64Array(k);let tot=0;
 for(let it=0;it<N;it++){let b=0,bs=-1e9;for(let i=0;i<k;i++){const s=n[i]?v[i]/n[i]+4*Math.sqrt(Math.log(tot)/n[i]):1e9;if(s>bs){bs=s;b=i}}
  for(let i=0;i<3*k;i++){const j=i+I(un.length-i);const t=un[i];un[i]=un[j];un[j]=t}
  const H=[h.slice(),un.slice(0,k),un.slice(k,2*k),un.slice(2*k,3*k)];const S=cp(T),pen=[0,0,0,0];let first=b;
  while(H[0].length){const cs=H.map((x,p)=>{const i=p==0&&first>=0?first:roll(S,x);const c=x[i];x[i]=x[x.length-1];x.pop();return c});first=-1;turn(S,cs,pen)}
  n[b]++;tot++;v[b]+=-(pen[0]-(pen[1]+pen[2]+pen[3])/3)}
 let b=0;for(let i=1;i<k;i++)if(n[i]>n[b])b=i;return b}
const P={rnd:(T,h)=>I(h.length),anf:(T,h)=>R()<.25?I(h.length):heur(T,h),heu:heur};
for(const N of process.argv[3].split(',').map(x=>+x.slice(2)).filter(x=>x>0)){P['mc'+N]=(T,h,s)=>pimc(T,h,s,N,quick);P['mr'+N]=(T,h,s)=>pimc(T,h,s,N,(T,h)=>I(h.length))}
const names=process.argv[3].split(','),G=+process.argv[4];const sum=[0,0,0,0],sq=[0,0,0,0],ms=[0,0,0,0];let mx=[0,0,0,0],calls=0;
const D=names.map(()=>names.map(()=>[0,0]));
for(let g=0;g<G;g++){const d=shuf(Array.from({length:104},(_,i)=>i+1));const H=[0,1,2,3].map(p=>d.slice(p*10,p*10+10).sort((x,y)=>x-y));const st=d.slice(40,44);const T={e:st.slice(),l:[1,1,1,1],s:st.map(c=>W[c])};const pub=new Uint8Array(105);st.forEach(c=>pub[c]=1);const pen=[0,0,0,0];
 const who=[0,1,2,3].map(i=>(i+g)%4);
 for(let t=0;t<10;t++){const cs=H.map((h,p)=>{const s=pub.slice();h.forEach(c=>s[c]=1);const t0=performance.now();const i=P[names[who[p]]](T,h,s);const dt=performance.now()-t0;ms[who[p]]+=dt;if(dt>mx[who[p]])mx[who[p]]=dt;return h.splice(i,1)[0]});cs.forEach(c=>pub[c]=1);turn(T,cs,pen)}
 const q=[0,0,0,0];who.forEach((w,p)=>q[w]=pen[p]);q.forEach((x,i)=>{sum[i]+=x;sq[i]+=x*x;for(let j=0;j<4;j++){const z=x-q[j];D[i][j][0]+=z;D[i][j][1]+=z*z}})}
names.forEach((n,i)=>console.log(n.padEnd(7),'Stiche/Dg',(sum[i]/G).toFixed(2),'SD',Math.sqrt(sq[i]/G-(sum[i]/G)**2).toFixed(1),'ms/Zug',(ms[i]/G/10).toFixed(2),'max',mx[i].toFixed(0),' z ggü. nächstem:',i<3?(()=>{const[m,s]=D[i][i+1];const mu=m/G;return (mu/Math.sqrt((s/G-mu*mu)/G)).toFixed(1)})():''));
