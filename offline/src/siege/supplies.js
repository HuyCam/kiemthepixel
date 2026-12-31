// The supplies of a siege: bought and used at once, at a point, a gate or the hero. There is no
// inventory. What stays on the ground lies in `defense.fields`. No DOM and nothing left to chance.
// All numbers are drafts.
(() => {
  const {arsenal,dt,defenseOrders,defenseTicks}=VK;
  const {away}=VK.defenseTools;
  const MINES=12,MOST=150;
  const MINE={trigger:22,harm:250},FIRE={time:10,harm:30},ICE=5,ZAP={harm:400,daze:1},MEND=.5;
  const RELIEF={item:'squad-infantry',men:10,time:30},HASTE=10;
  // `radius`: how far it reaches, and the circle under the pointer. `aim`: what has to be chosen.
  const supplies={
    'mine':{price:100,radius:60,aim:'ground',name:['Địa Lôi','Mine'],
      purpose:['Chôn trên đường, nổ khi giặc bước tới.','Lies on a road and bursts when a raider steps near.']},
    'fire-powder':{price:150,radius:55,aim:'ground',name:['Hỏa Dược','Fire powder'],
      purpose:['Đốt một vùng đất trong 10 giây.','Sets the ground ablaze for 10 seconds.']},
    'ice-charm':{price:200,radius:80,aim:'ground',name:['Băng Phù','Ice charm'],
      purpose:['Đóng băng giặc trong 5 giây.','Freezes raiders for 5 seconds.']},
    'thunder-charm':{price:250,radius:45,aim:'ground',name:['Lôi Phù','Thunder charm'],
      purpose:['Sét đánh mạnh một chỗ và làm choáng.','Lightning strikes one spot and dazes.']},
    'repair-order':{price:150,radius:30,aim:'gate',name:['Tu Thành Lệnh','Repair order'],
      purpose:['Sửa nửa độ bền cho cổng hỏng gần nhất.','Restores half the health of the nearest hurt gate.']},
    'reinforce-order':{price:300,radius:40,aim:'ground',name:['Viện Binh Lệnh','Reinforcements'],
      purpose:['10 bộ binh đến đánh trong 30 giây.','10 foot soldiers fight here for 30 seconds.']},
    'haste-charm':{price:75,radius:0,aim:'hero',name:['Thần Tốc Phù','Haste charm'],
      purpose:['Nhân vật chạy nhanh hơn 40% trong 10 giây.','Your hero runs 40% faster for 10 seconds.']}
  };
  const OFF_ROAD=['Chỉ đặt được trên đường đang mở','Only on an open road'];

  // The open road under a point, or -1.
  function roadAt(defense,x,y) {
    const {siege}=defense;
    if(!siege.game.map.open(x,y))return -1;
    return siege.roads.findIndex(r=>r.open&&x<=r.entry.x&&Math.abs(y-r.y)<=(r.half??160));
  }
  // Every living raider within `radius` of the point. Dummies are no raiders.
  function raiders(defense,at,radius) {
    return defense.game.enemies.filter(m=>m.hp>0&&!VK.defenseTools.dummy(m)&&away(at,m)<=radius);
  }
  // The standing hurt gate nearest to the point, or null.
  function hurtGate(defense,x=0,y=0) {
    let best=null,least=Infinity;
    for(const o of defense.structures) {
      if(o.cls!=='gate'||!(o.hp>0)||o.hp>=o.max)continue;
      const d=Math.hypot(o.x-x,o.y-y);
      if(d<least){least=d;best=o}
    }
    return best;
  }
  const mines=defense=>defense.fields.reduce((n,f)=>n+(f.kind==='mine'),0);

  // Why `item` cannot be used at (x, y), as ['Việt','English'], or null. Without a point only what
  // holds anywhere is asked. `p` is the hero who uses it.
  VK.Defense.prototype.supplyWhy=function(item,x,y,p,free=false) {
    const def=Object.hasOwn(supplies,item)&&supplies[item],point=x!==undefined||y!==undefined;
    if(!def||point&&!(Number.isFinite(x)&&Number.isFinite(y)))return ['Lệnh không hợp lệ','Invalid command'];
    if(this.over)return ['Trận đã kết thúc','The battle is over'];
    if(!free&&this.silver<def.price)return ['Không đủ Bạc','Not enough silver'];
    if(item==='mine'&&mines(this)>=MINES)return ['Tối đa '+MINES+' địa lôi','At most '+MINES+' mines'];
    if(item==='repair-order'&&!hurtGate(this))return ['Không có cổng nào cần sửa','No gate needs repair'];
    if(item==='reinforce-order'&&this.allies.filter(a=>a.cls==='squad').length+RELIEF.men>MOST)
      return ['Tối đa '+MOST+' lính trên trận','At most '+MOST+' soldiers in the field'];
    if(item==='haste-charm'&&p?.down>0)return ['Bạn đã gục ngã','You have fallen'];
    if(!point||def.aim==='hero')return null;
    if((item==='mine'||item==='reinforce-order')&&roadAt(this,x,y)<0)return OFF_ROAD;
    if(item==='fire-powder'&&!this.game.map.open(x,y))return ['Chỗ này không đốt được','Nothing can burn here'];
    if(item==='ice-charm'||item==='thunder-charm') {
      const near=raiders(this,{x,y},def.radius);
      if(!near.length)return ['Không có giặc trong tầm','No raider in reach'];
      if(item==='ice-charm'&&near.every(m=>VK.monsters[m.kind].immune))return ['Đầu lĩnh không bị đóng băng','A boss cannot be frozen'];
    }
    return null;
  };

  // Ten soldiers who hold no post and leave again.
  function relieve(defense,x,y) {
    const def=arsenal[RELIEF.item],road=roadAt(defense,x,y),{map}=defense.game;
    const squad={id:defense.nextId++,cls:'squad',item:RELIEF.item,road,post:null,spot:null,
      left:RELIEF.men,men:RELIEF.men,x,y,cd:0,leave:RELIEF.time};
    defense.squads.push(squad);
    for(let n=0;n<RELIEF.men;n++) {
      let u=x+8-Math.floor(n/5)*16,v=y+(n%5-2)*13;
      // Nobody lands in a wall, or past a gate from the others.
      if(!map.open(u,v)||defense.wall(road,x,u)){u=x;v=y}
      defense.allies.push({id:defense.nextId++,squad:squad.id,item:RELIEF.item,unit:def.unit,cls:'squad',road,post:null,
        x:u,y:v,post_x:u,post_y:v,hp:def.hp,max:def.hp,face:1,moving:false,attack:0,hit:0,cd:0,down:0});
    }
    defense.fields.push({kind:'relief',x,y,squad:squad.id});
  }

  const uses={
    'mine'(d,p,x,y){d.fields.push({kind:'mine',x,y,road:roadAt(d,x,y),radius:supplies.mine.radius})},
    'fire-powder'(d,p,x,y){d.fields.push({kind:'powder',x,y,radius:supplies['fire-powder'].radius,time:FIRE.time,next:1})},
    'ice-charm'(d,p,x,y){for(const m of raiders(d,{x,y},supplies['ice-charm'].radius))d.freeze(m,ICE)},
    'thunder-charm'(d,p,x,y) {
      for(const m of raiders(d,{x,y},supplies['thunder-charm'].radius)) {
        d.daze(m,ZAP.daze);d.siege.smite(m,ZAP.harm,'thunder');
      }
    },
    'repair-order'(d,p,x,y) {
      const gate=hurtGate(d,x,y);
      gate.hp=Math.min(gate.max,gate.hp+gate.max*MEND);
      d.game.event('repaired',{road:gate.road,post:gate.post,x:gate.x,y:gate.y});
    },
    'reinforce-order'(d,p,x,y){relieve(d,x,y)},
    'haste-charm'(d,p){p.haste=HASTE}
  };
  // Pays for `item` and uses it at once; nothing is taken when it cannot work.
  VK.Defense.prototype.useSupply=function(p,item,x,y,free=false) {
    const hero=Object.hasOwn(supplies,item)&&supplies[item].aim==='hero';
    if(hero){x=p.x;y=p.y}
    const why=this.supplyWhy(item,x??NaN,y??NaN,p,free);
    if(why)return this.siege.refuse(p,...why);
    if(!free)this.silver-=supplies[item].price;
    uses[item](this,p,x,y);
    this.game.event('supply',{item,x,y});
    return true;
  };
  defenseOrders.supply=(defense,p,a)=>defense.useSupply(p,a.item,a.x,a.y);

  // Once a step: mines go off, powder burns, and the reinforcements leave in time.
  defenseTicks.push((defense,field)=>{
    const {game,siege}=defense;
    for(const s of defense.squads) {
      if(s.leave===undefined||(s.leave-=dt)>.001)continue;
      defense.squads=defense.squads.filter(o=>o!==s);
      defense.allies=defense.allies.filter(a=>a.squad!==s.id);
      game.event('relief-left',{x:s.x,y:s.y});
    }
    if(!defense.fields.length)return;
    const gone=new Set();
    for(const f of defense.fields) {
      if(f.kind==='mine') {
        const list=field[f.road]||[];
        if(!list.some(m=>m.hp>0&&away(f,m)<=MINE.trigger))continue;
        for(const m of list)if(m.hp>0&&away(f,m)<=f.radius)siege.smite(m,MINE.harm,'mine');
        gone.add(f);
        game.event('mine-burst',{x:f.x,y:f.y});
      } else if(f.kind==='powder') {
        f.next-=dt;f.time-=dt;
        if(f.next<=.001) {
          f.next+=1;
          for(const list of field)for(const m of list)if(m.hp>0&&away(f,m)<=f.radius)siege.smite(m,FIRE.harm,'fire');
        }
        if(f.time<=.001)gone.add(f);
      } else if(f.kind==='relief'&&!defense.squads.some(s=>s.id===f.squad))gone.add(f);
    }
    if(gone.size)defense.fields=defense.fields.filter(f=>!gone.has(f));
  });

  VK.supplies=supplies;
})();
