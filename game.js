'use strict';
const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const W=342,H=462,R=18,STEP=31.177,LINE=377,GUN={x:171,y:424};
const palette=[['#ff9860','●'],['#56d5cf','◆'],['#b78af2','✦'],['#f1cd59','▲'],['#94dc65','♥'],['#ff68a6','✿'],['#688fff','≋'],['#e5eaf0','☾'],['#ed5652','✚']];
const storage='salshi.bubble.survival.1';
let profile={best:0,unlocked:1,mute:false,run:null};
try{const saved=JSON.parse(localStorage.getItem(storage));if(saved&&Number.isInteger(saved.unlocked)&&saved.unlocked>=1&&saved.unlocked<=100)profile=Object.assign(profile,saved)}catch{}
let level,board,phase,seed,score,elapsed,rowClock,current,next,angle,projectile=null,mode='ready',particles=[],last=0,held=null,audio,checkpointClock=0;
const keys=new Set(),id=(r,c)=>r*9+c,parity=r=>(r+phase)%2;
const xOf=(r,c)=>R+c*36+R*parity(r),yOf=r=>R+r*STEP;
const colorCount=()=>7+Number(level>=4)+Number(level>=10),duration=()=>(level+4)*60;
function interval(){return (7+18/(1+.17*(level-1)))*(1-.25*Math.min(1,elapsed/duration()))}
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function persist(){try{localStorage.setItem(storage,JSON.stringify(profile))}catch{}}
function hud(){
 $('level').textContent=String(level).padStart(2,'0');$('score').textContent=score.toLocaleString();
 $('best').textContent=profile.best.toLocaleString();$('sound').textContent=profile.mute?'Sound off':'Sound on';
 $('sound').setAttribute('aria-pressed',String(!profile.mute))
}
function saveRun(){profile.run={level,phase,seed,score,elapsed,rowClock,current,next,angle,projectile,balls:[...board]};persist()}
function adjacent(k){
 const r=Math.floor(k/9),c=k%9,s=parity(r)-1;
 return [[r,c-1],[r,c+1],[r-1,c+s],[r-1,c+s+1],[r+1,c+s],[r+1,c+s+1]].filter(([a,b])=>a>=0&&b>=0&&b<9).map(([a,b])=>id(a,b))
}
function group(starts,allow){const seen=new Set(starts),queue=[...seen];while(queue.length){for(const k of adjacent(queue.pop())){
 if(board.has(k)&&!seen.has(k)&&allow(k)){seen.add(k);queue.push(k)}
 }}return seen}
function addTop(){
 phase=1-phase;board=new Map([...board].map(([k,c])=>[k+9,c]));
 const order=Array.from({length:colorCount()},(_,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 for(let c=0;c<9;c++){
  let choices=order.filter(color=>color!==board.get(id(0,c-1)));
  const k=id(0,c),mixed=choices.filter(color=>!adjacent(k).some(n=>board.get(n)===color));
  if(mixed.length&&random()<.6)choices=mixed;
  board.set(k,choices[Math.floor(random()*choices.length)])
 }
}
function refill(){
 for(let i=0;i<3;i++)addTop();
 const choices=Array.from({length:9},(_,i)=>i);
 for(let i=8;i>0;i--){const j=Math.floor(random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
 for(let c=0;c<colorCount();c++)board.set(id(2,choices[c]),c)
}
function pick(){const low=new Map();for(const [k,color] of board){const r=Math.floor(k/9),x=xOf(r,k%9);
 if(!low.has(x)||r>low.get(x).r)low.set(x,{r,color})}
 const exposed=[...low.values()];return exposed[Math.floor(random()*exposed.length)].color}
function reset(n,carry=0){
 level=n;seed=(Date.now()^Math.imul(n,2654435761))>>>0;phase=0;board=new Map();score=carry;
 elapsed=0;rowClock=0;angle=0;projectile=null;particles=[];checkpointClock=0;keys.clear();held=null;
 refill();for(let i=0;i<Math.min(3,1+Math.floor((n-1)/4));i++)addTop();
 current=pick();next=pick();hud();saveRun()
}
function resume(){mode='play';$('overlay').hidden=true;keys.clear();held=null;last=performance.now();canvas.focus({preventScroll:true});$('status').textContent='Aim and release'}
function dialog(title,desc,actions){
 $('overlay').hidden=false;const panel=$('panel');panel.textContent='';
 const h=document.createElement('h2');h.id='dialogTitle';h.textContent=title;panel.append(h);
 const p=document.createElement('p');p.textContent=desc;panel.append(p);
 actions.forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=label;if(i===0)b.className='primary';b.onclick=fn;panel.append(b);if(!i)b.focus({preventScroll:true})})
}
function pause(){if(mode!=='play')return;mode='pause';keys.clear();held=null;saveRun();dialog('Paused','The stack holds here until you return.',[['Resume',resume]])}
function lose(){mode='lost';projectile=null;profile.run=null;profile.retry=level;persist();hud();
 dialog('Game Over','The stack reached the red line. Level '+level+' · '+score.toLocaleString()+' points.',[['Retry level',()=>{reset(level);resume()}]])}
function advance(){
 if(level===100){mode='won';profile.run=null;profile.retry=1;persist();dialog('Survival complete','All 100 levels survived. Final score: '+score.toLocaleString()+'.',[['New run',()=>{reset(1);resume()}]]);return}
 profile.unlocked=Math.max(profile.unlocked,level+1);reset(level+1,score);resume();$('status').textContent='Level '+level+' · Pressure increased'
}
function breached(){return [...board.keys()].some(k=>yOf(Math.floor(k/9))+R>=LINE)}
function tone(freq){if(profile.mute)return;try{
 if(!audio)audio=new AudioContext();audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.085);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.085)
}catch{}}
function shotPath(){return {x:GUN.x,y:GUN.y,vx:Math.sin(angle),vy:-Math.cos(angle)}}
function trace(p,distance){
 while(distance>.001){const step=Math.min(3,distance);distance-=step;p.x+=p.vx*step;p.y+=p.vy*step;
 if(p.x<R||p.x>W-R){p.x=p.x<R?2*R-p.x:2*(W-R)-p.x;p.vx=-p.vx}
 const hits=[],row=Math.round((p.y-R)/STEP);
 for(let r=Math.max(0,row-1);r<=row+1;r++){const mid=Math.round((p.x-R-R*parity(r))/36);
 for(let c=Math.max(0,mid-1);c<=Math.min(8,mid+1);c++){const k=id(r,c);if(board.has(k)&&(p.x-xOf(r,c))**2+(p.y-yOf(r))**2<1225)hits.push(k)}}
 if(hits.length||p.y<=R){
 const options=new Set(hits.flatMap(adjacent));if(p.y<=R)for(let c=0;c<9;c++)options.add(c);
 let closest=-1,best=Infinity;for(const k of options){if(board.has(k))continue;const r=Math.floor(k/9),dist=(p.x-xOf(r,k%9))**2+(p.y-yOf(r))**2;if(dist<best){best=dist;closest=k}}
 return closest}
 }return null
}
function pop(k){const r=Math.floor(k/9),color=palette[board.get(k)][0];for(let i=0;i<3;i++)particles.push({x:xOf(r,k%9),y:yOf(r),vx:(Math.random()-.5)*88,vy:-Math.random()*70,t:.44,color});board.delete(k)}
function settle(k){projectile=null;if(k<0){lose();return}board.set(k,current);const match=group([k],n=>board.get(n)===current);
 if(match.size>=3){for(const n of match)pop(n);const anchored=group([...board.keys()].filter(n=>n<9),()=>true);let dropped=0;
 for(const n of [...board.keys()])if(!anchored.has(n)){pop(n);dropped++}
 const points=3+Math.min(3,match.size-3)+Math.min(2,dropped);score+=points;profile.best=Math.max(profile.best,score);tone(650);
 $('status').textContent='+'+points+' · '+match.size+' matched'+(dropped?' · '+dropped+' dropped':'')}
 if(breached()){lose();return}if(!board.size){refill();$('status').textContent='Fresh rows incoming'}
 current=[...board.values()].includes(next)?next:pick();next=pick();hud();saveRun()
}
function fire(){if(mode==='play'&&!projectile){projectile=shotPath();tone(225)}}
function swap(){if(mode==='play'&&!projectile){[current,next]=[next,current];saveRun();tone(365)}}
function aim(e){const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*W/rect.width,y=(e.clientY-rect.top)*H/rect.height;
 if(y>=GUN.y-5)return false;angle=Math.max(-1.36,Math.min(1.36,Math.atan2(x-GUN.x,GUN.y-y)));return true}
canvas.onpointerdown=e=>{if(mode!=='play'||projectile||held!==null)return;held=e.pointerId;try{canvas.setPointerCapture(held)}catch{}canvas.focus();aim(e)};
canvas.onpointermove=e=>{if(mode==='play'&&!projectile&&(held===e.pointerId||held===null&&e.pointerType==='mouse'))aim(e)};
canvas.onpointerup=e=>{if(held!==e.pointerId)return;held=null;if(aim(e))fire()};canvas.onpointercancel=()=>held=null;
window.addEventListener('keydown',e=>{if(mode!=='play'||(e.target.tagName==='BUTTON'&&e.key===' '))return;
 if(!['ArrowLeft','ArrowRight',' ','x','X','Escape'].includes(e.key))return;e.preventDefault();keys.add(e.key);if(e.repeat)return;
 if(e.key===' ')fire();if(e.key.toLowerCase()==='x')swap();if(e.key==='Escape')pause()});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',pause);window.addEventListener('pagehide',()=>{if(mode==='play')saveRun()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});$('pause').onclick=pause;
$('sound').onclick=()=>{profile.mute=!profile.mute;persist();hud();tone(400);if(mode==='play')canvas.focus()};
$('swap').onclick=()=>{swap();if(mode==='play')canvas.focus()};
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
function orb(x,y,c,r=16.8){const [color,mark]=palette[c],g=ctx.createRadialGradient(x-r*.34,y-r*.45,1,x,y,r);
 g.addColorStop(0,'#fbf8ec');g.addColorStop(.32,color);g.addColorStop(.77,color);g.addColorStop(1,'#30444b');circle(x,y,r,g);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='#14212bcc';ctx.font='bold '+Math.round(r*.88)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(mark,x,y+1)}
function draw(){
 ctx.fillStyle='#101d22';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#213239';ctx.lineWidth=1;
 for(let x=0;x<W;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
 for(let y=0;y<H;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 ctx.fillStyle='#832d291e';ctx.fillRect(0,LINE,W,H-LINE);ctx.setLineDash([6,4]);ctx.strokeStyle='#fa7366';ctx.beginPath();ctx.moveTo(0,LINE);ctx.lineTo(W,LINE);ctx.stroke();ctx.setLineDash([]);
 for(const [k,c] of board){const r=Math.floor(k/9);orb(xOf(r,k%9),yOf(r),c)}
 if(!projectile&&mode==='play'){const guide=shotPath();for(let i=0;i<36;i++){if(trace(guide,11)!==null)break;circle(guide.x,guide.y,1.5,'#e6f3d299')}}
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.t/.44);circle(p.x,p.y,2.7,p.color)}ctx.globalAlpha=1;
 ctx.save();ctx.translate(GUN.x,GUN.y);ctx.rotate(angle);ctx.fillStyle='#adc09f';ctx.fillRect(-9,-30,18,29);ctx.fillStyle='#4f6459';ctx.fillRect(-5,-29,10,24);ctx.restore();
 circle(GUN.x,GUN.y,24,'#54665d');circle(GUN.x,GUN.y,21,'#172427');orb(GUN.x,GUN.y,projectile?next:current);orb(GUN.x-53,GUN.y+1,next,11);
 ctx.font='bold 9px system-ui';ctx.fillStyle='#b9c8bd';ctx.fillText('NEXT',GUN.x-53,GUN.y+22);if(projectile)orb(projectile.x,projectile.y,current)
}
function tick(dt){
 elapsed+=dt;rowClock+=dt;checkpointClock+=dt;
 angle=Math.max(-1.36,Math.min(1.36,angle+(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.65));
 if(projectile){const target=trace(projectile,dt*680);if(target!==null)settle(target)}
 if(mode!=='play')return;
 if(rowClock>=interval()){rowClock-=interval();addTop();if(breached()){lose();return}$('status').textContent='Incoming row';saveRun()}
 if(elapsed>=duration()){advance();return}
 if(checkpointClock>=2){checkpointClock=0;saveRun()}
 particles=particles.filter(p=>p.t>0);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=180*dt;p.t-=dt}
}
function frame(now){let dt=Math.max(0,(now-last)/1000);last=now;
 if(mode==='play'){if(dt>2)pause();else while(dt>.00001&&mode==='play'){const slice=Math.min(.04,dt);tick(slice);dt-=slice}}
 draw();requestAnimationFrame(frame)}
const scale=Math.min(2,window.devicePixelRatio||1);canvas.width=W*scale;canvas.height=H*scale;ctx.scale(scale,scale);
const stored=profile.run;
const valid=stored&&Number.isInteger(stored.level)&&stored.level>=1&&stored.level<=100&&Array.isArray(stored.balls)&&stored.balls.length&&Number.isFinite(stored.elapsed)&&Number.isFinite(stored.rowClock);
if(valid){({level,phase,seed,score,elapsed,rowClock,current,next,angle}=stored);board=new Map(stored.balls);projectile=stored.projectile||null;hud()}
else reset(Math.min(profile.unlocked,Math.max(1,profile.retry||1)));
dialog(valid?'Resume survival?':'Survival mode',valid?'Level '+level+' · '+score+' points. Your stack is ready.':'Match three. Hold the red line. Clearing the board brings fresh rows.',[[valid?'Continue run':'Play level '+level,resume]]);
draw();last=performance.now();requestAnimationFrame(frame);
