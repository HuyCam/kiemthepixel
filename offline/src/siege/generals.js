// Six more generals, and orders for all seven. Dev only, loaded after defense.js. No DOM and nothing
// left to chance. All numbers are drafts.
// A general's squad keeps his station (`road`, `post`, `x`, `y`), which stays his in every order, and
// his `order`. The man's `road` is the one he stands on, his `post` is null while he roams, and
// `post_x`, `post_y` are where his order takes him: the core's `melee` walks him there.
(() => {
  const {arsenal,arm,defenseOrders,defenseTicks,dist,follow,dt}=VK;
  const {away,closest,less}=VK.defenseTools;
  const ORDERS=['hold','advance','follow','retreat'];
  // How far one at his place goes for a raider, how near one must be to stop him on the way, and
  // how many raiders set off his ultimate.
  const GUARD=110,CONTACT=40,CROWD=3,STRIKE=.35;
  // The hero outruns his generals, so one who follows from far off hurries.
  const HURRY=190,AURA=150;

  // Whom he goes for now.
  function near(d,a,s,def,list) {
    const {order}=s,anchor={x:a.post_x,y:a.post_y},settled=dist(a,anchor)<=(order==='follow'&&def.ranged?CONTACT:GUARD);
    let home=a,radius;
    if(order==='advance')radius=Math.max(GUARD,def.ranged?def.range:0);
    // On the way only what is in it stops him; falling back, he breaks away from everything.
    else if(!settled)radius=order==='retreat'?0:CONTACT;
    else if(order==='retreat')radius=def.ranged?110:60;
    else{home=anchor;radius=Math.max(order==='follow'?80:GUARD,def.ranged?def.range:0)}
    return list.filter(m=>{
      if(!(m.hp>0)||away(home,m)>radius)return false;
      // Arrows fly over our gates. A blade reaches only those close to one.
      if(def.ranged)return true;
      const gate=d.wall(a.road,home.x,m.x);
      return !gate||Math.abs(m.x-gate.x)<=Math.max(def.range,48)-6;
    });
  }
  // Toward `to`, around whatever stands in the way. Our own gates let him through.
  function go(d,a,to) {
    const {map,tick}=d.game,pace=(a.pace||arsenal[a.item].speed)*dt;
    let next=to;
    if(map.visible(a,to))a.way=null;
    else {
      // A new route only now and then, for the search may cross the whole map: seldom for a target
      // far off, and not for all generals in the same step.
      const stale=(tick+a.id*3)%10===0&&a.way&&(!a.way.length||dist(a.wayTo,to)>Math.max(48,dist(a,to)/5));
      if(!a.way||stale){a.way=map.path(a,to);a.wayTo={x:to.x,y:to.y}}
      while(a.way.length&&dist(a,a.way[0])<pace)a.way.shift();
      next=a.way[0]||to;
    }
    follow(map,a,next,pace);
    a.moving=true;
  }
  // The ultimate by itself when raiders crowd him, else his attack.
  function lead(d,a,s,def,list) {
    const {ult}=def;
    a.sweep=less(a.sweep);
    if(!a.sweep) {
      const close=list.filter(m=>m.hp>0&&away(a,m)<=ult.radius);
      if(close.length>=CROWD) {
        a.sweep=ult.every;a.cd=def.every;a.attack=STRIKE;
        d.game.event('ultimate',{x:a.x,y:a.y,unit:a.unit,radius:ult.radius});
        ult.cast(d,a,close);
        return;
      }
    }
    const reach=def.near(d,a,s,def,list);
    const m=reach.find(o=>o.id===a.foe&&o.hp>0)||closest(a,reach);
    a.foe=m?.id;
    if(!d.melee(a,def,m))return;
    if(def.ranged)d.shoot(a.unit,a,m,def.atk);
    else d.siege.smite(m,def.atk,a.unit,a);
  }

  const general=(id,price,name,purpose,def)=>
    arm(id,{cls:'general',unit:id,men:1,price,name,purpose,lead,near,go,...def,aura:{radius:AURA,...def.aura}});
  general('thiet-son',1000,['Thiết Sơn','Thiet Son'],
    ['Tướng hộ vệ, che chở quân gần bên và kéo giặc đánh vào mình.','A guardian. He shields those near him and draws the raiders onto himself.'],
    {hp:3000,atk:25,range:34,every:1.4,speed:90,aura:{guard:.2},
      // `iron`: seconds he takes 70% less, and those within `lure` turn on him (see defense.js).
      ult:{every:20,radius:120,cast(d,a){a.iron=6;a.lure=120}}});
  general('han-tuyet',1500,['Hàn Tuyết','Han Tuyet'],
    ['Nữ tướng băng giá, đóng băng giặc vây quanh.','An ice general who freezes the raiders around her.'],
    {hp:1300,atk:40,range:50,every:1.2,speed:110,aura:{more:1.1},
      ult:{every:18,radius:100,cast(d,a,close){for(const m of close){d.siege.smite(m,80,a.unit,a);if(m.hp>0)d.freeze(m,3)}}}});
  general('xich-viem',1500,['Xích Viêm','Xich Viem'],
    ['Tướng lửa cầm thương, thiêu cháy cả đám giặc.','A fire spearman who sets a crowd of raiders alight.'],
    {hp:1500,atk:45,range:45,every:1.2,speed:115,aura:{more:1.1},
      ult:{every:16,radius:90,cast(d,a,close){for(const m of close){d.siege.smite(m,120,a.unit,a);if(m.hp>0)d.scorch(m,25,4)}}}});
  general('than-tien',1200,['Thần Tiễn','Than Tien'],
    ['Thần xạ thủ bắn rất xa, tiếp sức cho quân gần bên.','A master archer with a long reach. Soldiers near him hit harder.'],
    {hp:1000,atk:70,range:230,every:1.5,speed:100,ranged:true,aura:{more:1.15},
      ult:{every:15,radius:230,cast(d,a,close) {
        close.sort((u,v)=>away(a,u)-away(a,v));
        for(const m of close.slice(0,5))d.shoot(a.unit,a,m,140);
      }}});
  general('bach-lien',1500,['Bạch Liên','Bach Lien'],
    ['Y nữ hoa sen, hồi máu cho quân và tướng ở gần.','A lotus healer for the soldiers and generals near her.'],
    {hp:1200,atk:20,range:120,every:1.4,speed:105,ranged:true,aura:{heal:8},
      ult:{every:20,radius:AURA,cast(d,a){for(const o of d.allies)if(o.hp>0&&dist(a,o)<=AURA)o.hp=Math.min(o.max,o.hp+150)}}});
  general('loi-chan',2000,['Lôi Chấn','Loi Chan'],
    ['Đại tướng sấm sét, làm giặc choáng váng và dạt ra xa.','A thunder general who stuns the raiders and throws them back.'],
    {hp:2000,atk:70,range:40,every:1.8,speed:105,aura:{more:1.15},
      ult:{every:18,radius:90,cast(d,a,close) {
        for(const m of close){d.siege.smite(m,150,a.unit,a);if(m.hp>0){d.daze(m,1.5);d.shove(m,50)}}
      }}});
  // Triệu Phong keeps his numbers, thrust and sweep; he only learns the orders.
  Object.assign(arsenal['trieu-phong'],{near,go});

  // Before the Hall, where the middle track of road `r` ends.
  function haven(r) {
    const line=r.track(3),[x,y]=line[line.length-1],[u,v]=line[line.length-2],long=Math.hypot(u-x,v-y)||1;
    return {x:x+(u-x)/long*40,y:y+(v-y)/long*40};
  }
  // Where his order takes him this step, and which road he stands on.
  function steer(d,s,a,field,n) {
    const {game,siege}=d,{roads}=siege,{map}=game,court=roads[s.road].posts[0]-350;
    if(a.x>court) {
      let best=s.road;
      for(let i=0;i<roads.length;i++)if(Math.abs(a.y-roads[i].y)<Math.abs(a.y-roads[best].y))best=i;
      a.road=best;
    } else {
      // In the courtyard the roads meet: he is on the road of whoever is closest to him.
      let best=null,least=250;
      for(const list of field){const m=closest(a,list);if(m&&away(a,m)<least){least=away(a,m);best=m}}
      a.road=best?d.roadOf(best):s.road;
    }
    // Those bound for one place stand side by side.
    const beside=(n-1)*28;
    let {x,y}=s,hurry=0;
    if(s.order==='advance') {
      // Up his road, to its next standing gate or its outermost post.
      const r=roads[s.road],from=a.road===s.road&&a.x>court?a.x:0;
      x=r.posts[r.posts.length-1];y=r.y+beside;
      for(const o of d.structures)if(o.cls==='gate'&&o.hp>0&&o.road===s.road&&o.x>from)x=Math.min(x,o.x-30);
    } else if(s.order==='follow') {
      const hero=game.players.find(p=>p.id===s.who),far=hero&&!(hero.down>0)?dist(a,hero):0;
      if(far>60) {
        x=hero.x+(a.x-hero.x)/far*45;y=hero.y+(a.y-hero.y)/far*45;
        if(!map.open(x,y)){x=hero.x;y=hero.y}
        if(far>100)hurry=HURRY;
      } else{x=a.x;y=a.y}
    } else if(s.order==='retreat') {
      x=s.haven.x;y=s.haven.y+(map.open(x,s.haven.y+beside)?beside:0);
    }
    a.post_x=x;a.post_y=y;a.post=s.order==='hold'?s.post:null;
    a.pace=Math.max(arsenal[s.item].speed,hurry);
  }
  defenseTicks.push((d,field)=>{
    let n=0;
    for(const s of d.squads) {
      if(s.cls!=='general')continue;
      const a=d.allies.find(o=>o.squad===s.id);
      if(a.iron)a.iron=less(a.iron);
      // Fallen: he rises at his station and holds it.
      if(a.down>0) {
        s.order='hold';
        Object.assign(a,{post_x:s.x,post_y:s.y,road:s.road,post:s.post,iron:0,way:null});
        n++;
      } else steer(d,s,a,field,n++);
    }
    // Bạch Liên's aura mends.
    if(!d.chiefs.some(c=>arsenal[c.item].aura.heal))return;
    for(const a of d.allies) {
      if(!(a.hp>0)||a.hp>=a.max)continue;
      const heal=d.aura(a,'heal');
      if(heal)a.hp=Math.min(a.max,a.hp+heal*dt);
    }
  });

  // `{what:'order',item,order,road?,post?}`. Road and post move his station, with `hold` alone.
  defenseOrders.order=(d,p,a)=>{
    const {siege,game}=d,no=(vi,en)=>siege.refuse(p,vi,en);
    if(!ORDERS.includes(a.order))return no('Lệnh không hợp lệ','Invalid command');
    const s=d.squads.find(o=>o.cls==='general'&&o.item===a.item);
    if(!s)return no('Võ tướng chưa ra trận','That general is not in the field');
    const man=d.allies.find(o=>o.squad===s.id);
    if(man.down>0&&a.order!=='hold')return no('Võ tướng đang trọng thương','The general is still recovering');
    if(a.order==='hold'&&(a.road!==undefined||a.post!==undefined)) {
      const r=Number.isInteger(a.road)?siege.roads[a.road]:null,x=r&&Number.isInteger(a.post)?r.posts[a.post]:undefined;
      if(x===undefined)return no('Lệnh không hợp lệ','Invalid command');
      if(!r.open)return no('Đường này đang đóng','This road is closed');
      const there=d.at(a.road,a.post).general;
      if(there&&there!==s)return no('Chốt này đã có tướng','Another general holds that post');
      Object.assign(s,{road:a.road,post:a.post,x:x-34,y:r.y});
    }
    if(a.order==='retreat')s.haven=haven(siege.roads[s.road]);
    s.order=a.order;s.who=p.id;man.way=null;
    game.event('ordered',{item:s.item,order:s.order,road:s.road,post:s.post});
    return true;
  };
})();
