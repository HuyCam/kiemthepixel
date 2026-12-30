// The heroes of a battle: levels 1 to 20, the four main skills and the inner art that take points,
// and the extra skill and basic attack that grow by themselves. Only a hero with `p.kit` is touched;
// the adventure never makes one. No DOM and nothing left to chance. All numbers are drafts.
(() => {
  const {skills,heaven,palms,den,swords,sworn,sects,sectOf,monsters,stats,newHero,topRank}=VK;
  // Battle level at which each place opens; the keys of the places that have one.
  const opens={main1:1,main2:4,inner:6,main3:8,extra:10,main4:12};
  const TOP=20,RANKS=5,IDS=102;
  // Real rank behind battle ranks 1 to 5, by how many ranks the skill has.
  const steps={20:[1,5,10,15,20],10:[1,3,5,8,10],9:[1,3,5,7,9],5:[1,2,3,4,5],1:[1,1,1,1,1]};
  // The levels at which the two that take no points reach battle ranks 1 to 5.
  const grows={extra:[10,12,15,18,20],basic:[1,5,10,15,20]};
  // The places that take points, in the order `Spend for me` fills them; a set may have its own `order`.
  const order=['main1','main3','main4','inner','main2'];
  // By school: one or more sets the player chooses from. Skills are global ids.
  const kits={
    1:[{id:'spear',name:['Thương Vương','King of spears'],main:[6,4,8,10],inner:[5,7],extra:9,order:['main1','inner','main3','main4','main2']}],
    3:[{id:'fire',name:['Liệt Hỏa','Raging fire'],main:[1,2,37,3],inner:[35,36],extra:38}],
    5:[{id:'one',name:['Nhân Kiếm','Man and sword'],main:[19,20,21,24],inner:[22],extra:39},
      {id:'rain',name:['Vạn Kiếm','Ten thousand swords'],main:[19,20,21,23],inner:[22],extra:39}]
  };
  const kitOf=p=>p.kit&&kits[p.kit.school]?.find(k=>k.id===p.kit.set);
  const reached=(levels,level)=>levels.filter(l=>l<=level).length;
  // Experience from `level` to the next. All raiders of waves 1 to 9 of stage 1 on one road
  // (6,300) reach level 20 with some 15% to spare.
  const need=level=>60+25*(level-1);
  // What the bar shows; full at the top.
  const next=p=>p.level<TOP?{xp:p.xp,need:need(p.level)}:{xp:need(TOP-1),need:need(TOP-1)};

  // The place of skill `i` in the hero's set, or null.
  function placeOf(p,i) {
    const kit=kitOf(p);
    if(!kit)return null;
    const n=kit.main.indexOf(i);
    return n>=0?'main'+(n+1):kit.inner.includes(i)?'inner':i===kit.extra?'extra':null;
  }
  const openLevel=(p,i)=>opens[placeOf(p,i)];
  // The rank of today's skill list behind what the hero has of skill `i`; 0 while it is closed.
  function rankOf(p,i) {
    const place=placeOf(p,i);
    if(!place)return 0;
    const rank=place==='extra'?reached(grows.extra,p.level):p.kit.ranks[place];
    return rank?steps[topRank(i)][rank-1]:0;
  }
  // What the battle's own passives in the inner art (`gives` by real rank) add to one number.
  const given=(p,what)=>(kitOf(p)?.inner||[]).reduce((n,i)=>n+(VK.arcane[i]?.gives?.(rankOf(p,i))[what]||0),0);
  // The keys Q, W, E, R and, fifth, C. A skill that is not open yet keeps its key.
  function binds(p) {
    const kit=kitOf(p);
    return kit&&[...kit.main,kit.extra];
  }

  // Writes the battle ranks where the rules read ranks. Every other skill is forgotten.
  function sync(p) {
    const kit=kitOf(p),none=list=>list.map(()=>0);
    p.ranks=[reached(grows.basic,p.level),1,1,1];
    p.heaven=none(heaven);p.palms=none(palms);p.swords=none(swords);
    p.arts=Object.fromEntries(Object.values(sects).map(s=>[s.key,none(s.skills)]));
    // Some are the battle's own, which no list holds: `rankOf` answers for those.
    for(const i of [...kit.main,...kit.inner,kit.extra]) {
      if(VK.arcane[i])continue;
      const s=sectOf(i),rank=rankOf(p,i);
      if(s)p.arts[s.key][i-s.first]=rank;
      else if(i>=sworn)p.swords[i-sworn]=rank;
      else if(i>=den)p.palms[i-den]=rank;
      else if(i>=skills.length)p.heaven[i-skills.length]=rank;
      // The four shared skills are never below rank 1.
      else p.ranks[i]=rank||1;
    }
    p.points=p.kit.points;
  }
  const closed=()=>({main1:0,main2:0,main3:0,main4:0,inner:0});
  // A place opens by itself, at rank 1.
  function unlock(p) {
    for(const place of order)if(!p.kit.ranks[place]&&p.level>=opens[place])p.kit.ranks[place]=1;
  }
  function spend(p) {
    const {kit}=p,wanted=kitOf(p).order||order;
    while(kit.auto&&kit.points>0) {
      const place=wanted.find(k=>kit.ranks[k]>0&&kit.ranks[k]<RANKS);
      if(!place)return;
      kit.ranks[place]++;kit.points--;
    }
  }
  // Makes a change to the hero. Nothing is refilled, but a higher maximum adds its difference.
  function change(p,run) {
    const was=stats(p);
    run();
    sync(p);
    const now=stats(p);
    if(!(p.down>0))p.hp=Math.min(now.hp,p.hp+Math.max(0,now.hp-was.hp));
    p.mp=Math.min(now.mp,p.mp+Math.max(0,now.mp-was.mp));
  }
  function refill(p) {
    const s=stats(p);
    p.hp=s.hp;p.mp=s.mp;
  }
  // Level `n` with nothing spent yet, unless the hero spends by itself.
  function atLevel(p,n) {
    p.level=n;p.xp=0;
    p.kit.ranks=closed();
    unlock(p);
    p.kit.points=n;
    spend(p);
    sync(p);
  }

  // What every battle begins with: level 1, plain gear and a few potions. The siege calls it for a
  // new battle; what the hero had under way it has ended already.
  function renew(game,p) {
    if(!p.kit)return;
    const fresh=newHero();
    Object.assign(p,{gear:fresh.gear,bag:[],potions:5,elixirs:5,coins:fresh.coins,kills:0,edge:0,face:1,coat:0,sway:0,swayBy:0,swayPace:0,aegis:0,aegisBy:0,spells:[]});
    // The ids of battle skills go past those of the adventure, and each needs a cooldown.
    while(p.cd.length<IDS)p.cd.push(0);
    atLevel(p,1);
    refill(p);
  }
  function refuse(game,p,vi,en) {
    game.event('refused',{why:[vi,en]},p.id);
    return false;
  }
  const bad=(game,p)=>refuse(game,p,'Lệnh không hợp lệ','Invalid command');
  // A new battle for the hero `p`, with the discipline and set that were chosen.
  function begin(game,p,a) {
    const roads=a.roads??1,kit=Number.isInteger(a.school)&&kits[a.school]?.find(k=>k.id===a.set);
    if(!kit||!game.siege||![1,2,3].includes(roads))return bad(game,p);
    p.school=a.school;p.form=0;p.binds={};
    p.eager=p.immortal=p.endless=false;
    p.kit={school:a.school,set:a.set,ranks:closed(),points:0,auto:false};
    game.siege.restart(roads);
    game.event('begun',{school:a.school,set:a.set});
    return true;
  }

  // Experience for one raider, whoever felled it: every battle hero gets all of it.
  function earn(game,m) {
    const xp=monsters[m.kind].exp;
    if(!xp)return;
    for(const p of game.players) {
      if(!p.kit||p.level>=TOP)continue;
      p.xp+=xp;
      while(p.level<TOP&&p.xp>=need(p.level)) {
        p.xp-=need(p.level);
        change(p,()=>{p.level++;p.kit.points++;unlock(p);spend(p)});
        game.event('level',{id:p.id,level:p.level,x:p.x,y:p.y,points:1});
      }
      if(p.level===TOP)p.xp=0;
    }
  }
  // The player's two commands about points.
  function command(game,p,a) {
    if(!p.kit)return refuse(game,p,'Chỉ dùng được khi đang ở trong trận','Only in a battle');
    if(a.what==='autorank') {
      p.kit.auto=a.on===undefined?!p.kit.auto:!!a.on;
      change(p,()=>spend(p));
      return true;
    }
    if(a.what!=='rank'||!Object.hasOwn(p.kit.ranks,a.place))return bad(game,p);
    const rank=p.kit.ranks[a.place];
    if(!rank)return refuse(game,p,'Đến cấp '+opens[a.place]+' mới mở','Opens at level '+opens[a.place]);
    if(rank>=RANKS)return refuse(game,p,'Đã đạt bậc cao nhất','Already at the top rank');
    if(!(p.kit.points>0))return refuse(game,p,'Đã hết điểm','No points left');
    change(p,()=>{p.kit.ranks[a.place]++;p.kit.points--});
    return true;
  }

  // For the training ground.
  function setLevel(p,n) {
    atLevel(p,n);
    refill(p);
  }
  function master(p) {
    p.level=TOP;p.xp=0;
    for(const place of order)p.kit.ranks[place]=RANKS;
    p.kit.points=0;
    sync(p);
    refill(p);
  }
  function setPoints(p,n) {
    p.kit.points=n;
    change(p,()=>spend(p));
  }

  // PixelLab's ground wave: the circle moves 162 pixels while its radius grows 76 -> 130.
  // Frame 15 is empty. Use the last visible rim for both targeting and the end of travel.
  const qi={
    delay:.09,flat:.64,scale:[1.57,1.64,1.78],duration:[.5,.5,.66],
    rim(n,time) {
      const scale=this.scale[n]*.75,q=Math.min(14/15,Math.max(0,time/this.duration[n]));
      return {center:162*q*scale,radius:(76+54*q)*scale,frame:Math.round(q*15)};
    },
    // In the wave's local coordinates the leading edge at each lateral offset
    // advances monotonically. Sweep the interval between ticks, including the
    // tapered tips (83 degrees) as they widen into a new row.
    crosses(w,m,body) {
      const dx=m.x-w.x,dy=m.y-w.y,x=dx*w.c+dy*w.s;
      if(x<0||x>w.to.center+w.to.radius+body)return false;
      const y=Math.max(0,Math.abs(dy*w.c-dx*w.s)-body)/this.flat;
      const minRadius=y/Math.sin(83*Math.PI/180);
      if(minRadius>w.to.radius)return false;
      const edge=r=>Math.sqrt(Math.max(0,r*r-y*y));
      const first=Math.max(w.from.radius,minRadius);
      const back=w.from.center+3*(first-w.from.radius)+edge(first);
      return x+body>=back-10&&x-body<=w.to.center+edge(w.to.radius);
    }
  };
  const last=qi.rim(2,qi.duration[2]);
  qi.reach=last.center+last.radius;
  VK.battle={qi,opens,TOP,RANKS,steps,kits,need,next,placeOf,openLevel,rankOf,given,binds,begin,renew,earn,command,setLevel,master,setPoints};
})();
