// Thương Thiên Nhẫn in battle: his set and his ultimate there, Thương Thiên Kiếm Vũ. No DOM.
// It takes the place of Ma Diễm Phá Không, which the adventure keeps, at the same price and with the
// same damage on the foe it is aimed at: half by the volley, half by the great lance.
(() => {
  const {arcane,monsters,stats,gap,dt}=VK,{aim,pay,tell,start}=VK.spells;

  // After `wind` seconds `waves` ranks of lances rush by, one every `every` seconds, from `behind`
  // the hero. The great lance is let go at `great` and lands `fly` later. Rules and picture share these.
  const volley={wind:.55,every:.17,waves:5,pace:620,behind:190,great:1.5,fly:.3};
  // How far ahead of the hero rank `n` is, `age` seconds after the cast; below zero it is behind him.
  volley.front=(n,age)=>volley.pace*(age-volley.wind-volley.every*n)-volley.behind;
  volley.lands=volley.great+volley.fly;

  VK.battle.kits[3]=[{id:'fire',name:['Liệt Hỏa','Raging fire'],main:[1,2,37,96],inner:[35,36],extra:38}];

  // As the shared skills of five ranks grow.
  const grown=(power,rank)=>power*(1+(rank-1)*.18),pct=v=>Math.round(v*100)+'%';
  arcane[96]={name:['Thương Thiên Kiếm Vũ','Heavenly lance storm'],school:3,max:5,cd:15,mp:100,reach:240,lane:78,
    power:.44,last:2.2,area:74,sear:.18,
    words:r=>[volley.waves+' đợt thương khí rực lửa quét thẳng tới trước, mỗi đợt đánh '+pct(grown(arcane[96].power,r))+' công. Sau cùng một ngọn thương rồng lao xuống nổ tung, đánh '+pct(grown(arcane[96].last,r))+' công cả vùng, giảm 18% kháng hỏa và thiêu đốt 4 giây.',
      volley.waves+' ranks of burning lance Qi sweep straight ahead, each for '+pct(grown(arcane[96].power,r))+' attack. Then a dragon lance lands and explodes for '+pct(grown(arcane[96].last,r))+' attack on the whole area, cuts fire resistance by 18% and burns for 4 seconds.'],
    cast(game,p,i,skill,rank) {
      const {target,angle}=aim(game,p,i);
      pay(game,p,i,angle);
      start(p,{i,angle,rank,target:target?.id??null,struck:{}});
      return true;
    },
    step(game,p,a) {
      const skill=arcane[a.i],{reach,lane}=skill,{map}=game;
      a.age+=dt;
      const mark=game.enemies.find(m=>m.id===a.target&&m.hp>0);
      if(a.age<volley.wind-.001) {
        p.attack=Math.max(p.attack,.2);
        return false;
      }
      if(!a.loose) {
        // The volley leaves from wherever he stands by then, and at where his foe is by then.
        if(map.peaceful(p.x,p.y))return true;
        a.loose=true;a.x=p.x;a.y=p.y;
        if(mark&&gap(p,mark)<=reach)a.angle=Math.atan2(mark.y-p.y,mark.x-p.x);
        p.face=Math.cos(a.angle)>=0?1:-1;
        tell(game,p,'loose',a.i,{angle:a.angle});
      }
      if(a.age<volley.great)p.attack=Math.max(p.attack,.2);
      const c=Math.cos(a.angle),s=Math.sin(a.angle),fronts=[];
      for(let n=0;n<volley.waves;n++)fronts.push(volley.front(n,a.age));
      const near=m=>{
        const x=m.x-a.x,y=m.y-a.y,b=monsters[m.kind].body||0,ahead=x*c+y*s;
        return m.hp>0&&ahead>=-12-b&&ahead<=reach+b&&Math.abs(y*c-x*s)<=lane+b&&map.visible(a,m)?ahead-b:null;
      };
      const peace=map.peaceful(p.x,p.y),hits=[];
      if(!peace)for(const m of game.enemies) {
        const ahead=near(m);
        if(ahead===null)continue;
        const passed=fronts.filter(f=>f>-.5&&f>=ahead-.5).length;
        if((a.struck[m.id]||0)>=passed)continue;
        a.struck[m.id]=(a.struck[m.id]||0)+1;
        hits.push([m.x,m.y]);
        game.strike(p,m,grown(skill.power,a.rank),a.i);
      }
      // One event a step however many were struck; the picture shows no more than these.
      if(hits.length)tell(game,p,'pierce',a.i,{angle:a.angle,hits:hits.length>14?hits.filter((_,n)=>n%Math.ceil(hits.length/14)===0):hits});
      if(!a.sent&&a.age>=volley.great-.001) {
        // On his foe if it lives, else on the next one ahead, else on the open road.
        let to=mark&&near(mark)!==null?mark:null,best=Infinity;
        if(!to)for(const m of game.enemies) {
          const ahead=near(m);
          if(ahead!==null&&ahead<best){best=ahead;to=m}
        }
        a.sent=true;a.tx=to?to.x:a.x+c*reach*.55;a.ty=to?to.y:a.y+s*reach*.55;
        tell(game,p,'lance',a.i,{x:a.x,y:a.y,tx:a.tx,ty:a.ty,angle:a.angle});
      }
      if(a.age<volley.lands-.001)return false;
      tell(game,p,'blow',a.i,{x:a.tx,y:a.ty,radius:skill.area});
      if(!peace)for(const m of game.enemies) {
        if(m.hp<=0||gap({x:a.tx,y:a.ty},m)>skill.area||!map.visible(a,m))continue;
        game.strike(p,m,grown(skill.last,a.rank),a.i);
        if(m.hp>0)Object.assign(m,{sear:4,searBy:skill.sear,burn:4,burnNext:1,burnBy:p.id,burnHarm:Math.round(stats(p).atk*.3)});
      }
      return true;
    }
  };
  VK.volley=volley;
})();
