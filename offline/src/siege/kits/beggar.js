// Cái Bang in battle: its set and its two new skills. No DOM.
(() => {
  const {arcane,monsters,stats,dt}=VK,{aim,pay,tell,start,grown}=VK.spells;
  const pct=v=>Math.round(v*1000)/10+'%';

  // Long Chiến Ư Dã: after `wind` seconds one dragon leaves every `every` seconds and runs at
  // `pace`, each down its own `lanes` offset from the aim. The rules and the picture share these.
  const pack={wind:.4,every:.12,pace:420,lanes:[0,-32,32,-64,64]};
  // How far dragon `n` has run, `age` seconds after the cast; below zero while it has not left.
  pack.head=(n,age)=>pack.pace*(age-pack.wind-pack.every*n);

  // The inner art is the five passives of the palm path; only 25 and 26 are new.
  VK.battle.kits[4]=[{id:'dragon',name:['Giáng Long','Dragon-subduing'],
    line:['Cận chiến: chưởng rồng đánh thẳng làm giặc tê liệt, lại giỏi né đòn.','Melee: dragon palms strike straight and paralyse, while he slips past blows.'],
    main:[12,13,15,26],inner:[11,14,16,17,18],extra:25}];

  // Túy Tiên Vọng Nguyệt: more dodge for a while, and health back once a second. Both grow
  // evenly from real rank 1 to 10.
  const dodge=r=>.18+.12*(r-1)/9,mend=r=>.01+.01*(r-1)/9;
  arcane[25]={name:['Túy Tiên Vọng Nguyệt','Drunken immortal gazes at the moon'],school:4,max:10,cd:30,mp:45,reach:0,time:8,state:'sway',
    words:r=>['Bước say '+arcane[25].time+' giây: né đòn thêm '+pct(dodge(r))+' và mỗi giây hồi '+pct(mend(r))+' sinh lực tối đa.',
      'Drunken steps for '+arcane[25].time+' seconds: '+pct(dodge(r))+' more dodge and '+pct(mend(r))+' of maximum health back each second.'],
    cast(game,p,i,skill,rank) {
      pay(game,p,i,p.face===1?0:Math.PI);
      p.sway=skill.time;p.swayBy=dodge(rank);
      p.spells=(p.spells||[]).filter(o=>o.i!==i);
      start(p,{i,next:1,mend:mend(rank)});
      return true;
    },
    // No heal event: eight of them would hide the hero.
    step(game,p,a) {
      a.age+=dt;
      if(a.age>=a.next-.001) {
        a.next++;
        const max=stats(p).hp;
        p.hp=Math.min(max,p.hp+max*a.mend);
      }
      return a.age>=arcane[a.i].time-.001;
    }
  };

  // Five heads run down five lanes and each that passes a foe strikes it, whichever lane it is in.
  // They are seen as one giant dragon and its lightning.
  arcane[26]={name:['Long Chiến Ư Dã','Dragons battle in the wild'],school:4,max:10,cd:28,mp:80,reach:260,lane:80,power:1.8,
    words:r=>['Một con rồng khổng lồ lao thẳng về phía kẻ địch. Rồng và sấm sét đánh mọi kẻ địch trên đường tối đa 5 đòn, mỗi đòn '+pct(grown(arcane[26].power,r))+' công.',
      'A giant dragon charges ahead. It and its lightning strike every foe in the way up to 5 times, each blow for '+pct(grown(arcane[26].power,r))+' attack.'],
    cast(game,p,i,skill,rank) {
      const {angle}=aim(game,p,i);
      pay(game,p,i,angle,{follow:true});
      start(p,{i,angle,power:grown(skill.power,rank),struck:{}});
      return true;
    },
    step(game,p,a) {
      const {reach,lane}=arcane[a.i],{map}=game;
      a.age+=dt;
      if(!a.loose) {
        // Still gathering: the pack is let go from wherever the hero stands by then.
        if(a.age<pack.wind-.001)return false;
        if(map.peaceful(p.x,p.y))return true;
        a.loose=true;a.x=p.x;a.y=p.y;
        tell(game,p,'loose',a.i,{angle:a.angle});
      }
      const c=Math.cos(a.angle),s=Math.sin(a.angle),heads=pack.lanes.map((_,n)=>pack.head(n,a.age));
      if(!map.peaceful(p.x,p.y))for(const m of game.enemies) {
        const x=m.x-a.x,y=m.y-a.y,ahead=x*c+y*s,b=monsters[m.kind].body||0;
        if(m.hp<=0||ahead<-12-b||ahead>reach+b||Math.abs(y*c-x*s)>lane+b||!map.visible(a,m))continue;
        // A little slack: the sum of the steps may fall a hair short.
        const passed=heads.filter(h=>h>-.5&&h>=ahead-b-.5).length;
        if((a.struck[m.id]||0)>=passed)continue;
        a.struck[m.id]=(a.struck[m.id]||0)+1;game.strike(p,m,a.power,a.i);
      }
      return Math.min(...heads)>=reach-.5;
    }
  };
  VK.pack=pack;
})();
