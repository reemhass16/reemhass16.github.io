{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const RED='#ff6f52',BLUE='#5cb6ff',FLAG='#ffd43b',DT=.02;
// ---------- drawing
function plot(cv,o){                       // o: lo, hi, ticks, tmin, tmax, lines [{p:[[t,y]],c,w,dots,step}], cur, end, axis, ref
  const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;const d=Math.min(devicePixelRatio||1,2);
  if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
  const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
  const l=o.bare?0:38,b=o.axis?22:4,X=t=>l+(t-o.tmin)/(o.tmax-o.tmin)*(w-l-4),Y=v=>h-b-(v-o.lo)/(o.hi-o.lo)*(h-b-8);
  g.font='13px "IBM Plex Sans",Arial';g.fillStyle='#a9b4bb';g.textBaseline='middle';
  if(!o.bare)for(const v of o.ticks){g.strokeStyle='#323b42';g.beginPath();g.moveTo(l,Y(v));g.lineTo(w,Y(v));g.stroke();g.textAlign='right';g.fillText(v,l-8,Y(v))}
  if(o.axis){g.textAlign='center';for(const t of o.axis)g.fillText(t+(t===o.axis.at(-1)?' s':''),Math.min(X(t),w-14),h-9)}
  if(o.ref!=null){g.strokeStyle='#d5dcdf99';g.setLineDash([5,5]);g.beginPath();g.moveTo(l,Y(o.ref));g.lineTo(w,Y(o.ref));g.stroke();g.setLineDash([])}
  for(const k of o.lines){const P=k.p.filter(p=>o.end==null||p[0]<=o.end+1e-6);if(!P.length)continue;
    if(k.dots){g.fillStyle=k.c;for(const p of P)g.fillRect(X(p[0])-1.6,Y(p[1])-1.6,3.2,3.2);continue}
    g.strokeStyle=k.c;g.lineWidth=k.w||2;g.lineJoin='round';g.beginPath();P.forEach((p,i)=>{if(k.step&&i)g.lineTo(X(p[0]),Y(P[i-1][1]));g[i?'lineTo':'moveTo'](X(p[0]),Y(p[1]))});g.stroke();
    if(o.end!=null){const p=P.at(-1);g.fillStyle=k.c;g.beginPath();g.arc(X(p[0]),Y(p[1]),3.4,0,7);g.fill()}}
  g.lineWidth=1;
  if(o.cur!=null){g.strokeStyle='#fff';g.beginPath();g.moveTo(X(o.cur),4);g.lineTo(X(o.cur),h-b);g.stroke();for(const k of o.lines){const p=k.p[Math.round(o.cur/DT)];g.fillStyle=k.c;g.beginPath();g.arc(X(p[0]),Y(p[1]),4.5,0,7);g.fill()}}
  cv._t=x=>Math.max(o.tmin,Math.min(o.tmax,o.tmin+(x-l)/(w-l-4)*(o.tmax-o.tmin)));
}
const pts=a=>a.map((v,i)=>[i*DT,v]);
for(const r of Object.values(RUNS))for(const m of Object.values(r))for(const k of['speed','slip_pct','side_pct','throttle'])m['p_'+k]=pts(m[k]);
// ---------- opening telemetry strip
const H=[['speed',60,165],['slip_pct',0,90],['throttle',0,108]];let ht=1.2,prev=0,hudOn=true;
function hud(){const i=Math.round(Math.min(ht,4.5)/DT);H.forEach(([k,lo,hi],q)=>{const a=RUNS.wet.none,b=RUNS.wet.auto;
  plot($('h'+q),{bare:1,lo,hi,tmin:0,tmax:4.6,end:i*DT,lines:[{p:a['p_'+k],c:RED},{p:b['p_'+k],c:BLUE}]});$('h'+q+'r').textContent=Math.round(a[k][i]);$('h'+q+'b').textContent=Math.round(b[k][i])})}
// ---------- telemetry player
const T={wet:'Wet corner exit',dry:'Dry corner exit',patch:'Dry road, wet patch',upshift:'Wet upshift'};
const N={wet:'On a wet road the controller is faster and keeps far more cornering grip.',dry:'In the dry it gives up 0.07 s, and the rear tires keep much more cornering grip in return.',patch:'The wet patch is detected 0.04 s after it starts.',upshift:'This run starts at 115 km/h. Slip was already low, so there is little for the controller to do.'};
const C=[['speed','Speed','km/h',v=>v.toFixed(0)],['slip_pct','Rear wheel slip','%',v=>v.toFixed(0)],['throttle','Throttle','%',v=>v.toFixed(0)],['side_pct','Sideways grip','%',v=>v.toFixed(0)]];
let test='wet',cur=.24,playing=false;
$('tabs').innerHTML=Object.entries(T).map(([k,v])=>`<button data-k="${k}">${v}</button>`).join('');
$('chs').innerHTML=C.map(([k,n,u],i)=>`<div class="ch"><canvas id="c${i}" role="img" aria-label="${n} over time, with and without traction control"></canvas><div><h3>${n}, ${u}</h3><div class="r"><span>No control</span><b id="c${i}r"></b></div><div class="b"><span>With control</span><b id="c${i}b"></b></div></div></div>`).join('');
function tele(){const r=RUNS[test],i=Math.round(cur/DT);C.forEach(([k,,,f],q)=>{
  const top=k==='slip_pct'?Math.ceil(Math.max(...r.none[k])/20)*20:k==='speed'?200:100,lo=k==='speed'?60:0;
  plot($('c'+q),{lo,hi:top*1.04,ticks:k==='speed'?[100,150,200]:[0,top/2,top],tmin:0,tmax:5,cur:i*DT,axis:q===3?[0,1,2,3,4,5]:null,lines:[{p:r.none['p_'+k],c:RED},{p:r.auto['p_'+k],c:BLUE}]});
  $('c'+q+'r').textContent=f(r.none[k][i]);$('c'+q+'b').textContent=f(r.auto[k][i])});
  $('scrub').value=i;$('clock').textContent=(i*DT).toFixed(2)+' s'}
function pick(k){test=k;const{none:a,auto:b}=RUNS[k];document.querySelectorAll('#tabs button').forEach(e=>e.setAttribute('aria-pressed',e.dataset.k===k));
  $('res').innerHTML=[['t150',' s','to 150 km/h',2],['peak','%','peak wheel slip',0],['low','%','lowest sideways grip',0]].map(([f,u,l,d])=>`<div><b><s>${a[f].toFixed(d)}${u}</s>${b[f].toFixed(d)}${u}</b>${l}</div>`).join('');$('note').textContent=N[k];tele()}
const stop=()=>{playing=false;$('play').textContent='Play'};
$('tabs').onclick=e=>{const k=e.target.dataset.k;if(k){cur=.24;stop();pick(k)}};
$('scrub').oninput=e=>{stop();cur=e.target.value*DT;tele()};
$('play').onclick=()=>{playing=!playing;if(playing&&cur>4.95)cur=0;$('play').textContent=playing?'Pause':'Play'};
C.forEach((_,q)=>{const c=$('c'+q),mv=e=>{if(c._t){stop();cur=c._t(e.offsetX);tele()}};c.onpointermove=mv;c.onpointerdown=mv});
// ---------- 480 cars
$('pass').innerHTML=[['Dry',7,94],['Wet',0,84],['Wet patch',1,95],['All runs',3,91]].map(([n,a,b])=>`<div><strong>${n}</strong><span><i style="--v:${a};--c:var(--red)">${a}%</i><i style="--v:${b};--c:var(--blue)">${b}%</i></span></div>`).join('')+'<p style="margin:0"><span class="r">No control</span> and <span class="b">traction control</span>, share of runs that met every goal</p>';
// ---------- control loop diagram
const box=(x,y,w,t,c)=>`<rect x="${x}" y="${y}" width="${w}" height="76" fill="${c?'#17395a':'#2a3238'}"/>`+t.split('|').map((s,i,a)=>`<text x="${x+w/2}" y="${y+44+(i-(a.length-1)/2)*23}" fill="#eff2f3">${s}</text>`).join('');
const ln=(d,m=1)=>`<path d="${d}" fill="none" stroke="#b1bbc1" stroke-width="2" ${m?'marker-end="url(#ar)"':''}/>`,tx=(x,y,s)=>`<text x="${x}" y="${y}" fill="#b1bbc1" font-size="16">${s}</text>`;
$('dia').innerHTML='<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0 10 5 0 10z" fill="#b1bbc1"/></marker></defs>'+
box(10,30,170,'Wet, dry or|auto mode',1)+box(10,180,170,'Grip estimate',1)+box(400,30,170,'PID with|anti-windup',1)+box(670,30,150,'Engine lag|50 ms')+box(920,30,270,'Car: engine, gears,|tires, load transfer')+box(920,240,270,'Noisy sensors,|every 5 ms')+box(560,240,220,'Kalman filter,|car speed',1)+box(230,240,190,'Slip|calculation',1)+
'<circle cx="300" cy="68" r="20" fill="none" stroke="#b1bbc1" stroke-width="2"/>'+tx(300,74,'Σ')+tx(272,54,'+')+tx(318,108,'−')+
ln('M95 180V108')+ln('M180 68H278')+tx(226,56,'target')+ln('M320 68H398')+tx(360,56,'error')+ln('M570 68H668')+tx(619,56,'throttle')+ln('M820 68H918')+tx(869,56,'torque')+ln('M1055 106V238')+ln('M920 278H782')+tx(850,266,'speed, accel.')+ln('M560 278H422')+tx(491,266,'car speed')+ln('M300 240V90')+tx(276,170,'slip')+ln('M1055 316V370H95V258')+tx(600,360,'driveshaft torque, rear wheel speed')+ln('M325 370V318');
// ---------- motor
function motor(){const o={tmin:-.2,tmax:2.5};
  plot($('m0'),{...o,lo:0,hi:700,ticks:[0,200,400,600],ref:600,lines:[{p:MOTOR.hw.map(a=>[a[0],a[1]]),c:BLUE,dots:1},{p:MOTOR.sim.map(a=>[a[0],a[1]]),c:FLAG}]});
  plot($('m1'),{...o,lo:0,hi:270,ticks:[0,100,200],axis:[0,.5,1,1.5,2,2.5],lines:[{p:MOTOR.hw.map(a=>[a[0],a[2]]),c:BLUE,step:1,w:1.5},{p:MOTOR.sim.map(a=>[a[0],a[2]]),c:FLAG}]})}
// ---------- views
const V=['traction-control','motor'];
function route(){const h=location.hash.slice(1),v=V.includes(h)?h:'home';['home',...V].forEach(k=>$('v-'+k).hidden=k!==v);$('name').hidden=v==='home';
  if(h!=='contact'&&(v!=='home'||!h||h==='home'))scrollTo({top:0,behavior:'instant'});else $(h)?.scrollIntoView();draw()}
function draw(){hud();tele();motor()}
addEventListener('hashchange',route);addEventListener('resize',draw);document.fonts?.ready.then(draw);
const io=new IntersectionObserver(e=>hudOn=e[0].isIntersecting);io.observe($('h0'));
function loop(t){requestAnimationFrame(loop);const d=Math.min(.05,(t-prev)/1000);prev=t;if(hudOn){ht+=d*.6;if(ht>5.8)ht=0;hud()}if(playing){cur+=d*.5;if(cur>=5){cur=5;stop()}tele()}}
pick('wet');route();
if(calm)ht=4.5,hud();else{requestAnimationFrame(loop);for(const v of['track','run'])$(v).play().catch(()=>{})}
}
