// The other squads, the three tiers of all seven and the single soldiers of the training panel.
// Loaded after defense.js; no DOM and nothing left to chance. All numbers are drafts.
(() => {
  const {arm,arsenal,monsters,dist,dt}=VK,{away,closest,dummy,less}=VK.defenseTools;
  // The strike a man shows, as long as in defense.js.
  const STRIKE=.35;

  // Wounds up to `most` raiders of `list` on the line from `from` along (ux, uy), the nearest first,
  // `reach` long and `wide` to each side. `mark`, the one aimed at, counts even a step farther.
  function through(d,from,ux,uy,reach,wide,list,mark,harm,via,most) {
    const line=[];
    for(const o of list) {
      if(!(o.hp>0)||dummy(o))continue;
      const x=o.x-from.x,y=o.y-from.y,along=x*ux+y*uy,body=monsters[o.kind].body||0;
      if(o===mark||along>=0&&along<=reach+body&&Math.abs(x*uy-y*ux)<=wide+body)line.push({o,along});
    }
    line.sort((u,v)=>u.along-v.along);
    for(let i=0;i<line.length&&i<most;i++)d.siege.smite(line[i].o,harm,via,from.by??from);
  }
  function thrust(d,a,def,m,list) {
    const long=dist(a,m)||1;
    through(d,a,(m.x-a.x)/long,(m.y-a.y)/long,def.range,12,list,m,Math.round(def.atk*d.banner(a)),a.unit,def.pierce);
  }
  // A bolt flies on past its mark, and lands on the line even if the mark fell first.
  VK.defenseLandings.bolt=(d,s,m)=>{
    const x=s.tx-s.x,y=s.ty-s.y,long=Math.hypot(x,y)||1;
    through(d,s,x/long,y/long,long+60,10,d.game.enemies,m,s.amount,s.unit,arsenal[s.item].pierce);
  };

  // Cavalry: when rested the riders charge what is near their station, strike, and ride back.
  // Between charges they fight by hand like infantry. A rider: `ride` seconds left to reach his
  // `aim`, `back` on the way to his place.
  function ride(d,s,def,crew,list) {
    const {range,harm,shove,every}=def.charge;
    // A standing gate is never crossed.
    const open=m=>m.hp>0&&away(s,m)<=range&&!d.wall(s.road,s.x,m.x);
    // Horses need more room than men: every other rider waits a length behind.
    if(!s.formed) {
      s.formed=true;
      for(let i=1;i<crew.length;i+=2){crew[i].post_x-=34;crew[i].x-=34}
    }
    s.cd=less(s.cd);
    if(!s.cd) {
      const near=list.filter(open);
      if(near.length) {
        s.cd=every;s.shoved=new Set();
        const aimed=new Map();
        for(const a of crew) {
          if(a.stun)continue;
          let best=null,least=Infinity;
          // Spread over them, so that each is ridden down once before any twice.
          for(const m of near) {
            const rank=(aimed.get(m.id)||0)*1000+away(a,m);
            if(rank<least){least=rank;best=m}
          }
          aimed.set(best.id,(aimed.get(best.id)||0)+1);
          a.aim=best.id;a.ride=2.5;a.back=false;
        }
      }
    }
    let near=null;
    for(const a of crew) {
      if(a.stun)continue;
      a.cd=less(a.cd);
      if(a.ride>0) {
        a.ride=less(a.ride);
        const m=list.find(o=>o.id===a.aim&&o.hp>0)||closest(a,list,open);
        if(!m||d.wall(a.road,a.x,m.x)){a.ride=0;a.back=true;continue}
        a.aim=a.foe=m.id;
        if(away(a,m)<=def.range) {
          a.ride=0;a.back=true;a.cd=def.every;a.attack=STRIKE;a.face=m.x<a.x?-1:1;
          const blow=Math.round(harm*d.banner(a));
          for(const o of list) {
            if(!(o.hp>0)||away(a,o)>def.range||d.wall(a.road,a.x,o.x))continue;
            d.siege.smite(o,blow,a.unit,a);
            // Thrown back once a charge, however many ride over him.
            if(o.hp>0&&!s.shoved.has(o.id)){s.shoved.add(o.id);d.shove(o,shove)}
          }
          continue;
        }
        const to={x:m.x+(a.x<=m.x?-18:18),y:m.y+(a.id%3-1)*6},gate=d.wall(a.road,s.x,to.x);
        if(gate)to.x=gate.x+(s.x>gate.x?4:-4);
        a.face=m.x<a.x?-1:1;
        d.walk(a,to,def);
        continue;
      }
      if(a.back) {
        const home={x:a.post_x,y:a.post_y};
        // Whoever stands in his way is fought, not ridden past.
        if(dist(a,home)<=4||closest(a,list,o=>away(a,o)<=def.range))a.back=false;
        else{a.face=home.x<a.x?-1:1;d.walk(a,home,def);continue}
      }
      near??=d.reachable(s,def,list);
      const m=near.find(o=>o.id===a.foe&&o.hp>0)||closest(a,near);
      a.foe=m?.id;
      // `melee` counts the wait down itself.
      if(d.melee(a,def,m))d.siege.smite(m,Math.round(def.atk*d.banner(a)),a.unit,a);
    }
  }

  // Healers strike nobody: each in his turn mends the most hurt soldier or general near him.
  function mend(d,s,def,crew) {
    for(const a of crew) {
      if(a.stun)continue;
      a.cd=less(a.cd);
      d.walk(a,{x:a.post_x,y:a.post_y},def);
      if(!a.moving&&!a.attack)a.face=1;
      if(a.cd)continue;
      let worst=null,least=1;
      for(const o of d.allies) {
        if(!(o.hp>0)||o.down>0||o.hp/o.max>=least||dist(a,o)>def.range)continue;
        least=o.hp/o.max;worst=o;
      }
      // Nobody is hurt: look again soon, not in every step.
      if(!worst){a.cd=5*dt;continue}
      worst.hp=Math.min(worst.max,worst.hp+def.mend);
      a.cd=def.every;a.attack=STRIKE;a.face=worst.x<a.x?-1:1;
      d.game.event('mend',{x:worst.x,y:worst.y});
    }
  }

  // ---- The seven squads ----
  // `prices` of the three tiers. `stand`: how far behind its post a squad takes its station.
  const kinds={
    infantry:{price:[100,300,800],name:['Bộ Binh','Infantry'],
      purpose:['10 lính đao cận chiến, xông ra chặn giặc.','10 swordsmen who step out to meet raiders.']},
    shields:{unit:'shield',price:[150,450,1200],name:['Thuẫn Binh','Shields'],men:5,hp:300,atk:10,range:26,every:1.4,speed:75,guard:.35,stand:24,
      purpose:['5 lính khiên đứng hàng đầu, chịu đòn thay đồng đội.','5 shield men who stand in front and take the blows.']},
    spears:{unit:'spear',price:[200,600,1600],name:['Thương Binh','Spears'],men:8,hp:130,atk:16,range:44,every:1.4,speed:85,pierce:3,hit:thrust,
      purpose:['8 lính thương, mỗi nhát đâm xuyên tối đa ba tên giặc.','8 spearmen whose thrust goes through up to three raiders.']},
    archers:{price:[250,750,2000],name:['Cung Binh','Archers'],
      purpose:['10 cung thủ đứng sau, bắn qua cả cổng.','10 bowmen who shoot from behind, even over the gate.']},
    crossbows:{unit:'crossbow',price:[300,900,2400],name:['Nỏ Binh','Crossbows'],men:5,hp:90,atk:40,range:170,every:2.6,speed:80,arrow:true,pierce:3,land:'bolt',
      purpose:['5 nỏ thủ, mỗi mũi tên xuyên tối đa ba tên giặc.','5 crossbowmen whose bolts go through up to three raiders.']},
    cavalry:{unit:'cavalry',price:[400,1200,3200],name:['Kỵ Binh','Cavalry'],men:5,hp:260,atk:30,range:30,every:1.4,speed:170,act:ride,
      charge:{range:200,harm:60,shove:40,every:8},
      purpose:['5 kỵ binh xung phong đánh bật giặc rồi phi ngựa về.','5 riders who charge, throw raiders back and ride home.']},
    healers:{unit:'healer',price:[350,1050,2800],name:['Y Binh','Healers'],men:3,hp:90,atk:0,range:130,every:1.5,speed:80,mend:18,stand:96,act:mend,
      purpose:['3 thầy thuốc đứng sau, chữa thương cho lính và võ tướng gần đó.','3 healers who mend soldiers and generals close by.']}
  };
  // What tiers 2 and 3 are worth: health (and what a healer mends), and attack.
  const BETTER=[{life:2.5,might:2.7,tag:[' · Bạc Giáp',' · silver']},{life:6,might:6.7,tag:[' · Kim Giáp',' · gold']}];
  const ARCHERS=[{hp:250,atk:40,range:175},{hp:600,atk:100,range:200}];
  for(const [id,{price,...kind}] of Object.entries(kinds)) {
    const family='squad-'+id;
    // Infantry and archers are in the arsenal already and keep what they had.
    const old=arsenal[family];
    const base=old?{...old,purpose:kind.purpose}:{cls:'squad',...kind,price:price[0]};
    if(old)Object.assign(old,{family,tier:1});
    else arm(family,{...base,family,tier:1});
    BETTER.forEach(({life,might,tag},i)=>{
      const def={...base,price:price[i+1],family,tier:i+2,name:base.name.map((n,j)=>n+tag[j]),
        ...(id==='archers'?ARCHERS[i]:{hp:Math.round(base.hp*life),atk:Math.round(base.atk*might),
          ...(base.mend&&{mend:Math.round(base.mend*life)}),
          ...(base.charge&&{charge:{...base.charge,harm:Math.round(base.charge.harm*might)}})})};
      arm(family+'-'+(i+2),def);
    });
    // One man of the first tier, for the training panel; the build menu leaves him out.
    const {family:_,...one}=arsenal[family];
    arm('soldier-'+id,{...one,men:1,price:Math.ceil(one.price/one.men),hidden:true,
      name:[one.name[0]+' (1 lính)',one.name[1]+' (single)']});
  }
})();
