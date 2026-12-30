// Nga Mi in battle: her set and her two new skills. No DOM. She keeps herself and the soldiers
// alive: Phổ Độ Chúng Sinh gives back health at once, and Kim Đỉnh Phật Quang is a golden lotus
// that stays where the foe stood and strikes all within it. All numbers are drafts.
(() => {
  const {arcane,sects,gift,gap,dist,nearest,stats,dt}=VK;
  const {pay,tell,start,grown}=VK.spells;
  VK.battle.kits[8]=[{id:'lotus',name:['Phật Quang','Buddha light'],
    line:['Đánh xa: giữ mạng cho mình và quân ta, nở sen vàng giữa bầy giặc.',
      'Ranged: keeps herself and the soldiers alive, and opens a golden lotus among the raiders.'],
    main:[60,62,64,28],inner:[61,63],extra:27}];

  // The share of maximum health given back: 15% at the first real rank, 25% at the tenth.
  const share=rank=>.15+.1*(rank-1)/9;
  const pct=v=>+(v*100).toFixed(1)+'%';
  // Our soldiers and generals. There are none without a siege, and a fallen general is not one.
  const men=game=>game.siege?.defense?.allies.filter(a=>a.hp>0&&!(a.down>0))||[];
  // Diệp Để Tàng Hoa: how much farther and wider her attacking skills go.
  const span=p=>1+gift.underLeaves(p.arts?.[sects[8].key]?.[3]||0).span;

  arcane[27]={name:['Phổ Độ Chúng Sinh','Salvation for all beings'],school:8,max:10,cd:30,mp:50,reach:160,
    words:r=>['Hồi ngay '+pct(share(r))+' sinh lực tối đa cho bạn, đồng đội, lính và tướng ta ở gần. Không sửa được cổng, tháp và Đại Đường.',
      'At once gives you, other heroes, soldiers and generals nearby '+pct(share(r))+' of their maximum health back. Gates, towers and the Clan Hall are not repaired.'],
    // Auto mode saves it for when it is needed.
    wanted:(game,p)=>p.hp<stats(p).hp*.7||men(game).some(a=>a.hp<a.max*.6&&dist(p,a)<=arcane[27].reach),
    cast(game,p,i,skill,rank) {
      // The places of those who gained health, for the picture. `self` is the caster.
      const healed=[],part=share(rank);
      const mend=(o,max)=>{
        if(!(o.hp>0)||o.down>0||o.hp>=max||dist(p,o)>skill.reach)return;
        o.hp=Math.min(max,o.hp+max*part);
        healed.push({x:o.x,y:o.y,...(o===p&&{self:true})});
      };
      // The hero first, so that the picture never leaves her out.
      for(const q of [p,...game.players.filter(q=>q!==p)])mend(q,stats(q).hp);
      for(const a of men(game))mend(a,a.max);
      // `sect` and `k`: she makes her open-palm gesture, as for a skill of the discipline's list.
      // The wave stays where it was cast (`cx`, `cy`), her own gleam goes with her.
      pay(game,p,i,p.face===1?0:Math.PI,{sect:sects[8].key,k:-1,follow:true,cx:p.x,cy:p.y,radius:skill.reach,healed});
      return true;
    },
    step:()=>true
  };

  arcane[28]={name:['Kim Đỉnh Phật Quang','Golden summit, Buddha light'],school:8,max:10,cd:25,mp:80,reach:170,
    power:1.15,area:100,hits:8,delay:.5,every:.2,
    words:r=>['Đài sen vàng nở dưới chân mục tiêu và ở lại đó, đánh '+arcane[28].hits+' lần vào mọi kẻ địch trong vùng rộng, mỗi lần '+pct(grown(arcane[28].power,r))+' công.',
      'A golden lotus opens under the target and stays there, striking everyone in a wide circle '+arcane[28].hits+' times for '+pct(grown(arcane[28].power,r))+' attack each.'],
    // Aimed as Vạn Kiếm Quy Tông is: at the chosen foe, else the nearest, else a little ahead.
    cast(game,p,i,skill,rank) {
      const wide=span(p),far=skill.reach*wide,{map}=game;
      const foes=map.peaceful(p.x,p.y)?[]:game.enemies.filter(m=>m.hp>0&&gap(p,m)<=far&&map.visible(p,m));
      const target=foes.find(m=>m.id===p.focus)||nearest(p,foes);
      const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.face===1?0:Math.PI;
      if(target)p.face=Math.cos(angle)>=0?1:-1;
      const x=target?target.x:p.x+Math.cos(angle)*90,y=target?target.y:p.y+Math.sin(angle)*90,radius=skill.area*wide;
      pay(game,p,i,angle,{sect:sects[8].key,k:-1,tx:x,ty:y,radius});
      start(p,{i,x,y,radius,power:grown(skill.power,rank),n:0});
      return true;
    },
    step(game,p,a) {
      const skill=arcane[a.i];
      a.age+=dt;
      if(a.age<skill.delay+skill.every*a.n-.001)return false;
      // Nothing strikes while the hero is in the village.
      if(game.map.peaceful(p.x,p.y))return true;
      tell(game,p,'blow',a.i,{n:a.n++,x:a.x,y:a.y,radius:a.radius});
      for(const m of game.enemies)if(m.hp>0&&gap(a,m)<=a.radius)game.strike(p,m,a.power,a.i);
      return a.n>=skill.hits;
    }
  };
})();
