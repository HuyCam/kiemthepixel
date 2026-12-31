// Ngũ Độc in battle: her set, the skills she already had, Độc Vụ Trận and Ngũ Độc Triều Tông. No DOM.
// Her poison goes on working while she is elsewhere: the fog stays on the road where it was laid,
// and the five poisons fall on the spot that was aimed at. All numbers are drafts.
(() => {
  const {arcane,sects,poison,gap,dt}=VK;
  const {aim,pay,tell,start,grown}=VK.spells;
  VK.battle.kits[9]=[{id:'five',name:['Vạn Độc','Myriad poisons'],
    line:['Đánh xa: rải độc khắp mặt đường, đã đi nơi khác rồi giặc vẫn héo mòn.',
      'Ranged: lays poison on the road, and it keeps working on the raiders after she has moved on.'],
    main:[70,73,72,32],inner:[71],extra:31}];

  // How much the fog slows: 18% at the first real rank, 30% at the tenth.
  const slow=r=>.18+.12*(r-1)/9;
  const pct=v=>+(v*100).toFixed(1)+'%';
  // Where an area skill is laid: at the foe aimed at, else a little ahead.
  function place(game,p,i) {
    const {target,angle}=aim(game,p,i);
    return {angle,x:target?target.x:p.x+Math.cos(angle)*90,y:target?target.y:p.y+Math.sin(angle)*90};
  }
  // `sect` and `k`: the hero makes the gesture, as for a skill of the discipline's list.
  const told=(x,y,radius)=>({sect:sects[9].key,k:-1,tx:x,ty:y,radius});

  // `lasts`, not `time`: auto mode would look for a buff of that name on the hero.
  arcane[31]={name:['Độc Vụ Trận','Poison mist array'],school:9,max:10,cd:28,mp:45,reach:160,radius:85,lasts:8,
    // How long the slow still holds once a raider has left the fog.
    linger:1,
    words:r=>['Phủ sương độc lên đường trong '+arcane[31].lasts+' giây. Kẻ địch trong sương trúng độc và đi chậm '+pct(slow(r))+'. Bá Vương chỉ trúng độc, không bị chậm.',
      'A poison fog lies on the road for '+arcane[31].lasts+' seconds. Raiders in it are poisoned and '+pct(slow(r))+' slower. The Overlord is poisoned but not slowed.'],
    wanted:(game,p)=>!game.map.peaceful(p.x,p.y)&&game.enemies.some(m=>m.hp>0&&gap(p,m)<=arcane[31].reach&&game.map.visible(p,m)),
    cast(game,p,i,skill,rank) {
      const {x,y,angle}=place(game,p,i);
      pay(game,p,i,angle,told(x,y,skill.radius));
      // Only one fog lies at a time.
      p.spells=(p.spells||[]).filter(o=>o.i!==i);
      start(p,{i,x,y,radius:skill.radius,touch:{poison:true,slow:slow(rank),slowFor:skill.linger}});
      return true;
    },
    step(game,p,a) {
      a.age+=dt;
      // Nothing works while the hero is in the village.
      if(game.map.peaceful(p.x,p.y))return true;
      // Poison never stacks, so it may be refreshed often: at once for whoever walks in, and then
      // often enough that the slow never lapses inside.
      for(const m of game.enemies)
        if(m.hp>0&&!(m.slow>.75&&m.venom>poison.time-1)&&gap(a,m)<=a.radius)game.afflict(p,m,a.touch);
      return a.age>=arcane[a.i].lasts-.001;
    }
  };

  arcane[32]={name:['Ngũ Độc Triều Tông','Five poisons pay homage'],school:9,max:10,cd:25,mp:80,reach:170,
    power:1.5,area:100,hits:5,delay:.5,every:.25,
    words:r=>['Bọ cạp, rết, cóc và tắc kè lần lượt xông vào, rồi rắn hổ mang khổng lồ mổ xuống sau cùng. Mỗi con đánh mọi kẻ địch trong vùng rộng một đòn '+pct(grown(arcane[32].power,r))+' công và gây độc.',
      'Scorpion, centipede, toad and gecko charge in one after another, then a giant cobra strikes last. Each strikes everyone in a wide circle for '+pct(grown(arcane[32].power,r))+' attack and poisons them.'],
    // The place is fixed at the cast.
    cast(game,p,i,skill,rank) {
      const {x,y,angle}=place(game,p,i);
      // `follow`: the picture keeps the hero's place, so as never to hide him.
      pay(game,p,i,angle,{...told(x,y,skill.area),follow:true});
      start(p,{i,x,y,radius:skill.area,power:grown(skill.power,rank),n:0});
      return true;
    },
    step(game,p,a) {
      const skill=arcane[a.i];
      a.age+=dt;
      if(a.age<skill.delay+skill.every*a.n-.001)return false;
      if(game.map.peaceful(p.x,p.y))return true;
      tell(game,p,'blow',a.i,{n:a.n++,x:a.x,y:a.y,radius:a.radius});
      for(const m of game.enemies)if(m.hp>0&&gap(a,m)<=a.radius) {
        game.strike(p,m,a.power,a.i);
        if(m.hp>0)game.afflict(p,m,{poison:true});
      }
      return a.n>=skill.hits;
    }
  };
})();
