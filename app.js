{
const $=i=>document.getElementById(i),BW=900,BH=1200,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const seq=(k,n,skip)=>Array.from({length:n},(_,i)=>i).filter(i=>i!==skip).map(i=>`pages/${k}${String(i).padStart(2,'0')}.jpg`);
const MAGS={g:{name:'Gazette du Bon Ton, 1922',pages:seq('g',20)},v:{name:'Vogue, January 1925',pages:seq('v',12,2)}};
const PAPERS=['#fbfaf6','#f0b3ab','#a9c9d6','#c9a677','#24201f'];
let S={paper:0,items:[],tray:[],holes:{},mine:[],mag:'g',page:0},past=[],future=[],tool='cut',sel=null,view=null,uid=Date.now(),sound=true;
const id=()=>'p'+(uid++).toString(36);
const pagesOf=m=>m==='m'?S.mine:MAGS[m].pages;

/* saving, undo */
let db=null,timer;
const openDb=()=>new Promise(r=>{try{const q=indexedDB.open('desk',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const flush=()=>{try{db?.transaction('s','readwrite').objectStore('s').put(S,'desk1')}catch{}};
const keep=()=>{clearTimeout(timer);timer=setTimeout(flush,400)};
addEventListener('pagehide',flush);
const snap=()=>({...S,items:S.items.map(o=>({...o})),tray:[...S.tray],holes:{...S.holes},mine:[...S.mine]});
const mark=(was=snap())=>{past.push(was);if(past.length>60)past.shift();future=[]};
const swap=(from,to)=>{if(!from.length)return;to.push(snap());const {mag,page}=S;S=from.pop();if(pagesOf(mag).length>page){S.mag=mag;S.page=page}else{S.mag='g';S.page=0}pick(null);showPage();draw()};
$('undo').onclick=()=>swap(past,future);$('redo').onclick=()=>swap(future,past);

/* sound */
let ac;
const noise=(len,freq,vol,type='bandpass')=>{if(!sound)return;try{ac=ac||new AudioContext();const n=ac.sampleRate*len,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol;s.connect(f).connect(g).connect(ac.destination);s.start()}catch{}};
$('snd').onclick=e=>{sound=!sound;e.currentTarget.setAttribute('aria-pressed',sound)};

/* pages */
const cache=new Map();
const load=async src=>{if(cache.has(src))return cache.get(src);const p=(async()=>{const b=await(await fetch(src)).blob(),u=URL.createObjectURL(b),i=new Image();i.src=u;await i.decode();return i})();cache.set(src,p);p.catch(()=>cache.delete(src));if(cache.size>10)cache.delete(cache.keys().next().value);return p};
const trace=(c,pts,round)=>{c.beginPath();const n=pts.length;if(round&&n>3){const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];c.moveTo(...m(pts[n-1],pts[0]));for(let i=0;i<n;i++)c.quadraticCurveTo(...pts[i],...m(pts[i],pts[(i+1)%n]))}else pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath()};
const paint=async(cv,m,p)=>{const src=pagesOf(m)[p];if(!src){cv.width=0;return}const im=await load(src);cv.width=im.naturalWidth;cv.height=im.naturalHeight;const c=cv.getContext('2d');c.drawImage(im,0,0);c.globalCompositeOperation='destination-out';for(const h of S.holes[src]||[]){trace(c,h.pts,h.round);c.fill()}c.globalCompositeOperation='source-over'};
let run=0,V={s:1,x:0,y:0};
const fit=()=>{const r=$('magStage').getBoundingClientRect(),p=$('page');if(!r.width||!p.width)return;const s=Math.min((r.width-32)/p.width,(r.height-24)/p.height);V={s,x:(r.width-p.width*s)/2,y:(r.height-p.height*s)/2,min:s};place()};
const place=()=>{$('leaf').style.transform=`translate(${V.x}px,${V.y}px) scale(${V.s})`};
const showPage=async()=>{const n=++run,a=document.createElement('canvas'),b=document.createElement('canvas');try{await Promise.all([paint(a,S.mag,S.page),paint(b,S.mag,S.page+1)])}catch{say('mag','That page did not load. Try turning to it again.',1);return}if(n!==run)return;const put=(cv,from)=>{cv.width=from.width;cv.height=from.height;if(from.width)cv.getContext('2d').drawImage(from,0,0)};const w=$('page').width,h=$('page').height;put($('under'),b.width?b:a);if(!b.width){const c=$('under').getContext('2d');c.fillStyle='#e9e2d2';c.fillRect(0,0,a.width,a.height)}put($('page'),a);if(w!==a.width||h!==a.height)fit();$('prev').disabled=!S.page;$('next').disabled=S.page>=pagesOf(S.mag).length-1;$('fresh').disabled=!(S.holes[pagesOf(S.mag)[S.page]]||[]).length};
const flip=async d=>{const t=S.page+d;if(t<0||t>=pagesOf(S.mag).length)return;noise(.28,1400,.12);const T=$('turn'),P=$('page');const copy=()=>{T.width=P.width;T.height=P.height;T.getContext('2d').drawImage(P,0,0)};
  const spin=(a,b)=>T.animate([{transform:`rotateY(${a}deg)`},{transform:`rotateY(${b}deg)`}],{duration:calm?1:420,easing:'ease-in-out'}).finished;
  if(d>0){copy();T.style.visibility='visible';S.page=t;await showPage();await spin(0,-95)}
  else{S.page=t;const c=document.createElement('canvas');try{await paint(c,S.mag,t)}catch{}T.width=c.width;T.height=c.height;if(c.width)T.getContext('2d').drawImage(c,0,0);T.style.visibility='visible';await spin(-95,0);await showPage()}
  T.style.visibility='hidden';fit();keep();did('flip');load(pagesOf(S.mag)[S.page+2]||pagesOf(S.mag)[0]).catch(()=>{})};
$('prev').onclick=()=>flip(-1);$('next').onclick=()=>flip(1);
$('fresh').onclick=()=>{mark();S.holes={...S.holes};delete S.holes[pagesOf(S.mag)[S.page]];showPage();keep();draw()};

/* cutting */
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2;
const rough=pts=>{const d=[];pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/8));for(let k=0;k<n;k++)d.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])});const g=area(d)>0?1:-1;let w=8;const inner=[],outer=[];d.forEach((p,i)=>{const a=d[(i+d.length-1)%d.length],b=d[(i+1)%d.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=g*(b[1]-a[1])/l,ny=-g*(b[0]-a[0])/l,j=(Math.random()-.5)*5;w=Math.max(3,Math.min(17,w+(Math.random()-.5)*6));inner.push([p[0]+nx*j,p[1]+ny*j]);outer.push([p[0]+nx*(j+w),p[1]+ny*(j+w)])});return{inner,outer}};
const lift=(cv,pts,kind)=>{const t=kind==='tear'?rough(pts):null,edge=t?t.outer:pts,xs=edge.map(p=>p[0]),ys=edge.map(p=>p[1]),x=Math.max(0,Math.floor(Math.min(...xs))),y=Math.max(0,Math.floor(Math.min(...ys))),X=Math.min(cv.width,Math.ceil(Math.max(...xs))),Y=Math.min(cv.height,Math.ceil(Math.max(...ys))),w=X-x,h=Y-y;if(w<14||h<14||Math.abs(area(pts))<500)return null;
  const o=document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d');c.translate(-x,-y);const round=kind==='cut';
  if(t){trace(c,t.outer);c.fillStyle='#fffdf8';c.fill();c.save();trace(c,t.inner);c.clip();c.drawImage(cv,0,0);c.restore()}else{trace(c,pts,round);c.clip();c.drawImage(cv,0,0)}
  const d=c.getImageData(0,0,w,h).data;let n=0;for(let i=3;i<d.length;i+=4*31)n+=d[i]>40;if(n*31<400)return null;
  return{scrap:{id:id(),src:o.toDataURL('image/webp',.88),w,h},hole:{pts:edge.map(p=>[Math.round(p[0]),Math.round(p[1])]),round},x,y}};
const cutOut=pts=>{const r=lift($('page'),pts,tool);if(!r){say('mag','That was too small to cut. Draw a bigger loop.',1);return}
  mark();const k=pagesOf(S.mag)[S.page];S.holes={...S.holes,[k]:[...(S.holes[k]||[]),r.hole]};S.tray=[r.scrap,...S.tray];
  const c=$('page').getContext('2d');c.globalCompositeOperation='destination-out';trace(c,r.hole.pts,r.hole.round);c.fill();c.globalCompositeOperation='source-over';$('fresh').disabled=false;
  noise(tool==='tear'?.3:.09,tool==='tear'?1800:4200,.22);navigator.vibrate?.(12);draw();fly(r);say('mag',innerWidth<860?'In your tray. Tap a scrap to put it on the board.':'In your tray. Click a scrap to put it on the board.');did('cut')};
const fly=async r=>{if(calm)return;const s=$('magStage').getBoundingClientRect(),i=new Image();i.src=r.scrap.src;i.className='fly';const slot=$('tray').firstElementChild,im=slot.firstElementChild;im.style.opacity=0;$('tray').scrollLeft=0;const t=slot.getBoundingClientRect(),x=s.left+V.x+r.x*V.s,y=s.top+V.y+r.y*V.s,k=Math.min(64/r.scrap.w,64/r.scrap.h);document.body.append(i);
  await i.animate([{transform:`translate(${x}px,${y}px) scale(${V.s})`},{transform:`translate(${x-6}px,${y-22}px) scale(${V.s*1.08}) rotate(-3deg)`,offset:.35},{transform:`translate(${t.left+4}px,${t.top+4}px) scale(${k})`}],{duration:620,easing:'ease-in-out'}).finished;i.remove();im.style.opacity=''};
const tips={hand:'Swipe to turn the page. Pinch to zoom.',cut:'Draw around something to cut it out.',knife:'Drag corner to corner for a straight cut.',tear:'Draw a loop to tear a piece out.'};
const fade={};
/* tutorial: each step waits for the real action */
const STEPS=[['flip','Tap the arrow to turn the page.','mag'],['cut','Draw a loop around a picture to cut it out.','mag'],['place','Your scrap is in the tray. Tap it.',null],['move','Drag it where you want it.','board'],['glue','Press and hold it until the red ring closes.','board']];
let step=-1;
const mem=(v)=>{try{return v?localStorage.setItem('learned',v):localStorage.getItem('learned')}catch{return null}};
const coach=()=>{document.querySelectorAll('.pulse').forEach(e=>e.classList.remove('pulse'));$('coach').hidden=step<0;const s=STEPS[step];$('ghost').classList.toggle('go',s?.[0]==='cut');if(!s)return;$('coachN').textContent=`${step+1} of ${STEPS.length}`;$('coachT').textContent=s[1];({flip:$('next'),place:$('tray').querySelector('button')})[s[0]]?.classList.add('pulse');const r=$('magStage').getBoundingClientRect();$('ghost').setAttribute('transform',`translate(${r.width/2} ${r.height/2-10})`)};
const setStep=n=>{step=n;const v=STEPS[n]?.[2];if(v)go(v);if(STEPS[n]?.[0]==='cut')setTool('cut');say('mag','');say('board','');coach();requestAnimationFrame(coach)};
const did=what=>{if(step<0||STEPS[step][0]!==what)return;if(step<STEPS.length-1){setStep(step+1);return}step=-1;mem('yes');coach();setTimeout(()=>$('done').showModal(),700)};
const teach=()=>{$('hello').close();pick(null);frame();S.page=S.page>=pagesOf(S.mag).length-1||S.mag==='m'?0:S.page;if(S.mag==='m')S.mag='g';showPage().then(fit);setStep(0)};
const quit=()=>{step=-1;mem('yes');coach();setTool(tool)};
$('help').onclick=teach;$('learn').onclick=teach;$('skip').onclick=quit;$('alone').onclick=()=>{$('hello').close();mem('yes')};$('hello').addEventListener('cancel',()=>mem('yes'));
$('stay').onclick=()=>$('done').close();$('blank').onclick=()=>{$('done').close();if(S.items.length){mark();S.items=[];pick(null);draw()}go('mag')};

const say=(w,t,must)=>{if(step>=0&&!must)t='';$(w==='mag'?'magHint':'brdHint').textContent=t;clearTimeout(fade[w]);fade[w]=setTimeout(()=>{$(w==='mag'?'magHint':'brdHint').textContent=''},5000)};
const setTool=t=>{tool=t;document.querySelectorAll('[data-tool]').forEach(b=>{b.classList.toggle('on',b.dataset.tool===t);b.setAttribute('aria-pressed',b.dataset.tool===t)});say('mag',tips[t]);$('magStage').style.cursor=t==='hand'?'grab':'crosshair'};
$('magTools').addEventListener('click',e=>{const b=e.target.closest('[data-tool]');b&&setTool(b.dataset.tool)});
const P=new Map();let pts=null,pinch=null,pan=null;
const at=e=>{const r=$('magStage').getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const inkOff=()=>{pts=null;$('line').setAttribute('d','');$('snip').style.visibility='hidden'};
const zoom=(x,y,s)=>{s=Math.max(V.min,Math.min(V.min*5,s));V.x=x-(x-V.x)*s/V.s;V.y=y-(y-V.y)*s/V.s;V.s=s;if(s===V.min)fit();else place()};
const MS=$('magStage');
MS.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button)return;MS.setPointerCapture(e.pointerId);const p=at(e);P.set(e.pointerId,p);if(P.size===2){inkOff();pan=null;const[a,b]=[...P.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:V.s,m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return}if(P.size>2)return;if(tool==='hand')pan={p,x:V.x,y:V.y};else{pts=[p];pts.d=0}});
MS.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const p=at(e);P.set(e.pointerId,p);
  if(pinch&&P.size===2){const[a,b]=[...P.values()],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];V.x+=m[0]-pinch.m[0];V.y+=m[1]-pinch.m[1];pinch.m=m;zoom(...m,pinch.s*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d);return}
  if(pan){if(V.s>V.min*1.02){V.x=pan.x+p[0]-pan.p[0];V.y=pan.y+p[1]-pan.p[1];place()}return}
  if(!pts)return;let deg=0;
  if(tool==='knife'){pts=[pts[0],[p[0],pts[0][1]],p,[pts[0][0],p[1]]];deg=45}
  else{const l=pts[pts.length-1],dx=p[0]-l[0],dy=p[1]-l[1],q=Math.hypot(dx,dy);if(q<4)return;deg=Math.atan2(dy,dx)*57.3;const n=pts.d+q;if(Math.floor(n/42)>Math.floor(pts.d/42))tool==='tear'?noise(.1,1500,.09):noise(.035,5200,.12);pts.d=n;pts.push(p)}
  $('line').setAttribute('d','M'+pts.map(q=>q.map(v=>v.toFixed(1))).join('L')+(tool==='knife'?'Z':''));
  if(tool==='cut'){$('snip').style.visibility='visible';$('snip').setAttribute('transform',`translate(${p}) rotate(${deg})`)}});
const magUp=e=>{if(!P.delete(e.pointerId))return;if(pinch){if(!P.size)pinch=null;return}
  if(pan){const d=at(e)[0]-pan.p[0];if(V.s<=V.min*1.02&&Math.abs(d)>40&&e.type==='pointerup')flip(d<0?1:-1);pan=null;return}
  const q=pts;inkOff();if(q&&e.type==='pointerup'&&q.length>3)cutOut(q.map(p=>[(p[0]-V.x)/V.s,(p[1]-V.y)/V.s]))};
MS.addEventListener('pointerup',magUp);MS.addEventListener('pointercancel',magUp);
MS.addEventListener('wheel',e=>{e.preventDefault();zoom(...at(e),V.s*Math.exp(-e.deltaY*.0022))},{passive:false});

/* board */
let K={s:1,x:0,y:0};const els=new Map(),alpha=new Map();
const fitB=()=>{const r=$('brdStage').getBoundingClientRect();if(!r.width)return;const s=Math.min((r.width-32)/BW,(r.height-24)/BH);K={s,x:(r.width-BW*s)/2,y:(r.height-BH*s)/2};$('board').style.transform=`translate(${K.x}px,${K.y}px) scale(${s})`;frame()};
const cur=()=>S.items.find(o=>o.id===sel);
const pose=(o,i)=>{const e=els.get(o.id);e.style.transform=`translate(${o.x-o.w/2}px,${o.y-o.h/2}px) rotate(${o.r}rad) scale(${o.s})`;e.style.zIndex=i;e.className=o.glued?'glued':''};
const frame=()=>{const o=cur();$('sel').hidden=!o;$('selTools').hidden=!o;$('brdTools').hidden=!!o;if(!o)return;const f=$('sel').style;f.width=o.w*o.s*K.s+'px';f.height=o.h*o.s*K.s+'px';f.transform=`translate(${K.x+(o.x-o.w*o.s/2)*K.s}px,${K.y+(o.y-o.h*o.s/2)*K.s}px) rotate(${o.r}rad)`;$('grip').hidden=!!o.glued;$('glue').lastElementChild.textContent=o.glued?'Peel up':'Glue';for(const b of['fwd','back','dup'])$(b).disabled=!!o.glued};
const draw=()=>{const live=new Set(S.items.map(o=>o.id));for(const[k,e]of els)if(!live.has(k)){e.remove();els.delete(k)}
  S.items.forEach((o,i)=>{if(!els.has(o.id)){const e=new Image(o.w,o.h);e.alt='';e.src=o.src;els.set(o.id,e);$('board').append(e);if(!alpha.has(o.src))e.decode().then(()=>{const c=document.createElement('canvas'),k=Math.min(1,90/Math.max(o.w,o.h));c.width=Math.max(1,o.w*k);c.height=Math.max(1,o.h*k);const x=c.getContext('2d');x.drawImage(e,0,0,c.width,c.height);alpha.set(o.src,x.getImageData(0,0,c.width,c.height))}).catch(()=>{})}pose(o,i)});
  $('board').style.background=PAPERS[S.paper];$('undo').disabled=!past.length;$('redo').disabled=!future.length;$('clear').disabled=!S.items.length;
  $('tray').replaceChildren(...S.tray.map(t=>{const b=document.createElement('button'),i=new Image();i.src=t.src;i.alt='';b.setAttribute('aria-label','Put this scrap on the board');b.append(i);b.onclick=()=>use(t.id);return b}));
  if(!S.tray.length){const p=document.createElement('p');p.textContent='Scraps you cut out wait here.';$('tray').append(p)}
  frame();keep()};
const pick=v=>{sel=v;const o=cur();say('board',o?(o.glued?'Stuck down. Peel it up to move it.':'Drag to move. Press and hold to glue.'):S.items.length?'':'Tap a scrap in the tray to start your board.')};
const use=k=>{const t=S.tray.find(o=>o.id===k);if(!t)return;mark();S.tray=S.tray.filter(o=>o!==t);const s=Math.min(1,430/Math.max(t.w,t.h)),j=()=>(Math.random()-.5);S.items.push({...t,x:BW/2+j()*160,y:BH/2+j()*200,s,r:j()*.16,glued:false});go('board');pick(t.id);draw();noise(.08,700,.15,'lowpass');did('place')};
const stick=()=>{const o=cur();if(!o)return;mark();o.glued=!o.glued;pick(o.glued?null:o.id);draw();if(o.glued){noise(.14,260,.7,'lowpass');navigator.vibrate?.(20);if(!calm)els.get(o.id).animate([{scale:1.05},{scale:.985},{scale:1}],{duration:240});did('glue')}else noise(.2,2200,.15)};
$('glue').onclick=stick;
const move=d=>{const i=S.items.indexOf(cur()),j=i+d;if(i<0||j<0||j>=S.items.length)return;mark();const o=S.items.find(o=>o.id===sel);S.items.splice(i,1);S.items.splice(j,0,o);draw()};
$('fwd').onclick=()=>move(1);$('back').onclick=()=>move(-1);
$('dup').onclick=()=>{const o=cur();mark();const c={...o,id:id(),x:o.x+40,y:o.y+40};S.items.push(c);pick(c.id);draw()};
const bin=()=>{if(!cur())return;mark();S.items=S.items.filter(o=>o.id!==sel);pick(null);draw()};$('bin').onclick=bin;
$('clear').onclick=()=>{mark();S.items=[];pick(null);draw()};
$('paper').onclick=()=>{mark();S.paper=(S.paper+1)%PAPERS.length;draw()};
let tapes=0;
$('tape').onclick=()=>{mark();const c=document.createElement('canvas'),w=230,h=54;c.width=w;c.height=h;const x=c.getContext('2d'),k=tapes++%3;x.beginPath();x.moveTo(0,0);x.lineTo(w,0);for(let y=0;y<=h;y+=6)x.lineTo(w-(y/6%2?5:0),y);x.lineTo(0,h);for(let y=h;y>=0;y-=6)x.lineTo(y/6%2?5:0,y);x.clip();x.fillStyle=['#e9cf7ee0','#d23a26d8','#8fc1b5e0'][k];x.fillRect(0,0,w,h);x.fillStyle='#ffffff70';if(k===1)for(let i=-h;i<w;i+=26){x.beginPath();x.moveTo(i,h);x.lineTo(i+h,0);x.lineTo(i+h+11,0);x.lineTo(i+11,h);x.fill()}if(k===2)for(let i=14;i<w;i+=26)for(let j=14;j<h;j+=26){x.beginPath();x.arc(i,j,5,0,7);x.fill()}
  const o={id:id(),src:c.toDataURL(),w,h,x:BW/2,y:BH/2,s:1,r:-.12,glued:false};S.items.push(o);pick(o.id);draw();noise(.18,3000,.14)};
const hit=(px,py)=>{for(let i=S.items.length-1;i>=0;i--){const o=S.items[i],dx=px-o.x,dy=py-o.y,c=Math.cos(-o.r),s=Math.sin(-o.r),u=(dx*c-dy*s)/o.s/o.w+.5,v=(dx*s+dy*c)/o.s/o.h+.5;if(u<0||v<0||u>=1||v>=1)continue;const a=alpha.get(o.src);if(!a||a.data[(Math.floor(v*a.height)*a.width+Math.floor(u*a.width))*4+3]>30)return o}return null};
const BS=$('brdStage'),Q=new Map();let g=null,hold;
const bat=e=>{const r=BS.getBoundingClientRect();return[(e.clientX-r.left-K.x)/K.s,(e.clientY-r.top-K.y)/K.s]};
const unhold=()=>{clearTimeout(hold);$('ring').classList.remove('go')};
const base=()=>{const o=cur(),q=[...Q.values()];g=o&&!o.glued&&q.length?{...g,q:q.map(p=>[...p]),o:{...o}}:null};
BS.addEventListener('pointerdown',e=>{if(e.button)return;BS.setPointerCapture(e.pointerId);const p=bat(e),grip=e.target.id==='grip';Q.set(e.pointerId,p);unhold();
  if(Q.size===1){if(!grip){const o=hit(...p);pick(o?o.id:null);frame()}g={was:snap(),moved:false,grip};const o=cur();if(o&&!o.glued&&!grip){const r=BS.getBoundingClientRect();$('ring').style.transform=`translate(${e.clientX-r.left}px,${e.clientY-r.top}px)`;hold=setTimeout(()=>{$('ring').classList.add('go');hold=setTimeout(()=>{unhold();g=null;stick()},450)},260)}}
  base()});
BS.addEventListener('pointermove',e=>{if(!Q.has(e.pointerId))return;Q.set(e.pointerId,bat(e));const o=cur();if(!g||!o)return;const q=[...Q.values()],b=g.q,z=g.o;if(!g.moved){if(q.length<2&&Math.hypot(q[0][0]-b[0][0],q[0][1]-b[0][1])*K.s<5)return;g.moved=true;unhold();mark(g.was)}
  let A,B,C,D;if(g.grip){A=C=[z.x,z.y];B=b[0];D=q[0]}else if(q.length>1){[A,B]=b;[C,D]=q}
  if(A){const l0=Math.hypot(B[0]-A[0],B[1]-A[1])||1,l1=Math.hypot(D[0]-C[0],D[1]-C[1]),t=Math.atan2(D[1]-C[1],D[0]-C[0])-Math.atan2(B[1]-A[1],B[0]-A[0]);o.s=Math.max(30/Math.max(z.w,z.h),Math.min(4,z.s*l1/l0));o.r=z.r+t;if(!g.grip){o.x=z.x+(C[0]+D[0]-A[0]-B[0])/2;o.y=z.y+(C[1]+D[1]-A[1]-B[1])/2}}
  else{o.x=z.x+q[0][0]-b[0][0];o.y=z.y+q[0][1]-b[0][1]}
  o.x=Math.max(0,Math.min(BW,o.x));o.y=Math.max(0,Math.min(BH,o.y));pose(o,S.items.indexOf(o));frame()});
const bUp=e=>{if(!Q.delete(e.pointerId))return;unhold();if(Q.size)base();else{const m=g?.moved;if(m)draw();g=null;if(m)did('move')}};
BS.addEventListener('pointerup',bUp);BS.addEventListener('pointercancel',bUp);
BS.addEventListener('contextmenu',e=>e.preventDefault());MS.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;const o=cur(),a={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,-6],ArrowDown:[0,6]}[e.key];if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?swap(future,past):swap(past,future)}else if(o&&(e.key==='Delete'||e.key==='Backspace'))bin();else if(e.key==='Escape'){pick(null);frame()}else if(a&&o&&!o.glued){e.preventDefault();mark();o.x+=a[0];o.y+=a[1];draw()}else if(a&&!o&&a[0])flip(Math.sign(a[0]))});

/* save image */
const shot=async()=>{const c=document.createElement('canvas');c.width=BW*2;c.height=BH*2;const x=c.getContext('2d');x.fillStyle=PAPERS[S.paper];x.fillRect(0,0,c.width,c.height);for(const o of S.items){const i=els.get(o.id);await i.decode().catch(()=>{});x.save();x.scale(2,2);x.translate(o.x,o.y);x.rotate(o.r);x.scale(o.s,o.s);x.shadowColor='#0007';x.shadowBlur=o.glued?3:16;x.shadowOffsetY=o.glued?2:12;x.drawImage(i,-o.w/2,-o.h/2,o.w,o.h);x.restore()}return new Promise(r=>c.toBlob(r,'image/png'))};
if(!self.claude?.use){$('save').hidden=false;$('save').onclick=async()=>{const b=await shot();if(!b){say('board','The image was not saved.');return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='my-board.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}}
self.claude?.use?.('downloads').then(d=>{if(!d)return;$('save').hidden=false;$('save').onclick=async()=>{try{await d.save({filename:'my-board.png',data:await shot()})}catch{say('board','The image was not saved.')}}}).catch(()=>{});

/* rack, own photos */
const openMag=(m,p=0)=>{S.mag=m;S.page=p;$('rack').close();setTool(tool);showPage().then(fit);keep()};
$('rackBtn').onclick=()=>{const c=(label,src,fn)=>{const b=document.createElement('button');let i;if(src){i=new Image();i.src=src;i.alt=''}else{i=document.createElement('span');i.textContent='+'}b.append(i,label);b.onclick=fn;return b};$('covers').replaceChildren(c(MAGS.g.name,'pages/g16.jpg',()=>openMag('g')),c(MAGS.v.name,'pages/v00.jpg',()=>openMag('v')),...(S.mine.length?[c('Your pages',S.mine[0],()=>openMag('m'))]:[]),c('Add your own photo or page','',()=>$('file').click()));$('rack').showModal()};
$('file').onchange=async e=>{const fs=[...e.target.files];e.target.value='';const add=[];for(const f of fs)try{const u=URL.createObjectURL(f),i=new Image();i.src=u;await i.decode();const k=Math.min(1,1200/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=i.naturalWidth*k;c.height=i.naturalHeight*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);add.push(c.toDataURL('image/jpeg',.85));URL.revokeObjectURL(u)}catch{}if(!add.length){$('rack').close();say('mag','That file could not be opened as a picture.');return}mark();S.mine=[...S.mine,...add];openMag('m',S.mine.length-add.length);draw()};

/* views */
const go=v=>{document.body.dataset.view=v;$('toMag').classList.toggle('on',v==='mag');$('toBoard').classList.toggle('on',v==='board');if(v==='mag'&&view!==v)setTool(tool);view=v;fit();fitB()};
$('toMag').onclick=()=>go('mag');$('toBoard').onclick=()=>go('board');
const ro=new ResizeObserver(()=>{fit();fitB();if(step>=0)coach()});ro.observe(MS);ro.observe(BS);

/* first visit: a board already under way */
const START=[['v03','tear',[[120,120],[480,105],[850,125],[845,400],[850,690],[480,700],[115,690],[125,400]],450,330,1.08,-.03,1],
['g01','knife',[[375,125],[885,125],[885,395],[375,395]],290,150,.8,-.06,1],
['v11','cut',[[190,500],[310,470],[310,390],[480,345],[540,290],[590,210],[740,175],[900,225],[965,320],[900,350],[905,460],[1000,505],[900,555],[620,590],[440,585]],560,905,.86,.03,1],
['g05','cut',[[475,55],[605,48],[632,110],[618,175],[650,200],[660,250],[750,300],[785,400],[775,480],[745,595],[695,585],[728,905],[720,925],[600,935],[572,1040],[540,1060],[575,1150],[555,1180],[490,1075],[455,1070],[455,1130],[385,1225],[355,1205],[395,1060],[400,935],[275,935],[272,900],[322,710],[315,640],[270,555],[212,535],[222,495],[262,490],[318,545],[322,400],[372,265],[450,205],[448,150],[475,120]],265,740,.68,-.05,0]];
const seed=async()=>{for(const[f,kind,p,x,y,s,r,glued]of START){const c=document.createElement('canvas'),src=`pages/${f}.jpg`;await paint(c,f[0],MAGS[f[0]].pages.indexOf(src));const l=lift(c,p,kind);S.items.push({...l.scrap,x,y,s,r,glued:!!glued})}
  const c=document.createElement('canvas');await paint(c,'g',8);S.tray.push(lift(c,[[695,880],[735,785],[860,775],[905,850],[922,1050],[880,1060],[840,1120],[740,1060],[695,985]],'cut').scrap);await paint(c,'g',9);S.tray.push(lift(c,[[115,165],[885,165],[885,1010],[115,1010]],'tear').scrap)};
(async()=>{go('board');setTool('cut');db=await openDb();const old=await new Promise(r=>{if(!db)return r(null);const q=db.transaction('s').objectStore('s').get('desk1');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)});
  if(old)S={...S,...old};else{S.page=5;try{await seed()}catch{}}
  pick(null);draw();if(!old)say('board','A sample board to play with. Drag the red coat.');await showPage();fit();if(!mem())$('hello').showModal()})();
}
