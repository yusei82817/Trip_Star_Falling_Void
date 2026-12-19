export class Player{
  constructor(x,y){this.x=x;this.y=y;this.lives=3;this.power=1;this.speed=265;this.hitRadius=4;this.invuln=0;}
  update(dt,keys){let dx=0,dy=0;if(keys.has("arrowleft")||keys.has("a"))dx--;if(keys.has("arrowright")||keys.has("d"))dx++;if(keys.has("arrowup")||keys.has("w"))dy--;if(keys.has("arrowdown")||keys.has("s"))dy++;const m=Math.hypot(dx,dy)||1;this.x=Math.max(14,Math.min(466,this.x+dx/m*this.speed*dt));this.y=Math.max(28,Math.min(612,this.y+dy/m*this.speed*dt));this.invuln=Math.max(0,this.invuln-dt);}
  draw(c){if(this.invuln>0&&Math.floor(this.invuln*12)%2===0)return;c.save();c.translate(Math.round(this.x),Math.round(this.y));c.fillStyle="#a6ffff";c.fillRect(-3,-17,6,23);c.fillStyle="#62d9ff";c.fillRect(-10,-7,20,12);c.fillStyle="#fff";c.fillRect(-2,-12,4,7);c.fillStyle="#ff70d9";c.fillRect(-2,8,4,7);c.fillStyle="#fff";c.fillRect(-1,-1,2,2);c.restore();}
}
export class Bullet{
  constructor(x,y,vx,vy,r=5,color="#ff6d9d"){this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.radius=r;this.color=color;this.life=5;}
  update(dt){this.x+=this.vx*dt;this.y+=this.vy*dt;this.life-=dt;}
  draw(c){c.fillStyle=this.color;c.fillRect(Math.round(this.x-this.radius/2),Math.round(this.y-this.radius/2),this.radius,this.radius);c.fillStyle="#fff9";c.fillRect(Math.round(this.x-1),Math.round(this.y-1),2,2);}
}
export class Enemy{
  constructor(x,y,type,time){this.x=x;this.y=y;this.type=type;this.age=0;this.hp=type==="boss"?260:type==="elite"?8:3;this.radius=type==="boss"?34:type==="elite"?13:10;this.fire=type==="boss"?.4:.9;this.phase=0;this.origin=x;}
  update(dt,player,bullets,time){this.age+=dt;this.fire-=dt;
    if(this.type==="boss"){this.x=240+Math.sin(this.age*.72)*125;this.y=82+Math.sin(this.age*1.4)*15;if(this.fire<=0){this.phase++;const count=this.phase%3===0?24:13;const speed=this.phase%3===0?145:205;for(let i=0;i<count;i++){const a=i*Math.PI*2/count+this.age*.7;bullets.push(new Bullet(this.x,this.y,Math.cos(a)*speed,Math.sin(a)*speed,5,i%2?"#ff78d2":"#ffbd68"));}this.fire=this.phase%3===0?.85:.48;}}
    else{this.y+= (this.type==="elite"?85:105)*dt;this.x=this.origin+Math.sin(this.age*(this.type==="weaver"?2.7:1.4))* (this.type==="weaver"?30:12);if(this.fire<=0){const a=Math.atan2(player.y-this.y,player.x-this.x);const spread=this.type==="elite"?[-.18,0,.18]:[0];for(const off of spread){const v=this.type==="elite"?190:155;bullets.push(makeBullet(this.x,this.y,Math.cos(a+off)*v,Math.sin(a+off)*v,this.type==="elite"?5:4));}this.fire=this.type==="elite"?.78:1.35;}}
  }
  draw(c){c.save();c.translate(Math.round(this.x),Math.round(this.y));if(this.type==="boss"){c.fillStyle="#4a1c67";c.fillRect(-32,-24,64,48);c.fillStyle="#f35acb";c.fillRect(-25,-30,50,8);c.fillRect(-42,-8,10,25);c.fillRect(32,-8,10,25);c.fillStyle="#fff";c.fillRect(-13,-7,8,8);c.fillRect(5,-7,8,8);c.fillStyle="#ff9be8";c.fillRect(-5,8,10,5);}else{c.fillStyle=this.type==="elite"?"#ffb45d":"#a17aff";c.fillRect(-this.radius,-this.radius,this.radius*2,this.radius*2);c.fillStyle="#fff";c.fillRect(-5,-3,3,3);c.fillRect(2,-3,3,3);c.fillStyle="#2b1748";c.fillRect(-4,4,8,3);}c.restore();if(this.type==="boss"){c.fillStyle="#30213d";c.fillRect(65,18,350,5);c.fillStyle="#ff5bd6";c.fillRect(65,18,350*Math.max(0,this.hp/260),5);}}
}
function makeBullet(x,y,vx,vy,r){return new Bullet(x,y,vx,vy,r,"#ff6d9d");}
export class Particle{constructor(x,y,vx,vy,color){this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.color=color;this.life=.45;}update(dt){this.x+=this.vx*dt;this.y+=this.vy*dt;this.life-=dt;}draw(c){c.globalAlpha=Math.max(0,this.life/.45);c.fillStyle=this.color;c.fillRect(this.x,this.y,3,3);c.globalAlpha=1;}}