const px=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
export class Player{
 constructor(x,y){this.x=x;this.y=y;this.lives=3;this.power=1;this.speed=265;this.hitRadius=4;this.invuln=0;this.engine=0;}
 update(dt,keys){let dx=0,dy=0;if(keys.has("arrowleft")||keys.has("a"))dx--;if(keys.has("arrowright")||keys.has("d"))dx++;if(keys.has("arrowup")||keys.has("w"))dy--;if(keys.has("arrowdown")||keys.has("s"))dy++;const n=Math.hypot(dx,dy)||1;this.x=Math.max(16,Math.min(464,this.x+dx/n*this.speed*dt));this.y=Math.max(28,Math.min(612,this.y+dy/n*this.speed*dt));this.invuln=Math.max(0,this.invuln-dt);this.engine+=dt*18;}
 draw(c){if(this.invuln>0&&Math.floor(this.invuln*12)%2===0)return;c.save();c.translate(Math.round(this.x),Math.round(this.y));const f=7+Math.floor((Math.sin(this.engine)+1)*3);px(c,-5,12,10,f,"#ff5e9d");px(c,-3,13,6,f-2,"#ffd27a");px(c,-1,14,2,f-4,"#fff4c2");px(c,-15,1,7,12,"#275d9c");px(c,8,1,7,12,"#275d9c");px(c,-19,8,8,4,"#5fe7ff");px(c,11,8,8,4,"#5fe7ff");px(c,-8,-8,16,19,"#52c9e8");px(c,-5,-15,10,10,"#b4f8ff");px(c,-3,-12,6,6,"#f5ffff");px(c,-12,-1,24,7,"#307aa9");px(c,-4,4,8,8,"#17365f");px(c,-2,-3,4,4,"#fff");px(c,-11,2,4,3,"#ffcf72");px(c,7,2,4,3,"#ffcf72");c.restore();c.save();c.strokeStyle="#8af5ff";c.globalAlpha=.35;c.beginPath();c.arc(this.x,this.y,10,0,Math.PI*2);c.stroke();c.restore();}
}
export class Bullet{
 constructor(x,y,vx,vy,r=5,color="#ff6d9d"){this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.radius=r;this.color=color;this.life=5;}
 update(dt){this.x+=this.vx*dt;this.y+=this.vy*dt;this.life-=dt;}
 draw(c){const x=Math.round(this.x),y=Math.round(this.y),r=this.radius;c.fillStyle=this.color;c.fillRect(x-r/2,y-r/2,r,r);c.fillStyle="#fff";c.fillRect(x-1,y-1,2,2);}
}
export class Enemy{
 constructor(x,y,type){this.x=x;this.y=y;this.type=type;this.age=0;this.hp=type==="boss"?260:type==="elite"?8:3;this.radius=type==="boss"?34:type==="elite"?13:10;this.fire=type==="boss"?.4:.9;this.phase=0;this.origin=x;}
 update(dt,player,bullets){this.age+=dt;this.fire-=dt;if(this.type==="boss"){this.x=240+Math.sin(this.age*.72)*125;this.y=82+Math.sin(this.age*1.4)*15;if(this.fire<=0){this.phase++;const count=this.phase%3===0?24:13,speed=this.phase%3===0?145:205;for(let i=0;i<count;i++){const a=i*Math.PI*2/count+this.age*.7;bullets.push(new Bullet(this.x,this.y,Math.cos(a)*speed,Math.sin(a)*speed,6,i%2?"#ff78d2":"#ffbd68"));}this.fire=this.phase%3===0?.85:.48;}}else{this.y+=(this.type==="elite"?85:105)*dt;this.x=this.origin+Math.sin(this.age*(this.type==="weaver"?2.7:1.4))*(this.type==="weaver"?30:12);if(this.fire<=0){const a=Math.atan2(player.y-this.y,player.x-this.x),spread=this.type==="elite"?[-.18,0,.18]:[0];for(const off of spread){const v=this.type==="elite"?190:155;bullets.push(new Bullet(this.x,this.y,Math.cos(a+off)*v,Math.sin(a+off)*v,this.type==="elite"?5:4,"#ff6d9d"));}this.fire=this.type==="elite"?.78:1.35;}}}
 draw(c){
  const x=Math.round(this.x),y=Math.round(this.y);
  c.save();c.translate(x,y);
  if(this.type==="boss"){
   // Heavy orbital command craft: layered armor, vents and a single reactor seam.
   px(c,-42,-18,84,38,"#211b42");
   px(c,-34,-27,68,12,"#493064");
   px(c,-25,-34,50,8,"#76509a");
   px(c,-18,-39,36,5,"#b47bc8");
   px(c,-52,-9,14,29,"#493064");px(c,38,-9,14,29,"#493064");
   px(c,-45,13,24,10,"#30244f");px(c,21,13,24,10,"#30244f");
   px(c,-31,-2,18,17,"#34305f");px(c,13,-2,18,17,"#34305f");
   px(c,-8,-17,16,30,"#75418f");
   px(c,-3,-12,6,20,"#ff70d5");
   px(c,-1,-9,2,14,"#fff0ff");
   px(c,-48,-25,9,7,"#ff9be3");px(c,39,-25,9,7,"#ff9be3");
   px(c,-28,7,12,4,"#ffbd68");px(c,16,7,12,4,"#ffbd68");
   px(c,-9,22,18,5,"#ff5bd6");
  }else if(this.type==="elite"){
   // Armored interceptor with an offset sensor strip, not a face.
   px(c,-23,-7,46,18,"#713c32");
   px(c,-15,-16,30,12,"#c17a42");
   px(c,-30,-1,10,22,"#a6533b");px(c,20,-1,10,22,"#a6533b");
   px(c,-12,-10,24,5,"#f5b65d");
   px(c,-5,-5,10,3,"#ffe6a2");
   px(c,-17,8,12,6,"#4a2948");px(c,5,8,12,6,"#4a2948");
   px(c,-4,13,8,5,"#ffcb70");
   px(c,-27,-10,6,6,"#ff8d68");px(c,21,-10,6,6,"#ff8d68");
  }else if(this.type==="weaver"){
   // Wide, segmented drone with a single luminous center rail.
   px(c,-25,-5,50,12,"#294d79");
   px(c,-15,-14,30,28,"#456fa7");
   px(c,-31,-12,12,8,"#6f91c9");px(c,19,-12,12,8,"#6f91c9");
   px(c,-22,5,13,8,"#26375f");px(c,9,5,13,8,"#26375f");
   px(c,-3,-11,6,20,"#8cecff");
   px(c,-1,-8,2,13,"#efffff");
   px(c,-35,-2,8,4,"#55c6df");px(c,27,-2,8,4,"#55c6df");
  }else{
   // Compact scout: arrowhead hull and one central energy panel.
   px(c,-16,-4,32,15,"#3d397e");
   px(c,-10,-12,20,10,"#7163b7");
   px(c,-22,2,8,6,"#4aa9c5");px(c,14,2,8,6,"#4aa9c5");
   px(c,-5,-7,10,11,"#9d8bdf");
   px(c,-2,-5,4,7,"#d9faff");
   px(c,-11,10,7,4,"#242c5e");px(c,4,10,7,4,"#242c5e");
   px(c,-2,14,4,4,"#ff8ed2");
  }
  c.restore();
  if(this.type==="boss"){
   c.fillStyle="#211b3b";c.fillRect(65,18,350,6);
   c.fillStyle="#ff5bd6";c.fillRect(65,18,350*Math.max(0,this.hp/260),6);
   c.fillStyle="#ffe5fa";c.fillRect(65,18,350*Math.max(0,this.hp/260),1);
  }
 }
}
export class Particle{constructor(x,y,vx,vy,color){this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.color=color;this.life=.45;this.size=Math.random()<.3?4:2;}update(dt){this.x+=this.vx*dt;this.y+=this.vy*dt;this.life-=dt;}draw(c){c.globalAlpha=Math.max(0,this.life/.45);c.fillStyle=this.color;c.fillRect(Math.round(this.x),Math.round(this.y),this.size,this.size);c.globalAlpha=1;}}
