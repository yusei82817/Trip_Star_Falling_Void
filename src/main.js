import { Player, Enemy, Bullet, Particle } from "./entities.js";
import { radialBurst, aimedFan, spiralBurst } from "./patterns.js";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const radarCanvas = document.querySelector("#radar");
const radarCtx = radarCanvas?.getContext("2d");
const radarContact = document.querySelector("#radar-contact");
const realClock = document.querySelector("#real-clock");
const realDate = document.querySelector("#real-date");
const analogCanvas = document.querySelector("#analog-clock");
const analogCtx = analogCanvas?.getContext("2d");
let lastClockSecond = -1;
const RADAR_RANGE = 250;
const logList = document.querySelector("#log-list");
const logState = document.querySelector("#log-state");
const widgetThreat = document.querySelector("#threat-count");
const widgetThreatState = document.querySelector("#threat-state");
const widgetPower = document.querySelector("#widget-power");
const widgetStock = document.querySelector("#widget-stock");
const powerMeter = document.querySelector("#power-meter");
const recordTime = document.querySelector("#record-time");
const recordKills = document.querySelector("#record-kills");
const recordScore = document.querySelector("#record-score");
const flightX = document.querySelector("#flight-x");
const flightY = document.querySelector("#flight-y");
const flightSpeed = document.querySelector("#flight-speed");
const flightHostiles = document.querySelector("#flight-hostiles");
const flightTime = document.querySelector("#flight-time");

const W = canvas.width, H = canvas.height;
const ui = {
  score: document.querySelector("#score"),
  high: document.querySelector("#high-score"),
  stock: document.querySelector("#stock"),
  power: document.querySelector("#power"),
  overlay: document.querySelector("#overlay"),
  title: document.querySelector("#overlay-title"),
  copy: document.querySelector("#overlay-copy"),
  button: document.querySelector("#start-button")
};
const keys = new Set();
let state = "title", player, enemies = [], bullets = [], shots = [], particles = [];
let score = 0, highScore = Number(localStorage.getItem("tsfv-high") || 0);
let elapsed = 0, spawnClock = 0, fireClock = 0, shake = 0, boss = null, bossSpawned = false, lastTime = 0, destroyedCount = 0;
let stars = Array.from({length:105},(_,i)=>({x:Math.random()*W,y:Math.random()*H,s:i%9===0?3:1,v:18+Math.random()*65,tw:Math.random()*6}));
const nebulae=Array.from({length:12},(_,i)=>({x:(i*83+31)%W,y:i*61+20,w:28+(i%4)*13,h:8+(i%3)*5,c:i%2?"#39205d":"#123b58"}));
ui.high.textContent = String(highScore).padStart(6,"0");
function addLog(message,type="system"){
  if(!logList)return;
  const item=document.createElement("li");
  item.className="log-entry "+type;
  const time=document.createElement("time");
  time.textContent=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(Math.floor(elapsed%60)).padStart(2,"0");
  const text=document.createElement("span");
  text.textContent=message;
  item.append(time,text);
  logList.append(item);
  while(logList.children.length>9)logList.firstElementChild.remove();
  logList.scrollTop=logList.scrollHeight;
}


function reset(){
  player = new Player(W/2,H-82); enemies=[]; bullets=[]; shots=[]; particles=[];
  score=0;elapsed=0;spawnClock=.7;fireClock=0;shake=0;boss=null;bossSpawned=false;destroyedCount=0;
  state="playing";ui.overlay.classList.add("hidden");if(logState)logState.textContent="ACTIVE";if(logList)logList.replaceChildren();addLog("出撃シーケンス開始。パイロットリンク確立。","success");updateHud();
}
function updateHud(){
  ui.score.textContent=String(score).padStart(6,"0");
  ui.stock.textContent=String(player?.lives ?? 3).padStart(2,"0");
  ui.power.textContent=String(player?.power ?? 1);
}
function burst(x,y,color="#ff70d9",n=10){
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=30+Math.random()*150;particles.push(new Particle(x,y,Math.cos(a)*v,Math.sin(a)*v,color));}
}
function spawnWave(){
  const lane=45+Math.random()*(W-90), kind=Math.random();
  if(kind<.55){for(let i=0;i<3;i++)enemies.push(new Enemy(lane+(i-1)*58,-25-i*34,"scout",elapsed));}
  else if(kind<.82){for(let i=0;i<5;i++)enemies.push(new Enemy(35+i*102,-25,"weaver",elapsed));}
  else enemies.push(new Enemy(lane,-30,"elite",elapsed));
}
function firePlayer(){
  const spread=player.power>=3?[-12,0,12]:player.power===2?[-7,7]:[0];
  for(const dx of spread)shots.push(new Bullet(player.x+dx,player.y-17,dx*.45,-560,5,"#7dfcff"));
}
function damagePlayer(){
  if(player.invuln>0)return;
  player.lives--;player.invuln=1.65;shake=9;burst(player.x,player.y,"#7dfcff",24);addLog("敵機の弾が直撃したぞ！ 残機 "+String(player.lives).padStart(2,"0"),"damage");
  bullets=bullets.filter(b=>Math.hypot(b.x-player.x,b.y-player.y)>65);
  if(player.lives<=0){state="over";if(logState)logState.textContent="SIGNAL LOST";addLog("機体機能停止。ミッション失敗。","warning");ui.title.innerHTML="SIGNAL<br>LOST";ui.copy.textContent="SCORE "+String(score).padStart(6,"0");ui.button.textContent="RETRY";ui.overlay.classList.remove("hidden");}
  updateHud();
}
function update(dt){
  elapsed+=dt;
  for(const s of stars){s.y+=s.v*dt;if(s.y>H){s.y=0;s.x=Math.random()*W;}s.tw+=dt*2;}
  player.update(dt,keys);
  fireClock-=dt;if(fireClock<=0){firePlayer();fireClock=.115;}
  spawnClock-=dt;
  if(!bossSpawned&&elapsed>43){bossSpawned=true;boss=new Enemy(W/2,-90,"boss",elapsed);enemies.push(boss);addLog("大型敵性反応！ ボス機接近。","boss");}
  if(!boss&&spawnClock<=0){spawnWave();spawnClock=Math.max(.42,1.05-elapsed*.009)+Math.random()*.28;}
  for(const e of enemies)e.update(dt,player,bullets);
  for(const b of bullets)b.update(dt);
  for(const b of shots)b.update(dt);
  for(const p of particles)p.update(dt);
  bullets=bullets.filter(b=>b.life>0&&b.y>-25&&b.y<H+25&&b.x>-25&&b.x<W+25);
  shots=shots.filter(b=>b.life>0&&b.y>-20);
  particles=particles.filter(p=>p.life>0);
  for(const b of shots)for(const e of enemies){if(e.hp>0&&Math.hypot(b.x-e.x,b.y-e.y)<e.radius+5){b.life=0;e.hp--;if(e.hp<=0){destroyedCount++;addLog(e.type==="boss"?"敵大型機を撃墜！見事な戦果だ！":"1機撃墜を確認した！よくやったぞ！",e.type==="boss"?"boss":"success");score+=e.type==="boss"?5000:e.type==="elite"?500:150;burst(e.x,e.y,e.type==="boss"?"#ff5bd6":"#ffbd68",e.type==="boss"?45:14);if(e===boss){boss=null;player.power=Math.min(3,player.power+1);ui.copy.textContent="BOSS CLEARED";addLog("大型敵機を撃破。火力レベル上昇。","success");}updateHud();}break;}}
  for(const b of bullets){if(b.life>0&&Math.hypot(b.x-player.x,b.y-player.y)<b.radius+player.hitRadius)damagePlayer();}
  enemies=enemies.filter(e=>e.hp>0&&e.y<H+70);
  if(shake>0)shake=Math.max(0,shake-35*dt);
}
function draw(){
  ctx.save();if(shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#09091d");bg.addColorStop(.55,"#10112c");bg.addColorStop(1,"#080817");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  for(const n of nebulae){ctx.globalAlpha=.18;ctx.fillStyle=n.c;const y=(n.y+elapsed*7)%H;ctx.fillRect(n.x,y,n.w,n.h);ctx.fillRect(n.x+8,y+5,n.w-12,n.h+5);}ctx.globalAlpha=1;
  for(const s of stars){ctx.globalAlpha=.55+.45*Math.sin(s.tw);ctx.fillStyle=s.s>2?"#b9b2ff":"#6873a9";ctx.fillRect(Math.floor(s.x),Math.floor(s.y),s.s,s.s);}ctx.globalAlpha=1;
  ctx.fillStyle="#ffffff08";for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
  ctx.fillStyle="#252044";ctx.fillRect(5,0,2,H);ctx.fillRect(W-7,0,2,H);ctx.fillStyle="#7165a8";for(let y=18;y<H;y+=48){ctx.fillRect(5,y,2,8);ctx.fillRect(W-7,y,2,8);}
  ctx.strokeStyle="#28234a";ctx.lineWidth=1;for(let y=0;y<H;y+=80){ctx.beginPath();ctx.moveTo(10,y);ctx.lineTo(W-10,y);ctx.stroke();}
  for(const p of particles)p.draw(ctx);
  for(const b of shots)b.draw(ctx);for(const b of bullets)b.draw(ctx);
  for(const e of enemies)e.draw(ctx);
  player.draw(ctx);
  ctx.restore();
  if(state==="paused"){ctx.fillStyle="#050510bb";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.font="bold 28px monospace";ctx.textAlign="center";ctx.fillText("PAUSED",W/2,H/2);}
}
function drawClocks(){
  const now=new Date();
  if(realClock&&now.getSeconds()!==lastClockSecond){
    lastClockSecond=now.getSeconds();
    realClock.textContent=[now.getHours(),now.getMinutes(),now.getSeconds()].map(v=>String(v).padStart(2,"0")).join(":");
    if(realDate)realDate.textContent=now.getFullYear()+"/"+String(now.getMonth()+1).padStart(2,"0")+"/"+String(now.getDate()).padStart(2,"0");
  }
  if(!analogCtx||!analogCanvas)return;
  const c=analogCtx,cx=60,cy=60,r=49;
  c.clearRect(0,0,120,120);c.fillStyle="#0a1020";c.beginPath();c.arc(cx,cy,r+8,0,Math.PI*2);c.fill();
  c.strokeStyle="#53658d";c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();
  for(let i=0;i<60;i++){const a=i*Math.PI/30-Math.PI/2,major=i%5===0,inner=r-(major?8:4);c.strokeStyle=major?"#a99bcf":"#454765";c.lineWidth=major?1.5:1;c.beginPath();c.moveTo(cx+Math.cos(a)*inner,cy+Math.sin(a)*inner);c.lineTo(cx+Math.cos(a)*(r-1),cy+Math.sin(a)*(r-1));c.stroke();}
  const sec=now.getSeconds(),min=now.getMinutes()+sec/60,hr=(now.getHours()%12)+min/60;
  const hand=(value,length,width,color)=>{const a=value*Math.PI/30-Math.PI/2;c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*length,cy+Math.sin(a)*length);c.stroke();};
  hand(hr*5,25,3,"#d8c9ff");hand(min,35,2,"#8cecff");hand(sec,39,1,"#ff79d9");
  c.fillStyle="#75f3ff";c.beginPath();c.arc(cx,cy,3,0,Math.PI*2);c.fill();
}
function drawRadar(){
  if(!radarCtx||!radarCanvas)return;
  const c=radarCtx, w=radarCanvas.width, h=radarCanvas.height, cx=w/2, cy=h/2, radius=76;
  c.clearRect(0,0,w,h);
  c.fillStyle="#080d1a";c.fillRect(0,0,w,h);
  c.save();c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.clip();
  c.strokeStyle="#273653";c.lineWidth=1;
  for(const r of [radius/3,radius*2/3,radius]){c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();}
  c.beginPath();c.moveTo(cx-radius,cy);c.lineTo(cx+radius,cy);c.moveTo(cx,cy-radius);c.lineTo(cx,cy+radius);c.stroke();
  const sweep=(elapsed*1.5)%(Math.PI*2);
  c.fillStyle="#55eaff12";c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,radius,sweep-.42,sweep);c.closePath();c.fill();
  c.strokeStyle="#65eaff99";c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(sweep)*radius,cy+Math.sin(sweep)*radius);c.stroke();
  const plot=(obj,color,size)=>{const dx=(obj.x-(player?.x??W/2))/RADAR_RANGE*radius;const dy=(obj.y-(player?.y??H-82))/RADAR_RANGE*radius;if(Math.hypot(dx,dy)>radius)return false;c.fillStyle=color;c.shadowColor=color;c.shadowBlur=7;c.beginPath();c.arc(cx+dx,cy+dy,size,0,Math.PI*2);c.fill();c.shadowBlur=0;return true;};
  let contacts=0;
  for(const e of enemies){if(plot(e,e.type==="boss"?"#ff75dc":"#ff65a8",e.type==="boss"?4:2.7))contacts++;}
  for(const b of bullets)plot(b,"#ffb46b",1.8);
  c.fillStyle="#75f3ff";c.shadowColor="#75f3ff";c.shadowBlur=10;c.beginPath();c.moveTo(cx,cy-7);c.lineTo(cx-5,cy+5);c.lineTo(cx+5,cy+5);c.closePath();c.fill();c.shadowBlur=0;
  c.restore();
  c.strokeStyle="#5c75a0";c.lineWidth=1;c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.stroke();
  if(radarContact)radarContact.textContent="CONTACTS "+String(contacts).padStart(2,"0");
}
function updateWidgets(){
  const clock=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(Math.floor(elapsed%60)).padStart(2,"0");
  const hostiles=enemies.filter(e=>e.hp>0).length;
  if(widgetThreat)widgetThreat.textContent=String(hostiles).padStart(2,"0");
  if(widgetThreatState)widgetThreatState.textContent=hostiles>8?"HIGH ALERT":hostiles>0?"CONTACT":"CLEAR";
  if(widgetPower)widgetPower.textContent=String(player?.power??1).padStart(2,"0");
  if(widgetStock)widgetStock.textContent=String(player?.lives??3).padStart(2,"0");
  if(powerMeter)powerMeter.style.width=((player?.power??1)/3*100)+"%";
  if(recordTime)recordTime.textContent=clock;
  if(recordKills)recordKills.textContent=String(destroyedCount).padStart(3,"0");
  if(recordScore)recordScore.textContent=String(score).padStart(6,"0");
  if(flightX)flightX.textContent=player?String(Math.round(player.x)).padStart(3,"0"):"---";
  if(flightY)flightY.textContent=player?String(Math.round(player.y)).padStart(3,"0"):"---";
  if(flightSpeed)flightSpeed.textContent=state==="playing"?"ACTIVE":"0.0";
  if(flightHostiles)flightHostiles.textContent=String(hostiles).padStart(2,"0");
  if(flightTime)flightTime.textContent=clock;
}
function frame(now){
  const dt=Math.min((now-lastTime)/1000||0,0.033);lastTime=now;
  if(state==="playing")update(dt);
  draw();drawRadar();drawClocks();updateWidgets();requestAnimationFrame(frame);
}
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys.add(k);if(k==="p"){if(state==="playing")state="paused";else if(state==="paused")state="playing";}});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointermove",e=>{if(!player||state!=="playing")return;const r=canvas.getBoundingClientRect();player.x=Math.max(14,Math.min(W-14,(e.clientX-r.left)*W/r.width));player.y=Math.max(30,Math.min(H-25,(e.clientY-r.top)*H/r.height));});
canvas.addEventListener("pointerdown",()=>{if(state==="playing")keys.add(" ");});
canvas.addEventListener("pointerup",()=>keys.delete(" "));
ui.button.addEventListener("click",()=>reset());
player=new Player(W/2,H-82);requestAnimationFrame(frame);