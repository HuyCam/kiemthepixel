// Desktop lacquer panels. Each drawn control has a real HTML button with
// identical bounds. Compact screens use the responsive HTML layout directly.
(() => {
  const {surface,pen,icon,skillIcon,stats,skillOf,bindsOf,cap,schools,need,quests}=VK;
  const cache=new Map();
  const ivory='#fff0cd',gold='#ffda80',brass='#be9456',shade='#100c0b';
  const slots=['s0','s1','s2','s3','potion','elixir','auto'],five=['s0','s1','s2','s3','s4','potion','elixir','auto'];
  const keys={s0:'Q',s1:'W',s2:'E',s3:'R',s4:'C',potion:'H',elixir:'G',auto:'Z'};
  // What a skill on a key says about itself. One that only a battle has is listed apart.
  const skillDef=(p,i)=>VK.arcane?.[i]??skillOf(p,i);
  // The level a skill opens at. A battle hero has levels of his own.
  const openLevel=(p,i)=>VK.openLevel?.(p,i)??skillDef(p,i)?.level??0;
  // Experience toward the next level. A battle hero has a curve of his own, and an end to it.
  function experience(p) {
    const battle=p.kit&&VK.battle;
    if(battle?.next) {
      if(p.level>=battle.TOP)return {value:1,total:1,full:true};
      const {xp,need:total}=battle.next(p);
      return {value:xp,total};
    }
    const total=need(p.level);
    return {value:p.level===cap?total:p.xp,total};
  }
  const commands=['bag','skills','home','options'];
  const coords=(v,max)=>Math.round((v+max)/8);
  // A map without quests has no quest box. A wide one shows its strip, which is HTML, in place of
  // the compass, and the state of the battle in place of the plaque.
  // `extra`: a fifth skill slot, for a battle hero.
  function layout(w,h,place,extra) {
    if(w<935||h<590)return null;
    const center=Math.round(w/2);
    const pos={
      hero:[14,14,260,121],journal:[14,145,245,78],
      location:[center-109,14,218,54],mini:[w-170,h-193,156,179],
      log:[14,h-93,Math.min(center-(extra?266:239),305),79]
    };
    const row=extra?five:slots,left=center-(extra?221:194);
    row.forEach((key,i)=>pos[key]=[left+i*55+(i>row.length-4?8:0),h-75,49,49]);
    commands.forEach((key,i)=>pos[key]=[w-237+i*55,23,50,54]);
    if(place&&!place.quests)delete pos.journal;
    if(place?.wide){delete pos.location;delete pos.mini}
    return pos;
  }
  function panel(w,h,style='wood') {
    const key=style+'/'+w+'/'+h;
    if(cache.has(key))return cache.get(key);
    const g=surface(w,h),{box,trim}=pen(g);
    const grad=g.createLinearGradient(0,0,0,h);
    const sea=style==='sea';
    grad.addColorStop(0,sea?'#20302df8':'#36231cf8');
    grad.addColorStop(.12,sea?'#132424fb':'#251912fa');
    grad.addColorStop(.8,sea?'#111c1ef9':'#160e0bf4');
    grad.addColorStop(1,sea?'#142526fa':'#291a15fb');
    box(0,0,w,h,grad);
    const r=VK.rng(17);
    for(let i=0;i<w*h/36;i++){
      box(1+r()*(w-6),1+r()*(h-4),2+r()*8,1,r()<.5?'#995b3310':'#02010019');
    }
    trim(0,0,w,h,['#160f0d','#95683e','#382219','#180f0e','#906a3d']);
    for(const x of [0,w])for(const y of [0,h]){
      g.save();g.translate(x,y);g.scale(x?-1:1,y?-1:1);
      for(let i=0;i<13;i++)box(0,i,13-i,1,'#362117');
      for(const [v,c] of [[1,'#cb9d62'],[2,'#815631'],[4,'#e8ba71']]){
        box(v,v,17-v*2,1,c);box(v,v,1,17-v*2,c);
      }
      box(6,6,4,4,'#ac733a');box(6,6,3,3,'#f3c575');box(7,7,2,2,'#683c21');
      box(12,4,3,3,brass);box(4,12,3,3,brass);
      g.restore();
    }
    cache.set(key,g.canvas);return g.canvas;
  }
  function graphic(key) {
    if(!cache.has(key))cache.set(key,icon(key));
    return cache.get(key);
  }
  function hud(g,pos,p,ctx) {
    const {lang,log,tasks,chapters,zones,hover,radar,tracking,place=VK.maps.ferry}=ctx;
    const {box,trim}=pen(g);
    const w=g.canvas.width,h=g.canvas.height;
    g.clearRect(0,0,w,h);
    function plaque(x,y,width,height,style) {
      g.save();g.shadowColor='#0704029c';g.shadowBlur=7;g.shadowOffsetY=3;
      g.drawImage(panel(width,height,style),x,y);g.restore();
    }
    function label(str,x,y,size,color=ivory,align='left',max=400,heavy=true){
      g.textAlign=align;g.textBaseline='middle';
      g.font=(heavy?'bold ':'')+size+'px Arial, "DejaVu Sans", sans-serif';
      g.fillStyle='#080409';g.fillText(str,x+1,y+1,max);
      g.fillStyle=color;g.fillText(str,x,y,max);
    }
    function badge(key,x,y,w,h=w) {
      g.drawImage(graphic(key),x,y,w,h);
    }
    function smallTag(x,y,w,caption,fg=gold){
      box(x,y,w,17,'#160f0df2');trim(x,y,w,17,['#906239']);
      label(caption,x+w/2,y+9,11,fg,'center',w-5);
    }
    function meter(x,y,v,max,title,colors) {
      box(x,y,231,15,'#0b0809');trim(x,y,231,15,['#73543b','#110b0b']);
      const n=Math.round(227*v/max);
      const gradient=g.createLinearGradient(x,y,x+227,y);
      gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[1]);
      box(x+2,y+2,n,11,gradient);box(x+2,y+2,n,1,'#ffedc24a');
      label(title,x+116,y+8,11,'#fff7e1','center',220);
    }
    // Portrait and resource bars.
    let [x,y,a,b]=pos.hero;
    plaque(x,y,a,b);
    const s=stats(p);
    box(x+13,y+11,43,43,'#141918');
    badge('portrait'+(p.school||''),x+14,y+12,41);
    trim(x+12,y+10,45,45,['#060706','#daa858','#563b27']);
    label(p.name,x+66,y+22,15,gold,'left',114);
    smallTag(x+189,y+13,55,(lang?'Lv. ':'Cấp ')+p.level);
    label(schools[p.school].name[lang],x+66,y+43,12,'#e4cfb5','left',118);
    label(String(p.coins),x+242,y+43,12,ivory,'right',69);
    badge('coin',x+Math.max(145,221-String(p.coins).length*8),y+35,15);
    const {value,total:xp,full}=experience(p);
    meter(x+14,y+59,p.hp,s.hp,Math.ceil(p.hp)+' / '+s.hp,['#952921','#db5242']);
    meter(x+14,y+77,p.mp,s.mp,Math.ceil(p.mp)+' / '+s.mp,['#273e86','#4a76c6']);
    meter(x+14,y+95,value,xp,full?(lang?'EXP • Max level':'EXP • Cấp tối đa'):'EXP '+value+' / '+xp+'   ('+Math.floor(100*value/xp)+'%)',['#946524','#efb842']);

    if(pos.journal) {
      [x,y,a,b]=pos.journal;plaque(x,y,a,b,'sea');
      badge('scroll',x+11,y+10,24);
      label(chapters[p.quest][lang],x+38,y+23,13,gold,'left',151);
      const total=quests[p.quest][1];
      if(total>1)label(p.count+'/'+total,x+a-13,y+22,12,ivory,'right');
      label(tasks[p.quest][lang],x+14,y+42,12,ivory,'left',a-25,false);
      label(tracking,x+14,y+59,11,'#81d3bb','left',a-58);
      smallTag(x+a-33,y+51,19,'J');
    }

    if(pos.location) {
      [x,y,a,b]=pos.location;
      const region=place.zone(p.x,p.y),safe=place.peaceful(p.x,p.y);
      plaque(x,y,a,b);
      label(zones[region]?.[lang]??'',x+a/2,y+19,15,gold,'center',a-46);
      label(safe?(lang?'Safe zone':'Khu an toàn'):(lang?'Combat zone':'Vùng chiến đấu'),
        x+a/2,y+36,11,safe?'#9ee0ad':'#ffac87','center');
    }

    // Inventory shortcuts.
    [x,y]=pos.bag;plaque(x-9,y-9,233,72);
    commands.forEach((id,i)=>{
      const [x,y,a,b]=pos[id];
      box(x,y,a,b,'#16100c');trim(x,y,a,b,['#956c3c','#402d1c']);
      badge(id,x+10,y+3,30);
      label((lang?['Bag','Skills','Return','Menu']:['Túi đồ','Võ học','Về làng','Cài đặt'])[i],x+25,y+42,11,ivory,'center',46);
      if((id==='skills'&&p.points)||(id==='bag'&&p.bag.length))
        smallTag(x+32,y-2,19,id==='skills'?'+'+p.points:String(p.bag.length));
      if(id==='home'&&p.recallCD>0)smallTag(x+27,y-2,21,Math.ceil(p.recallCD));
    });
    [x,y]=pos.s0;plaque(x-13,y-11,pos.s4?468:413,72);
    (pos.s4?five:slots).forEach((id,i)=>{
      const [x,y,a,b]=pos[id],isSkill=id[0]==='s',bound=isSkill?bindsOf(p)[i]:null,empty=isSkill&&bound==null;
      const level=isSkill&&!empty?openLevel(p,bound):0,locked=p.level<level;
      const cd=empty?0:isSkill?p.cd[bound]||0:id==='potion'?p.potionCD:id==='elixir'?p.elixirCD:0;
      trim(x-1,y-1,a+2,a+2,['#6c4b29','#211912']);
      if(empty)box(x,y,a,b,'#0b0a0bd0');
      else badge(isSkill?skillIcon(p,bound):id,x,y,a);
      if(locked||cd>0){
        box(x,y,a,b,locked?'#0b0a0be0':'#0c070599');
        label(locked?'Lv.'+level:cd.toFixed(1),x+a/2,y+29,12,locked?'#c1a991':ivory,'center');
      }
      smallTag(x-1,y-2,17,keys[id]);
      // Stored charges of a skill that spends them.
      if(isSkill&&!empty&&skillDef(p,bound)?.charged)smallTag(x+28,y+33,22,p.shade,p.shade?'#a0ffe2':ivory);
      if(id==='potion')smallTag(x+28,y+33,22,p.potions,ivory);
      if(id==='elixir')smallTag(x+28,y+33,22,p.elixirs,ivory);
      if(id==='auto'){
        const active=p.auto||p.seeking;
        smallTag(x+11,y+33,38,active?(lang?'ON':'BẬT'):'Auto',active?'#a0ffe2':ivory);
        if(active)trim(x-1,y-1,a+2,b+2,['#95ffd1']);
      }
    });
    [x,y,a,b]=pos.log;plaque(x,y,a,b);
    label(lang?'Journal':'Nhật ký',x+15,y+18,12,gold);
    box(x+14,y+29,a-28,1,'#715435');
    log.slice(-2).forEach((msg,i)=>label(msg,x+14,y+42+i*18,12,i?'#dbc9a7':'#c5deba','left',a-29,false));

    if(pos.mini) {
      // A brass compass rose and enamel bezel around the live radar.
      [x,y,a,b]=pos.mini;
      const cx=x+a/2,cy=y+78;
      g.save();g.translate(cx,cy);
      const circle=(radius,c)=>{
        g.fillStyle=c;g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fill();
      };
      circle(68,'#1b1010');circle(66,'#cd9753');circle(64,'#49321d');
      circle(62,'#286059');circle(58,'#daa566');circle(56,'#402c1b');
      for(let j=0;j<40;j++){
        box(-1,-64,2,j%5?3:6,j%5?'#b8864c':'#fce0a4');g.rotate(Math.PI/20);
      }
      g.save();g.beginPath();g.arc(0,0,53,0,Math.PI*2);g.clip();
      g.drawImage(radar,-53,-53,106,106);g.restore();
      for(let j=0;j<4;j++){
        const {poly}=pen(g);
        poly([-8,-56,0,-78,8,-56,0,-51],'#2c1c14');
        poly([-5,-57,0,-74,5,-57,0,-54],'#b78045');
        poly([-5,-57,0,-74,0,-54],'#ffe09e');g.rotate(Math.PI/2);
      }
      g.restore();
      smallTag(cx-47,y+154,94,coords(p.x,-place.bounds.left)+'  ,  '+coords(p.y,-place.bounds.top));
    }
    if(hover&&pos[hover]){
      const [l,t,r,b]=pos[hover];
      if(hover!=='mini'){box(l+2,t+2,r-4,b-4,'#ffda7711');trim(l+1,t+1,r-2,b-2,['#ecce80'])}
    }
  }
  Object.assign(VK,{layout,hud,experience});
})();
