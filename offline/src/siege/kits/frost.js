// Thúy Yên in battle: her set and her three new skills. No DOM. She holds the crowd back: the war
// fan circles her and slows all around, her breath freezes them, and a blizzard stays where the foe
// stood. All numbers are drafts. None of the three ends her hiding, as no skill of hers does.
(() => {
  const {arcane,sects,monsters,gap,dt}=VK;
  const {aim,pay,tell,start,grown}=VK.spells;
  VK.battle.kits[10]=[{id:'ice',name:['Băng Tuyết','Ice and snow'],
    line:['Đánh xa: làm chậm và đóng băng cả bầy giặc.','Ranged: slows and freezes whole crowds of raiders.'],
    main:[80,82,93,95],inner:[81,83],extra:94}];
  const pct=v=>Math.round(v*1000)/10+'%';
  // The sect of a cast event gives her the gesture of the discipline's other skills.
  const gesture=()=>({sect:sects[10].key,k:-1});
  // One blow on everyone `near`, each survivor slowed as the skill says.
  function sweep(game,p,a,near) {
    for(const m of game.enemies)if(m.hp>0&&near(m)) {
      game.strike(p,m,a.power,a.i);
      if(m.hp>0)game.afflict(p,m,arcane[a.i],Math.atan2(m.y-p.y,m.x-p.x));
    }
  }
  // Whether the next of the skill's blows is due.
  const due=a=>{const {delay,every}=arcane[a.i];a.age+=dt;return a.age>=delay+every*a.n-.001};

  arcane[93]={name:['Hàn Băng Phiến Vũ','Dance of the ice fan'],school:10,max:10,cd:10,mp:50,reach:95,
    power:1.2,hits:4,delay:.25,every:.2,slow:.3,slowFor:2,
    words:r=>{const s=arcane[93];return ['Quạt chiến bay quanh người, đánh '+s.hits+' lượt vào mọi kẻ địch xung quanh, mỗi lượt '+pct(grown(s.power,r))+' công và làm chậm '+pct(s.slow)+' trong '+s.slowFor+' giây.',
      'The war fan circles you, striking everyone around '+s.hits+' times for '+pct(grown(s.power,r))+' attack each and slowing them by '+pct(s.slow)+' for '+s.slowFor+' seconds.']},
    cast(game,p,i,skill,rank) {
      const {angle}=aim(game,p,i);
      pay(game,p,i,angle,{...gesture(),follow:true,radius:skill.reach});
      start(p,{i,power:grown(skill.power,rank),n:0});
      return true;
    },
    step(game,p,a) {
      if(!due(a))return false;
      const {reach,hits}=arcane[a.i],{map}=game;
      // Nothing strikes while the hero is in the village.
      if(map.peaceful(p.x,p.y))return true;
      tell(game,p,'blow',a.i,{n:a.n++,follow:true,radius:reach});
      // The fan goes with her: each blow is measured from where she stands by then.
      sweep(game,p,a,m=>gap(p,m)<=reach&&map.visible(p,m));
      return a.n>=hits;
    }
  };

  // Seconds of ice: 1.2 at the first real rank, 2 at the tenth. Elites stay half as long.
  const freeze=rank=>1.2+.8*(rank-1)/9;
  const secs=v=>+v.toFixed(1);
  const held=(game,p,reach)=>game.map.peaceful(p.x,p.y)?[]:
    game.enemies.filter(m=>m.hp>0&&gap(p,m)<=reach&&game.map.visible(p,m)&&!monsters[m.kind].immune&&!(m.dazed>0));
  arcane[94]={name:['Băng Phong Ngưng Khí','Breath sealed in ice'],school:10,max:10,cd:28,mp:45,reach:130,aimed:true,
    words:r=>['Đóng băng mọi kẻ địch quanh mình '+secs(freeze(r))+' giây. Tinh anh chỉ bị một nửa thời gian, trùm không bị đóng băng.',
      'Freezes everyone around you for '+secs(freeze(r))+' seconds. Elites half as long, bosses not at all.'],
    // Auto mode keeps it for a crowd or for one elite.
    wanted:(game,p)=>{const foes=held(game,p,arcane[94].reach);return foes.length>=3||foes.some(m=>!monsters[m.kind].crowd)},
    cast(game,p,i,skill,rank) {
      pay(game,p,i,p.face===1?0:Math.PI,{...gesture(),radius:skill.reach});
      // As the ice that bursts from a wound does: whoever was stunned or frozen a moment ago rests.
      for(const m of held(game,p,skill.reach)) {
        m.frozen=freeze(rank)*(monsters[m.kind].crowd?1:.5);m.dazed=8;m.charge=0;
      }
      return true;
    },
    step:()=>true
  };

  arcane[95]={name:['Thiên Lý Băng Phong','A thousand miles of ice'],school:10,max:10,cd:25,mp:80,reach:170,
    power:.85,area:110,hits:10,delay:.5,every:.25,slow:.35,slowFor:1.5,
    words:r=>{const s=arcane[95];return ['Bão tuyết nổi lên quanh mục tiêu và ở lại đó, đánh '+s.hits+' lần vào mọi kẻ địch trong vùng rất rộng, mỗi lần '+pct(grown(s.power,r))+' công và làm chậm '+pct(s.slow)+'.',
      'A blizzard rises around the target and stays there, striking everyone in a very wide circle '+s.hits+' times for '+pct(grown(s.power,r))+' attack each and slowing them by '+pct(s.slow)+'.']},
    // Aimed as Vạn Kiếm Quy Tông is: at the chosen foe, else the nearest, else a little ahead.
    cast(game,p,i,skill,rank) {
      const {target,angle}=aim(game,p,i);
      const x=target?target.x:p.x+Math.cos(angle)*90,y=target?target.y:p.y+Math.sin(angle)*90;
      pay(game,p,i,angle,{...gesture(),tx:x,ty:y,radius:skill.area});
      start(p,{i,x,y,power:grown(skill.power,rank),n:0});
      return true;
    },
    step(game,p,a) {
      if(!due(a))return false;
      const {area,hits}=arcane[a.i];
      if(game.map.peaceful(p.x,p.y))return true;
      tell(game,p,'blow',a.i,{n:a.n++,x:a.x,y:a.y,radius:area});
      sweep(game,p,a,m=>gap(a,m)<=area);
      return a.n>=hits;
    }
  };
})();
