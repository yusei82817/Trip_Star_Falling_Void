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
const batteryEls = {state:document.querySelector("#battery-state"),level:document.querySelector("#battery-level"),charging:document.querySelector("#battery-charging"),time:document.querySelector("#battery-time"),fill:document.querySelector("#battery-fill"),support:document.querySelector("#battery-support")};
const networkEls = {state:document.querySelector("#network-state"),type:document.querySelector("#network-type"),online:document.querySelector("#network-online"),downlink:document.querySelector("#network-downlink"),rtt:document.querySelector("#network-rtt"),api:document.querySelector("#network-api")};
const deviceEls = {screen:document.querySelector("#device-screen"),dpr:document.querySelector("#device-dpr"),cores:document.querySelector("#device-cores"),memory:document.querySelector("#device-memory")};
const renderEls = {state:document.querySelector("#render-state"),fps:document.querySelector("#render-fps"),frame:document.querySelector("#render-frame"),viewport:document.querySelector("#render-viewport"),dpr:document.querySelector("#render-dpr"),page:document.querySelector("#render-page")};
const sessionEls = {uptime:document.querySelector("#session-uptime"),heap:document.querySelector("#session-heap"),visible:document.querySelector("#session-visible")};
const storageEls = {state:document.querySelector("#storage-state"),used:document.querySelector("#storage-used"),fill:document.querySelector("#storage-fill"),quota:document.querySelector("#storage-quota"),persisted:document.querySelector("#storage-persisted"),api:document.querySelector("#storage-api")};
const inputEls = {state:document.querySelector("#input-state"),last:document.querySelector("#input-last"),touch:document.querySelector("#input-touch"),pointer:document.querySelector("#input-pointer"),orientation:document.querySelector("#input-orientation")};
const weatherEls = {state:document.querySelector("#weather-state"),location:document.querySelector("#weather-location"),temp:document.querySelector("#weather-temp"),description:document.querySelector("#weather-description"),feels:document.querySelector("#weather-feels"),humidity:document.querySelector("#weather-humidity"),wind:document.querySelector("#weather-wind"),rain:document.querySelector("#weather-rain"),button:document.querySelector("#weather-locate"),note:document.querySelector("#weather-note"),updated:document.querySelector("#weather-updated")};
const qrEls = {state:document.querySelector("#qr-state"),image:document.querySelector("#share-qr"),placeholder:document.querySelector("#qr-placeholder"),url:document.querySelector("#share-url"),note:document.querySelector("#qr-note"),generate:document.querySelector("#qr-generate"),copyUrl:document.querySelector("#qr-copy-url"),copyImage:document.querySelector("#qr-copy-image")};
const ipEls={state:document.querySelector("#ip-state"),address:document.querySelector("#public-ip"),version:document.querySelector("#ip-version"),button:document.querySelector("#ip-fetch"),note:document.querySelector("#ip-note"),updated:document.querySelector("#ip-updated")};
const issEls={state:document.querySelector("#iss-state"),lat:document.querySelector("#iss-lat"),lon:document.querySelector("#iss-lon"),alt:document.querySelector("#iss-alt"),velocity:document.querySelector("#iss-velocity"),time:document.querySelector("#iss-time")};
const itunesEls={state:document.querySelector("#itunes-state"),query:document.querySelector("#itunes-query"),button:document.querySelector("#itunes-search"),results:document.querySelector("#itunes-results"),count:document.querySelector("#itunes-count")};
const marineEls={state:document.querySelector("#marine-state"),wave:document.querySelector("#marine-wave"),period:document.querySelector("#marine-period"),direction:document.querySelector("#marine-direction"),temp:document.querySelector("#marine-temp"),swell:document.querySelector("#marine-swell"),button:document.querySelector("#marine-locate"),note:document.querySelector("#marine-note"),updated:document.querySelector("#marine-updated")};
const airEls={state:document.querySelector("#air-state"),aqi:document.querySelector("#air-aqi"),pm25:document.querySelector("#air-pm25"),pm10:document.querySelector("#air-pm10"),ozone:document.querySelector("#air-ozone"),no2:document.querySelector("#air-no2"),button:document.querySelector("#air-locate"),note:document.querySelector("#air-note"),updated:document.querySelector("#air-updated")};
const quakeEls={state:document.querySelector("#quake-state"),count:document.querySelector("#quake-count"),list:document.querySelector("#quake-list"),updated:document.querySelector("#quake-updated")};

let currentQrUrl="";

let lastInputType="NONE";
const pageStartedAt=performance.now();
let batteryManager=null,measuredFps=0,measuredFrameMs=0,fpsFrames=0,fpsWindowStart=0,lastWidgetPaint=0;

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

// Game audio: files are stored at the repository root.
const startAudio = new Audio("./すたーと.mp3");
const deathAudio = new Audio("./しぼう.mp3");
const firingAudio = new Audio("./れんだー.mp3");
startAudio.preload = "auto";
deathAudio.preload = "auto";
firingAudio.preload = "auto";
firingAudio.loop = true;
firingAudio.volume = 0.65;

function playOneShot(audio) {
  audio.pause();
  audio.currentTime = 0;
  const playback = audio.play();
  if (playback?.catch) playback.catch(() => {});
}
function syncFiringAudio() {
  if (state === "playing") {
    if (firingAudio.paused) {
      const playback = firingAudio.play();
      if (playback?.catch) playback.catch(() => {});
    }
  } else if (!firingAudio.paused) {
    firingAudio.pause();
    firingAudio.currentTime = 0;
  }
}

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
  state="playing";playOneShot(startAudio);syncFiringAudio();ui.overlay.classList.add("hidden");if(logState)logState.textContent="ACTIVE";if(logList)logList.replaceChildren();addLog("出撃シーケンス開始。パイロットリンク確立。","success");updateHud();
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
  if(player.lives<=0){state="over";syncFiringAudio();playOneShot(deathAudio);if(logState)logState.textContent="SIGNAL LOST";addLog("機体機能停止。ミッション失敗。","warning");ui.title.innerHTML="SIGNAL<br>LOST";ui.copy.textContent="SCORE "+String(score).padStart(6,"0");ui.button.textContent="RETRY";ui.overlay.classList.remove("hidden");}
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
function formatDuration(seconds){
 if(!Number.isFinite(seconds)||seconds<0)return "--";
 const total=Math.round(seconds),h=Math.floor(total/3600),m=Math.floor(total%3600/60);
 return h>0?String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"):String(m).padStart(2,"0")+":"+String(total%60).padStart(2,"0");
}
function updateBattery(){
 if(!batteryEls.level)return;
 if(!batteryManager){batteryEls.state.textContent="UNAVAILABLE";batteryEls.level.textContent="N/A";batteryEls.charging.textContent="BATTERY API NOT SUPPORTED";batteryEls.time.textContent="--";batteryEls.support.textContent="NO API";batteryEls.fill.style.width="0%";return;}
 const pct=Math.round(batteryManager.level*100);
 batteryEls.state.textContent=batteryManager.charging?"CHARGING":pct<=15?"LOW POWER":"ON BATTERY";
 batteryEls.level.textContent=pct+"%";
 batteryEls.charging.textContent=batteryManager.charging?"EXTERNAL POWER CONNECTED":"DISCHARGING";
 const remaining=batteryManager.charging?batteryManager.chargingTime:batteryManager.dischargingTime;
 batteryEls.time.textContent=Number.isFinite(remaining)?formatDuration(remaining):"--";
 batteryEls.fill.style.width=pct+"%";batteryEls.fill.dataset.level=pct<=15?"low":pct<=35?"mid":"normal";batteryEls.support.textContent="SUPPORTED";
}
async function initBattery(){
 if(!navigator.getBattery){updateBattery();return;}
 try{batteryManager=await navigator.getBattery();for(const event of ["levelchange","chargingchange","chargingtimechange","dischargingtimechange"])batteryManager.addEventListener(event,updateBattery);updateBattery();}
 catch(error){batteryManager=null;updateBattery();if(batteryEls.support)batteryEls.support.textContent="BLOCKED";}
}
function getConnection(){return navigator.connection||navigator.mozConnection||navigator.webkitConnection||null;}
function updateNetwork(){
 const online=navigator.onLine,connection=getConnection();
 if(networkEls.state)networkEls.state.textContent=online?"ONLINE":"OFFLINE";
 if(networkEls.online)networkEls.online.textContent=online?"NETWORK AVAILABLE":"NO NETWORK";
 if(networkEls.type)networkEls.type.textContent=connection?.effectiveType?.toUpperCase()||"UNKNOWN";
 if(networkEls.downlink)networkEls.downlink.textContent=Number.isFinite(connection?.downlink)?connection.downlink+" Mbps":"N/A";
 if(networkEls.rtt)networkEls.rtt.textContent=Number.isFinite(connection?.rtt)?connection.rtt+" ms":"N/A";
 if(networkEls.api)networkEls.api.textContent=connection?"API ACTIVE":"BASIC STATUS";
}
async function updateStorage(){
 if(!storageEls.used)return;
 if(!navigator.storage?.estimate){storageEls.state.textContent="UNAVAILABLE";storageEls.used.textContent="N/A";storageEls.quota.textContent="N/A";storageEls.persisted.textContent="N/A";storageEls.api.textContent="NO API";return;}
 try{
  const estimate=await navigator.storage.estimate();
  const used=estimate.usage,quota=estimate.quota;
  const mb=value=>(value/1048576).toFixed(1)+" MB";
  storageEls.used.textContent=Number.isFinite(used)?mb(used):"N/A";
  storageEls.quota.textContent=Number.isFinite(quota)?mb(quota):"N/A";
  storageEls.fill.style.width=Number.isFinite(used)&&quota>0?Math.min(100,used/quota*100)+"%":"0%";
  const persisted=await navigator.storage.persisted?.();
  storageEls.persisted.textContent=typeof persisted==="boolean"?(persisted?"YES":"NO"):"N/A";
  storageEls.state.textContent=Number.isFinite(used)&&quota>0?(used/quota>.85?"NEAR LIMIT":"NORMAL"):"LIMIT N/A";
  storageEls.api.textContent="SUPPORTED";
 }catch(error){storageEls.state.textContent="ERROR";storageEls.api.textContent="BLOCKED";}
}
function updateInputWidget(){
 if(!inputEls.last)return;
 inputEls.last.textContent=lastInputType;
 inputEls.touch.textContent=String(navigator.maxTouchPoints??0);
 inputEls.pointer.textContent=matchMedia("(pointer: coarse)").matches?"COARSE":matchMedia("(pointer: fine)").matches?"FINE":"UNKNOWN";
 inputEls.orientation.textContent=screen.orientation?.type||"UNAVAILABLE";
 inputEls.state.textContent="READY";
}
function noteInput(type){
 lastInputType=type;
 updateInputWidget();
}
async function fetchPublicIp(){
 ipEls.state.textContent="CONNECTING";ipEls.button.disabled=true;
 try{const r=await fetch("https://api.ipify.org?format=json");if(!r.ok)throw Error("IP API");const d=await r.json();const ip=String(d.ip||"");if(!ip)throw Error("No IP");ipEls.address.textContent=ip;ipEls.version.textContent=ip.includes(":")?"IPv6":"IPv4";ipEls.state.textContent="ONLINE";ipEls.updated.textContent="UPDATED "+new Date().toLocaleTimeString();ipEls.note.textContent="公開IPアドレスです。画面共有やスクリーンショットで公開しないよう注意。";}
 catch(e){ipEls.state.textContent="ERROR";ipEls.note.textContent="IPアドレスを取得できませんでした。";}finally{ipEls.button.disabled=false;}
}
async function fetchIss(){
 try{const r=await fetch("https://api.wheretheiss.at/v1/satellites/25544");if(!r.ok)throw Error("ISS API");const d=await r.json();issEls.lat.textContent=Number(d.latitude).toFixed(3)+"°";issEls.lon.textContent=Number(d.longitude).toFixed(3)+"°";issEls.alt.textContent=Number(d.altitude).toFixed(1)+" km";issEls.velocity.textContent=Math.round(d.velocity).toLocaleString()+" km/h";issEls.time.textContent="TELEMETRY "+new Date(d.timestamp*1000).toLocaleTimeString();issEls.state.textContent="TRACKING";}
 catch(e){issEls.state.textContent="OFFLINE";issEls.time.textContent="ISS APIへ接続できません。";}
}
function requestEnvironmentalData(kind){
 const button=kind==="marine"?marineEls.button:airEls.button,els=kind==="marine"?marineEls:airEls;
 if(!navigator.geolocation){els.state.textContent="NO GEO API";els.note.textContent="位置情報に非対応のブラウザです。";return;}
 button.disabled=true;els.state.textContent="LOCATION...";
 navigator.geolocation.getCurrentPosition(async pos=>{
  const lat=pos.coords.latitude,lon=pos.coords.longitude;els.state.textContent="FETCHING";
  const vars=kind==="marine"?"wave_height,wave_period,wave_direction,sea_surface_temperature,swell_wave_height":"us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide";
  const base=kind==="marine"?"https://marine-api.open-meteo.com/v1/marine":"https://air-quality-api.open-meteo.com/v1/air-quality";
  try{const r=await fetch(base+"?latitude="+encodeURIComponent(lat)+"&longitude="+encodeURIComponent(lon)+"&current="+encodeURIComponent(vars)+"&timezone=auto");if(!r.ok)throw Error("Open-Meteo API");const d=await r.json(),v=d.current||{};
   const fmt=(x,n=1)=>x!==null&&x!==undefined&&x!==""&&Number.isFinite(Number(x))?Number(x).toFixed(n):"--";
   if(kind==="marine"){marineEls.wave.textContent=fmt(v.wave_height)+" m";marineEls.period.textContent=fmt(v.wave_period)+" s";marineEls.direction.textContent=fmt(v.wave_direction,0)+"°";marineEls.temp.textContent=fmt(v.sea_surface_temperature)+"°C";marineEls.swell.textContent=fmt(v.swell_wave_height)+" m";marineEls.note.textContent="海洋モデルの推定値。陸地付近ではデータがない場合があります。";marineEls.updated.textContent=v.time||"UPDATED";marineEls.state.textContent=Number.isFinite(v.wave_height)?"LIVE":"NO MARINE DATA";}
   else{airEls.aqi.textContent=fmt(v.us_aqi,0);airEls.pm25.textContent=fmt(v.pm2_5)+" μg/m³";airEls.pm10.textContent=fmt(v.pm10)+" μg/m³";airEls.ozone.textContent=fmt(v.ozone)+" μg/m³";airEls.no2.textContent=fmt(v.nitrogen_dioxide)+" μg/m³";airEls.note.textContent="大気質モデルの推定値。測定局の実測値ではありません。";airEls.updated.textContent=v.time||"UPDATED";airEls.state.textContent=Number.isFinite(v.us_aqi)?"LIVE":"NO DATA";}
  }catch(e){els.state.textContent="ERROR";els.note.textContent="データを取得できませんでした。地点・通信状況を確認してください。";}
  finally{button.disabled=false;}
 },err=>{els.state.textContent=err.code===1?"DENIED":"GEO ERROR";els.note.textContent=err.code===1?"位置情報が許可されませんでした。":"現在地を取得できませんでした。";button.disabled=false;},{enableHighAccuracy:false,timeout:12000,maximumAge:300000});
}
async function searchItunes(){
 const term=itunesEls.query.value.trim();if(!term){itunesEls.state.textContent="ENTER QUERY";return;}
 itunesEls.state.textContent="SEARCHING";itunesEls.button.disabled=true;itunesEls.results.textContent="検索中...";
 try{const r=await fetch("https://itunes.apple.com/search?term="+encodeURIComponent(term)+"&entity=song&limit=5&country=JP");if(!r.ok)throw Error("iTunes API");const d=await r.json();itunesEls.results.replaceChildren();itunesEls.count.textContent=(d.resultCount||0)+" RESULTS";
  for(const t of d.results||[]){const a=document.createElement("a");a.className="itunes-result";a.href=t.trackViewUrl||"#";a.target="_blank";a.rel="noopener noreferrer";const img=document.createElement("img");img.src=t.artworkUrl60||"";img.alt="";img.loading="lazy";const box=document.createElement("span");box.className="itunes-track";const title=document.createElement("b");title.textContent=t.trackName||"Unknown Track";const artist=document.createElement("small");artist.textContent=(t.artistName||"Unknown Artist")+" · "+(t.collectionName||"");box.append(title,artist);a.append(img,box);itunesEls.results.append(a);}
  if(!d.resultCount)itunesEls.results.textContent="該当する楽曲がありません。";itunesEls.state.textContent="COMPLETE";
 }catch(e){itunesEls.state.textContent="ERROR";itunesEls.results.textContent="検索APIに接続できませんでした。";}finally{itunesEls.button.disabled=false;}
}
async function fetchEarthquakes(){
 quakeEls.state.textContent="FETCHING";
 try{const r=await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson");if(!r.ok)throw Error("USGS API");const d=await r.json();const events=(d.features||[]).filter(x=>Number(x.properties?.mag)>=2.5).sort((a,b)=>b.properties.time-a.properties.time);quakeEls.count.textContent=String(events.length);quakeEls.list.replaceChildren();
  for(const e of events.slice(0,5)){const li=document.createElement("li");li.className="quake-entry";const mag=document.createElement("b");mag.className="quake-mag";mag.textContent="M"+Number(e.properties.mag).toFixed(1);const details=document.createElement("span");details.className="quake-place";const place=document.createElement("strong");place.textContent=e.properties.place||"Location unavailable";const time=document.createElement("small");time.textContent=new Date(e.properties.time).toLocaleTimeString();details.append(place,time);li.append(mag,details);quakeEls.list.append(li);}
  if(!events.length){const li=document.createElement("li");li.className="widget-note";li.textContent="過去24時間にM2.5以上の記録はありません。";quakeEls.list.append(li);}
  quakeEls.state.textContent="LIVE FEED";quakeEls.updated.textContent="UPDATED "+new Date().toLocaleTimeString();
 }catch(e){quakeEls.state.textContent="ERROR";quakeEls.list.textContent="USGSデータを取得できませんでした。";}
}
function weatherText(code){
 const labels={0:"快晴",1:"晴れ",2:"一部くもり",3:"くもり",45:"霧",48:"着氷性の霧",51:"弱い霧雨",53:"霧雨",55:"強い霧雨",56:"弱い着氷性の霧雨",57:"強い着氷性の霧雨",61:"弱い雨",63:"雨",65:"強い雨",66:"弱い着氷性の雨",67:"強い着氷性の雨",71:"弱い雪",73:"雪",75:"強い雪",77:"霧雪",80:"弱いにわか雨",81:"にわか雨",82:"強いにわか雨",85:"弱いにわか雪",86:"強いにわか雪",95:"雷雨",96:"ひょうを伴う雷雨",99:"強いひょうを伴う雷雨"};
 return labels[code]||"不明な天候";
}
function weatherError(message){
 weatherEls.state.textContent="ERROR";
 weatherEls.description.textContent=message;
 weatherEls.note.textContent="位置情報の許可状態や通信環境を確認してください。";
 weatherEls.updated.textContent="FAILED";
 weatherEls.button.disabled=false;
 weatherEls.button.textContent="もう一度取得";
}
async function loadWeather(position){
 const {latitude,longitude}=position.coords;
 weatherEls.state.textContent="FETCHING";
 weatherEls.location.textContent="LOCATION ACQUIRED";
 weatherEls.description.textContent="天気データを取得中...";
 const endpoint="https://api.open-meteo.com/v1/forecast?latitude="+encodeURIComponent(latitude)+"&longitude="+encodeURIComponent(longitude)+"&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto";
 try{
  const response=await fetch(endpoint);
  if(!response.ok)throw new Error("WEATHER API "+response.status);
  const data=await response.json(),current=data.current;
  if(!current)throw new Error("NO CURRENT WEATHER DATA");
  weatherEls.temp.textContent=Math.round(current.temperature_2m)+"°C";
  weatherEls.description.textContent=weatherText(current.weather_code);
  weatherEls.feels.textContent=Math.round(current.apparent_temperature)+"°C";
  weatherEls.humidity.textContent=Math.round(current.relative_humidity_2m)+"%";
  weatherEls.wind.textContent=Math.round(current.wind_speed_10m)+" km/h";
  weatherEls.rain.textContent=Number(current.precipitation).toFixed(1)+" mm";
  weatherEls.state.textContent="LIVE";
  weatherEls.note.textContent="現在地の座標は保存していません。";
  weatherEls.updated.textContent="UPDATED "+(current.time||"NOW").slice(11,16);
  weatherEls.button.disabled=false;
  weatherEls.button.textContent="天気を再取得";
 }catch(error){weatherError("天気データを取得できませんでした");}
}
function requestLocalWeather(){
 if(!navigator.geolocation){weatherError("このブラウザは位置情報に非対応です");return;}
 weatherEls.button.disabled=true;
 weatherEls.state.textContent="REQUESTING";
 weatherEls.description.textContent="位置情報の許可を待っています";
 weatherEls.note.textContent="ブラウザの許可ダイアログで許可すると天気を取得します。";
 navigator.geolocation.getCurrentPosition(loadWeather,error=>{
  const messages={1:"位置情報の許可がありません",2:"現在地を取得できません",3:"位置情報の取得がタイムアウトしました"};
  weatherError(messages[error.code]||"位置情報を取得できませんでした");
 },{enableHighAccuracy:false,timeout:12000,maximumAge:300000});
}
function currentShareUrl(){return window.location.href;}
function generateShareQr(){
 currentQrUrl=currentShareUrl();
 qrEls.url.textContent=currentQrUrl;
 qrEls.url.title=currentQrUrl;
 const src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&format=png&margin=8&data="+encodeURIComponent(currentQrUrl);
 qrEls.image.src=src;
 qrEls.image.hidden=false;
 qrEls.placeholder.hidden=true;
 qrEls.state.textContent="GENERATED";
 qrEls.note.textContent="このページのURLをQRコード化しました。";
}
async function copyShareUrl(){
 const value=currentShareUrl();
 try{await navigator.clipboard.writeText(value);qrEls.note.textContent="URLをクリップボードにコピーしました。";}
 catch(error){qrEls.note.textContent="URLをコピーできません。HTTPS環境で試してください。";}
}
async function copyQrImage(){
 if(!currentQrUrl)generateShareQr();
 try{
  const response=await fetch(qrEls.image.src);
  if(!response.ok)throw new Error("QR IMAGE FETCH FAILED");
  const blob=await response.blob();
  if(!navigator.clipboard?.write||typeof ClipboardItem==="undefined")throw new Error("IMAGE CLIPBOARD NOT SUPPORTED");
  await navigator.clipboard.write([new ClipboardItem({[blob.type||"image/png"]:blob})]);
  qrEls.note.textContent="QR画像をクリップボードにコピーしました。";
 }catch(error){
  qrEls.note.textContent="QR画像コピーは非対応です。URLコピーは利用できます。";
 }
}
function updateWidgets(now=performance.now()){
 if(now-lastWidgetPaint<400)return;lastWidgetPaint=now;
 const viewport=window.innerWidth+" × "+window.innerHeight,dpr=window.devicePixelRatio||1;
 if(deviceEls.screen)deviceEls.screen.textContent=screen.width+" × "+screen.height;
 if(deviceEls.dpr)deviceEls.dpr.textContent=dpr.toFixed(2)+"x";
 if(deviceEls.cores)deviceEls.cores.textContent=navigator.hardwareConcurrency?String(navigator.hardwareConcurrency):"N/A";
 if(deviceEls.memory)deviceEls.memory.textContent=navigator.deviceMemory?navigator.deviceMemory+" GB":"N/A";
 if(renderEls.fps)renderEls.fps.textContent=measuredFps?measuredFps+" FPS":"-- FPS";
 if(renderEls.frame)renderEls.frame.textContent=measuredFrameMs?measuredFrameMs.toFixed(1)+" ms":"-- ms";
 if(renderEls.viewport)renderEls.viewport.textContent=viewport;
 if(renderEls.dpr)renderEls.dpr.textContent=dpr.toFixed(2)+"x";
 if(renderEls.page)renderEls.page.textContent=document.hidden?"HIDDEN":"VISIBLE";
 if(renderEls.state)renderEls.state.textContent=measuredFps>=50?"STABLE":measuredFps>=30?"BUSY":"LOW FPS";
 if(sessionEls.uptime)sessionEls.uptime.textContent=formatDuration((now-pageStartedAt)/1000);
 const heap=performance.memory?.usedJSHeapSize;
 if(sessionEls.heap)sessionEls.heap.textContent=Number.isFinite(heap)?(heap/1048576).toFixed(1)+" MB":"N/A";
 if(sessionEls.visible)sessionEls.visible.textContent=document.hidden?"HIDDEN":"VISIBLE";
}

function frame(now){
 const rawDelta=lastTime?now-lastTime:0,dt=Math.min(rawDelta/1000||0,0.033);lastTime=now;
 if(rawDelta>0&&rawDelta<250){fpsFrames++;measuredFrameMs=rawDelta;}
 if(!fpsWindowStart)fpsWindowStart=now;
 if(now-fpsWindowStart>=1000){measuredFps=Math.round(fpsFrames*1000/(now-fpsWindowStart));fpsFrames=0;fpsWindowStart=now;}
 if(state==="playing")update(dt);
 syncFiringAudio();
 draw();drawRadar();drawClocks();updateWidgets(now);requestAnimationFrame(frame);
}
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys.add(k);if(k==="p"){if(state==="playing")state="paused";else if(state==="paused")state="playing";}});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointermove",e=>{if(!player||state!=="playing")return;const r=canvas.getBoundingClientRect();player.x=Math.max(14,Math.min(W-14,(e.clientX-r.left)*W/r.width));player.y=Math.max(30,Math.min(H-25,(e.clientY-r.top)*H/r.height));});
canvas.addEventListener("pointerdown",()=>{if(state==="playing")keys.add(" ");});
canvas.addEventListener("pointerup",()=>keys.delete(" "));
ui.button.addEventListener("click",()=>reset());
player=new Player(W/2,H-82);
initBattery();updateNetwork();updateStorage();updateInputWidget();
weatherEls.button?.addEventListener("click",requestLocalWeather);
ipEls.button?.addEventListener("click",fetchPublicIp);
marineEls.button?.addEventListener("click",()=>requestEnvironmentalData("marine"));
airEls.button?.addEventListener("click",()=>requestEnvironmentalData("air"));
fetchIss();fetchEarthquakes();
itunesEls.button?.addEventListener("click",searchItunes);
itunesEls.query?.addEventListener("keydown",e=>{if(e.key==="Enter")searchItunes();});
setInterval(fetchIss,15000);setInterval(fetchEarthquakes,60000);

qrEls.generate?.addEventListener("click",generateShareQr);
qrEls.copyUrl?.addEventListener("click",copyShareUrl);
qrEls.copyImage?.addEventListener("click",copyQrImage);
qrEls.url.textContent=currentShareUrl();

window.addEventListener("pointerdown",e=>noteInput(e.pointerType.toUpperCase()));
window.addEventListener("keydown",()=>noteInput("KEYBOARD"));
screen.orientation?.addEventListener?.("change",updateInputWidget);
setInterval(updateStorage,30000);
window.addEventListener("online",updateNetwork);window.addEventListener("offline",updateNetwork);
const connection=getConnection();connection?.addEventListener?.("change",updateNetwork);
document.addEventListener("visibilitychange",()=>updateWidgets(performance.now()+500));
window.addEventListener("resize",()=>updateWidgets(performance.now()+500));
requestAnimationFrame(frame);