// Input, HUD, menus, solo saves and the co-op client.
(() => {
  'use strict';
  const {Game,View,skills,schools,embers,forms,reaver,bloom,heaven,palms,den,gift,cap,skillOf,rankOf,topRank,castable,bindsOf,skillIcon,npcs,stats,cost,sale,gearValue,quests,need,zone,nearest,dist,iconURL}=VK;
  const $=s=>document.querySelector(s);
  const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const key='vankiem.solo.v1';
  function read(k) {
    try{return JSON.parse(localStorage.getItem(k))}catch{return null}
  }
  function write(k,v) {
    try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}
  }
  // Set by `npm run dev`, never by `npm start` or a production build.
  const dev=import.meta.env.MODE==='dev';
  if(dev)VK.toughen();
  const solo=new Game(),hero=solo.add('solo',read(key));
  solo.cheats=dev;
  let lang=read('vankiem.lang')===1?1:0,sound=!!read('vankiem.sfx');
  let me=hero,players=solo.players,enemies=solo.enemies,party=null,joining=false;
  let view,screen='',lastNpc=null,log=[],audio=null,warned=false;
  const keys=new Set();
  const say=(vi,en)=>lang?en:vi;
  const icon=(id,cls='')=>'<img class="'+cls+'" src="'+iconURL(id)+'" alt="">';
  const money=n=>icon('coin','coin')+' '+n;
  const zones={
    town:['Bến Hoa Đăng','Lantern Ferry'],grove:['Rừng Trúc','Bamboo Grove'],
    camp:['Đồi Xích Sa','Red Hills'],shrine:['Điện U Minh','Hollow Shrine']
  };
  const chapters=[
    ['Thư trong gió','A letter on the wind'],['Qua cầu son','The red bridge'],['Lửa lò rèn','The forge'],
    ['Trại Hắc Y','Bandit camp'],['Điện U Minh','Hollow Shrine'],['Đèn lại sáng','Lanterns alight'],['Lệnh truy nã','Bounty']
  ];
  const tasks=[
    ['Gặp Lão Trúc trước chính điện','Meet Elder Trúc at the hall'],
    ['Diệt Hồ Ly ở Rừng Trúc','Hunt mist foxes in the grove'],
    ['Gặp Thợ rèn Kỳ','Visit Smith Kỳ for an upgrade'],
    ['Đánh bại Hắc Y tại Đồi Xích Sa','Defeat brigands in the Red Hills'],
    ['Hạ Quỷ Vương ở phía đông bắc','Defeat the Oni King in the northeast'],
    ['Mang tin về cho Lão Trúc','Return to Elder Trúc'],
    ['Diệt yêu quái để nhận thưởng','Defeat enemies for a bounty']
  ];
  const weaponIcon=()=>['s0','spear','staff','spear','palm'][me.school];
  const gearName=slot=>slot===0?(me.school===4?['Hộ Thủ','Bracers']:me.school%2?['Thương','Spear']:schools[me.school].name)[lang]:slotNames[slot][lang];
  const slotNames=[['Vũ khí','Weapon'],['Áo','Robe'],['Ngọc','Charm']];
  const tierNames=[['Mộc','Ash'],['Hàn Thiết','Iron'],['Bích Thủy','Jade'],['Tử Vân','Amethyst'],['Thiên Long','Dragon']];
  const colors=['#dee7dc','#9ef6a4','#71ceff','#db9cff','#ffc45b'];
  function itemName(i) {
    const a=gearName(i.slot),b=tierNames[i.tier-1][lang];
    const label=(lang?b+' '+a:a+' '+b)+(i.plus?' +'+i.plus:'');
    return '<b style="color:'+colors[i.tier-1]+'">'+label+'</b>';
  }
  function action(id,text,active=false,disabled=false) {
    return '<button data-do="'+id+'" class="'+(active?'primary':'')+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
  }
  function toast(text) {
    const node=document.createElement('div');node.textContent=text;
    const parent=$('#toasts');
    if(parent.childElementCount>=3)parent.firstElementChild.remove();
    parent.append(node);setTimeout(()=>node.remove(),2650);
  }
  function note(text,show=false) {
    log.push(text);if(log.length>50)log.shift();
    if(show)toast(text);
    $('#log').innerHTML='<span>'+say('Nhật ký','Journal')+(party?' · '+say('Kênh ','Room ')+(party.channel+1)+' · '+players.length+' online':'')+'</span>'+
      log.slice(-2).map(s=>'<span>'+escape(s)+'</span>').join('');
  }
  function store() {
    if(!write(key,VK.save(hero))&&!warned){
      warned=true;toast(say('Không lưu được trò chơi','Storage unavailable. Progress is temporary.'));
    }
  }
  // Short non-musical hit, healing and notification sounds.
  function effect(id) {
    if(!sound||!audio||audio.state!=='running')return;
    const wave=audio.createOscillator(),volume=audio.createGain(),t=audio.currentTime;
    const [start,end,length]=({cast:[490,70,.13],strike:[147,34,.12],level:[400,1200,.29],heal:[370,800,.17],drop:[890,510,.1],forge:[1800,130,.18]})[id]||[250,125,.04];
    wave.type=id==='cast'?'triangle':'sine';
    wave.frequency.setValueAtTime(start,t);wave.frequency.exponentialRampToValueAtTime(end,t+length);
    volume.gain.setValueAtTime(.065,t);volume.gain.exponentialRampToValueAtTime(.0001,t+length);
    wave.connect(volume);volume.connect(audio.destination);wave.start();wave.stop(t+length);
  }
  function handle(e) {
    view.event(e);
    const own=e.id===me.id;
    if(['cast','heal','strike','drop','level','forge'].includes(e.type)&&(!e.x||dist(me,e)<220))effect(e.type);
    switch(e.type) {
      case 'talk':lastNpc=e;panel('npc');break;
      case 'level':if(own)note(say('Lên cấp ','Level ')+e.level+say(' • +'+(e.points||1)+' điểm võ học',' • +'+(e.points||1)+' skill point'+(e.points>1?'s':'')),true);break;
      case 'reward':note('+'+e.xp+' EXP   ·   +'+e.coins+say(' bạc',' silver'));break;
      case 'quest':note(say('Hoàn thành • ','Complete • ')+chapters[e.old][lang],true);break;
      case 'drop':note((e.kept?say('Nhặt được ','Found '):say('Túi đầy • Đã bán ','Bag full • Sold '))+gearName(e.slot)+' '+tierNames[e.tier-1][lang],true);break;
      case 'death':close();note(say('Trọng thương • Đã về bến','Wounded • Returned to the village'),true);break;
      case 'chat':note(e.name+' · '+e.text,true);if(screen==='history')panel('history');break;
      case 'locked':toast(say('Mở ở cấp ','Unlocks at level ')+e.level);break;
      case 'unlearned':toast(say('Chưa học chiêu này • Bấm K','Not learned yet • Press K'));break;
      case 'mana':toast(say('Không đủ nội lực','Not enough energy'));break;
      case 'forge':toast(say('Cường hóa thành công','Gear refined'));break;
      case 'buy':toast(e.kind==='elixirs'?say('Đã mua bình nội lực','Mana potion purchased'):say('Đã mua bình sinh lực','Healing potion purchased'));break;
    }
  }
  function send(type,info={}) {
    const cmd={type,...info};
    if(party) {
      if(party.queue.length<40)party.queue.push(cmd);
      if(['school','form','buy','forge','equip','sell','rank','rename','dev','bind'].includes(type))party.refresh=true;
    } else {
      solo.command(hero,cmd);
      for(const e of solo.events.splice(0))handle(e);
      if(['school','form','buy','forge','equip','sell','rank','rename','dev','bind'].includes(type)&&screen)panel(screen);
    }
  }
  // The discipline shown in the skills panel. It can be read anywhere.
  let tab=0;
  let regions=null,hover='';
  function attachHUD() {
    const trim=$('#trim');
    trim.width=innerWidth;trim.height=innerHeight;
    $('#game').classList.toggle('widehud',!!regions);
    const target=regions||VK.layout(1200,800);
    for(const [id,[x,y,w,h]] of Object.entries(target)){
      $('#'+id).style.cssText=regions?'left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px':'';
    }
  }
  // The canvas HUD draws the place name, so party status travels with it.
  function placeNames() {
    if(!party)return zones;
    return Object.fromEntries(Object.entries(zones).map(([id,names])=>
      [id,names.map((name,i)=>name+' · '+['Kênh ','Room '][i]+(party.channel+1)+' ('+players.length+')')]));
  }
  function hud() {
    const s=stats(me),q=me.quest,region=zone(me.x,me.y);
    const binds=bindsOf(me),style=me.school+'/'+(me.form||0)+'/'+binds;
    if($('#hero').dataset.school!==style) {
      $('#hero').dataset.school=style;
      $('.portrait img').src=iconURL('portrait'+(me.school||''));
      for(let i=0;i<4;i++) {
        const el=$('#s'+i),id=binds[i],sk=skillOf(me,id),title=!sk?say('Phím trống','Empty key'):(id?sk.name:schools[me.school].attack)[lang];
        el.querySelector('img').hidden=!sk;if(sk)el.querySelector('img').src=iconURL(skillIcon(me,id));
        el.title=title+(sk&&id?' • '+sk.mp+' MP':'')+'  ['+['1','Q','E','R'][i]+']';el.setAttribute('aria-label',title);
      }
    }
    const text=(sel,value)=>{const el=$(sel);if(el.textContent!==String(value))el.textContent=value};
    text('#name',me.name);text('#coins',me.coins);text('#level',me.level);
    function meter(cls,value,total) {
      $(cls+' i').style.width=Math.min(100,value/total*100)+'%';
      if(cls!=='.xp')text(cls+' b',Math.ceil(value)+' / '+total);
      else text('.xp b','EXP  '+value+' / '+total+'  ('+Math.floor(100*value/total)+'%)');
    }
    meter('.red',me.hp,s.hp);meter('.cyan',me.mp,s.mp);meter('.xp',me.level===cap?need(cap):me.xp,need(me.level));
    text('#chapter',chapters[q][lang]);text('#task',tasks[q][lang]);
    text('#counter',quests[q][1]>1?me.count+'/'+quests[q][1]:'');
    const boss=enemies.find(e=>e.kind==='boss');
    text('#track',q===4&&boss?.hp===0?say('Hồi sinh sau ','Respawns in ')+Math.ceil(boss.respawn)+'s':
      me.seeking?say('■  Dừng tìm đường','■  Stop tracking'):say('➤  Tự tìm đường','➤  Track quest'));
    text('#zone',zones[region][lang]);text('#safety',(region==='town'?say('Khu an toàn','Safe zone'):say('Vùng chiến đấu','Combat zone'))+(party?'  ·  '+players.length+' online':''));
    $('#safety').style.color=region==='town'?'var(--jade)':'#ffac7b';
    text('#coords',Math.round((me.x+416)/8)+' , '+Math.round((me.y+352)/8));
    for(let i=0;i<4;i++){
      const el=$('#s'+i),cd=me.cd[binds[i]]||0,level=skillOf(me,binds[i])?.level||0,locked=level>me.level;
      el.classList.toggle('locked',locked);
      const display=el.querySelector('em');display.hidden=!locked&&!cd;
      display.textContent=locked?'Lv.'+level:cd.toFixed(1);
    }
    const auto=me.auto||me.seeking;
    $('#auto').classList.toggle('on',auto);
    text('#auto b',auto?say('Bật','ON'):'Auto');
    text('#potion b',me.potions);text('#elixir b',me.elixirs);
    $('#elixir em').hidden=me.elixirCD<=0;text('#elixir em',Math.ceil(me.elixirCD));
    $('#potion em').hidden=me.potionCD<=0;text('#potion em',Math.ceil(me.potionCD));
    text('#bag b',me.bag.length||'');text('#skills b',me.points?'+'+me.points:'');
    if(regions)VK.hud($('#trim').getContext('2d'),regions,me,{
      lang,log,tasks,chapters,zones:placeNames(),radar:$('#radar'),hover,tracking:$('#track').textContent
    });
    if(screen==='map')view.map($('#atlas').getContext('2d'),me,players,enemies,true);
  }
  function setupHUD() {
    $('#hero').dataset.school='';
    document.documentElement.lang=lang?'en':'vi';
    document.querySelectorAll('[data-icon]').forEach(el=>el.src=iconURL(el.dataset.icon));
    const slot=(id,key,title,nav=false)=>'<button class="slot" id="'+id+'" data-do="'+id+'" title="'+escape(title+'  ['+key+']')+'" aria-label="'+escape(title)+'">'+icon(id)+
      (nav?'<small>'+title+'</small>':'<kbd>'+key+'</kbd><em hidden></em>')+'<b></b></button>';
    $('#actions').innerHTML=skills.map((s,i)=>slot('s'+i,['1','Q','E','R'][i],s.name[lang]+' • '+s.mp+' MP')).join('')+
      slot('potion','H',say('Hồi 55% sinh lực','Restore 55% health'))+slot('elixir','G',say('Hồi 55% nội lực','Restore 55% mana'))+slot('auto','Z',say('Tự luyện công','Auto-train'));
    $('#commands').innerHTML=slot('bag','B',say('Túi đồ','Bag'),true)+slot('skills','K',say('Võ học','Skills'),true)+
      slot('home','T',say('Hồi thành','Return'),true)+slot('options','Esc',say('Cài đặt','Menu'),true);
    attachHUD();
    $('#mini').title=say('Bản đồ','Map')+' [M]';$('#hero').title=say('Nhân vật','Character')+' [C]';
    $('#journal').title=say('Theo nhiệm vụ','Track quest')+' [J]';
    hud();
  }
  function equipment(i,idx,mode) {
    const g=gearValue(i),bonus=['+'+g*3+' ATK','+'+g*15+' HP · +'+g+' DEF','+'+g*5+' MP · +'+g*3+'% CRIT'][i.slot];
    let extra='';
    if(mode==='bag'){
      extra=action('equip:'+idx,say('Mặc','Equip'),gearValue(me.gear[i.slot])<g)+action('sell:'+idx,say('Bán ','Sell ')+sale(i));
    }
    if(mode==='forge')extra=action('forge:'+idx,i.plus===5?'MAX':say('Rèn ','Refine ')+money(cost(i)),true,i.plus>=5||me.coins<cost(i));
    return '<div class="row">'+icon(i.slot?'item'+i.slot:weaponIcon())+'<span>'+itemName(i)+'<small>'+bonus+'</small></span>'+extra+'</div>';
  }
  function show(title,html,wide=false) {
    const scroll=$('#body').scrollTop;
    $('#title').textContent=title;
    $('#body').innerHTML=html;
    $('section').classList.toggle('wide',wide);$('#overlay').hidden=false;
    $('#body').scrollTop=scroll;
  }
  function close() {
    screen='';$('#overlay').hidden=true;$('#body').innerHTML='';
    if(!party)store();
  }
  // What each heavenly skill does at rank `r`, from the same numbers as the rules.
  const pct=v=>Math.round(v*100)+'%';
  const deeds=[
    r=>say('Bạn và đồng đội ở gần +'+pct(gift.zeal(r))+' công, +'+gift.zealCrit(r)+'% chí mạng trong 30 giây.','You and nearby allies gain +'+pct(gift.zeal(r))+' attack and +'+gift.zealCrit(r)+'% critical chance for 30 seconds.'),
    r=>say('+'+gift.keen(r)+'% chí mạng. Mỗi đòn trúng có '+pct(gift.mend(r))+' cơ hội hồi 2% sinh lực.','Critical chance +'+gift.keen(r)+'%. Each hit has a '+pct(gift.mend(r))+' chance to restore 2% health.'),
    ()=>say('Đâm liên tiếp 5 thương cực nhanh vào kẻ địch phía trước.','Five lightning-fast thrusts at every foe ahead.'),
    r=>say('Tăng toàn bộ năng lực thương pháp: +'+pct(gift.war(r))+' công, +'+gift.warCrit(r)+'% chí mạng, +'+pct(gift.warVigor(r))+' sinh lực.','Raises all spear ability: attack +'+pct(gift.war(r))+', critical chance +'+gift.warCrit(r)+'%, health +'+pct(gift.warVigor(r))+'.'),
    ()=>say('Đánh liền 10 chiêu như sét vào mọi kẻ địch xung quanh. Trong lúc ra chiêu giảm 80% sát thương phải chịu.','Ten blows like lightning at every foe around you. You take 80% less damage meanwhile.'),
    r=>say('Vòng sáng hộ thể: bạn và đồng đội ở gần giảm '+pct(gift.march(r))+' sát thương phải chịu trong 8 giây.','A protective ring: you and nearby allies take '+pct(gift.march(r))+' less damage for 8 seconds.'),
    ()=>say('Gọi 4 chiến binh vàng và 4 thiết kỵ từ sau lưng xông lên. Mỗi người đánh một đòn vào mọi kẻ địch trên đường đi.','Four golden warriors and four iron horsemen charge from behind you. Each strikes every foe in their path once.')
  ];
  // The same for the Cái Bang palms.
  const lore=[
    r=>say('Nền tảng chưởng pháp: +'+pct(gift.fist(r))+' công, +'+gift.fistCrit(r)+'% chí mạng.','The root of all palm arts: attack +'+pct(gift.fist(r))+', critical chance +'+gift.fistCrit(r)+'%.'),
    ()=>say('Rồng cuộn một vòng quanh người rồi lao thẳng, đánh trúng mọi kẻ địch trên đường đi.','A dragon coils once around you, then charges ahead and strikes every foe in its way.'),
    r=>say('Sáu con rồng cuộn quanh người, làm tê liệt kẻ địch ở gần '+(gift.daze(r)+gift.grip(rankOf({...me,school:4},den+6))).toFixed(2)+' giây. Mỗi mục tiêu chỉ bị tê liệt lại sau 8 giây; Quỷ Vương miễn tê liệt.','Six dragons coil around you and paralyse nearby foes for '+(gift.daze(r)+gift.grip(rankOf({...me,school:4},den+6))).toFixed(2)+' seconds. A foe can be paralysed again after 8 seconds; the Oni King is immune.'),
    r=>say(pct(gift.dodge(r))+' né đòn. Mỗi đòn trúng có '+pct(gift.kindle(r))+' cơ hội thiêu đốt 3 giây. Đánh thường nhanh hơn '+pct(gift.haste(r))+'.','Dodge '+pct(gift.dodge(r))+'. Each hit has a '+pct(gift.kindle(r))+' chance to burn for 3 seconds. The basic attack recovers '+pct(gift.haste(r))+' faster.'),
    ()=>say('Rồng từ trời giáng xuống mục tiêu, đánh 4 lần vào mọi kẻ địch trong vùng.','A dragon falls from the sky on the target and strikes everyone in the circle 4 times.'),
    r=>say('+'+pct(gift.force(r))+' công. Sau khi trúng đòn, sinh lực hồi lại sớm hơn '+pct(gift.calm(r))+'.','Attack +'+pct(gift.force(r))+'. After a wound, health starts to recover '+pct(gift.calm(r))+' sooner.'),
    r=>say('Thời Thừa Lục Long tê liệt lâu thêm '+gift.grip(r).toFixed(1)+' giây. +'+pct(gift.claw(r))+' công, +'+gift.clawDef(r)+' thủ.','Six dragons ascend paralyses '+gift.grip(r).toFixed(1)+' seconds longer. Attack +'+pct(gift.claw(r))+', defense +'+gift.clawDef(r)+'.'),
    r=>say('Khi trúng đòn có '+pct(gift.repel(r))+' cơ hội đẩy lùi kẻ tấn công. Quỷ Vương không bị đẩy lùi.','When hit, a '+pct(gift.repel(r))+' chance to throw the attacker back. The Oni King stands firm.')
  ];
  // Skills panel: one tab per discipline. The flame spear lists every technique as a card.
  function arts() {
    const mine=tab===me.school,town=me.x<270,shown={...me,school:tab},rank=i=>rankOf(shown,i);
    // Four small buttons put a skill on a key; the lit one is where it sits now.
    const keys=i=>{
      if(!castable(tab,i))return '';
      const at=bindsOf(shown).indexOf(i);
      return '<span class="keys">'+['1','Q','E','R'].map((key,slot)=>
        action('bind:'+i+'-'+slot,key,at===slot,!mine||rank(i)<1).replace('<button','<button aria-label="'+escape(say('Gán phím ','Put on key ')+key)+'" aria-pressed="'+(at===slot)+'"')).join('')+'</span>';
    };
    const bonus=i=>Math.round((i?skillOf(shown,i).power:schools[tab].damage)*(1+.18*(rank(i)-1))*100)+'% ATK';
    const up=i=>{
      const sk=skillOf(shown,i),open=sk.level<=me.level;
      return action('rank:'+i,open?'+1':'Lv.'+sk.level,true,!mine||!open||me.points<=0||rank(i)===topRank(i));
    };
    const head='<div class="buttons tabs">'+schools.map((school,i)=>action('school:'+i,school.name[lang],tab===i)).join('')+'</div>'+
      '<p></p><p>'+schools[tab].description[lang]+'</p><small>'+
      (mine?say('Đang dùng. Chỉ đổi môn phái trong làng, giữ nguyên trang bị và cấp chiêu.','In use. Switch in the village; gear and skill ranks are kept.'):
        say('Chỉ đang xem. Về làng rồi chọn lại thẻ này để sử dụng.','Viewing only. Return to the village and pick this tab again to use it.'))+
      '</small><h3>'+say('Chiêu thức','Techniques')+'</h3><p>'+say('Điểm tiềm năng','Skill points')+' • '+me.points+'</p><small>'+say('Bấm 1, Q, E hoặc R dưới mỗi chiêu để gán phím. Đánh thường dùng chiêu ở phím 1 trước.','Press 1, Q, E or R under a skill to put it on that key. Attacks lead with the skill on key 1.')+'</small>'+
      (dev?'<div class="buttons">'+action('dev:points',say('DEV: +5 điểm','DEV: +5 points'))+action('dev:level',say('DEV: +5 cấp','DEV: +5 levels'),false,me.level>=cap)+
        action('dev:max',say('DEV: Cấp '+cap,'DEV: Level '+cap),false,me.level>=cap)+
        action('dev:reset',say('DEV: Tẩy điểm','DEV: Reset ranks'),false,me.ranks.every(r=>r===1)&&!me.heaven.some(r=>r)&&!me.palms.some(r=>r))+
        action('dev:eager',say('DEV: Không hồi chiêu ','DEV: No cooldown ')+(me.eager?say('BẬT','ON'):say('TẮT','OFF')),me.eager)+'</div>':'');
    const foot='<p></p><small>'+say('Mỗi cấp nhân vật cho 1 điểm. '+(tab===1||tab===4?'Đòn thường: mỗi bậc cộng 18% sát thương cơ bản. Chiêu '+(tab===1?'Thiên Vương':'Cái Bang')+': học bằng 1 điểm, mỗi bậc sau cộng 5%.':'Mỗi bậc cộng 18% sát thương cơ bản của chiêu.')+'','Each level awards 1 point. '+(tab===1||tab===4?'The basic attack gains 18% base damage a rank. '+(tab===1?'Heavenly':'Palm')+' skills take 1 point to learn and gain 5% a rank after that.':'Each rank adds 18% of the base skill damage.')+'')+'</small>';
    const card=(pic,level,name,tag,text,meta,button='',cls='',dock='')=>
      '<div class="tech '+cls+(me.level<level?' shut':'')+'">'+icon(pic)+'<span><small class="tag">'+tag+'</small><b>'+name+'</b><small>'+text+'</small>'+
      (meta?'<small class="meta">'+meta+'</small>':'')+dock+'</span>'+button+'</div>';
    const cost=sk=>'CD '+sk.cd+'s · '+sk.mp+' '+say('nội lực','MP');
    const crown=(title,list,start,text,letter)=>'<h3>'+title+'</h3>'+list.map((sk,k)=>{
      const i=k+start,r=rank(i),kind=sk.power?say('Chủ động','Active'):sk.time?say('Hỗ trợ tổ đội','Party buff'):say('Bị động','Passive');
      const hits=(sk.hits?sk.hits+' × ':'')+Math.round(sk.power*(1+.05*(Math.max(1,r)-1))*100)+'% ATK · ';
      return card(letter+k,sk.level,sk.name[lang]+' '+r+'/'+sk.max,kind+' · Lv.'+sk.level,text[k](Math.max(1,r)),
        sk.cd?(sk.power?hits:'')+cost(sk):'',up(i),'',keys(i));
    }).join('');
    if(tab!==3)return head+skills.filter((_,i)=>castable(tab,i)).map((sk,i)=>
      '<div class="row">'+icon(skillIcon(shown,i))+'<span><b>'+(i?sk.name[lang]:schools[tab].attack[lang])+' '+rank(i)+'/5</b><small>'+
        (i?(lang?['','Piercing wave','Lotus area attack','Dragon area attack']:['','Kiếm khí xuyên địch','Liên hoa diện rộng','Long khí diện rộng'])[i]:schools[tab].name[lang])+
        ' · '+bonus(i)+'</small><small>'+sk.cd+'s · '+sk.mp+' MP</small>'+keys(i)+'</span>'+up(i)+'</div>').join('')+(tab===1?crown(say('Võ công Thiên Vương','Heavenly king arts'),heaven,4,deeds,'k'):
        tab===4?crown(say('Võ công Cái Bang',"Beggars' Sect arts"),palms,den,lore,'p'):'')+foot;

    const lock=level=>me.level<level?say('Chưa mở','Locked')+' · Lv.'+level:say('Đã mở','Unlocked');
    const own=[
      say('Đâm thương lửa hình rồng, quét kẻ địch trước mặt.','A dragon of fire that sweeps the foes ahead.'),
      say('Sóng lửa trồi lên theo đường thẳng, đẩy lùi quái thường. Bậc 5: tỏa ra 5 luồng lửa.','Flames erupt in a line and push back lesser foes. Rank 5: five lines of fire.'),
      say('Sen lửa nở quanh người. Bạn và đồng đội ở gần +12% công trong 6 giây.','A lotus of fire around you. You and nearby allies gain 12% attack for 6 seconds.')];
    const role=[say('Chủ lực','Main'),say('Chủ động','Active'),say('Tổ đội','Party')];
    const list=embers.map((sk,i)=>card('f'+i,sk.level,sk.name[lang]+' '+rank(i)+'/5',role[i]+' · Lv.'+sk.level,own[i],
      bonus(i)+' · '+cost(sk),up(i),'',keys(i)));
    const form=(sk,i)=>{
      const on=(me.form===1?1:0)===i;
      return card('f'+(3+i),sk.level,sk.name[lang]+' '+rank(3)+'/5',(i?say('Đơn thể','Single target'):say('Quần công','Area'))+' · '+cost(sk),
        i?say('Ngọn thương lửa giáng vào một mục tiêu. Giảm 20% kháng hỏa và thiêu đốt 4 giây.','One huge spear of fire on a single foe. Cuts fire resistance by 20% and burns for 4 seconds.'):
          say('Biển lửa quanh mục tiêu. Giảm 18% kháng hỏa và thiêu đốt 4 giây.','A field of fire around the target. Cuts fire resistance by 18% and burns for 4 seconds.'),
        Math.round(sk.power*(1+.18*(rank(3)-1))*100)+'% ATK',
        '<div class="pair">'+action('form:'+i,on?say('Đang chọn','Chosen'):say('Chọn','Choose'),on,on||!mine||!town)+(on?up(3):'')+'</div>',on?'on':'',on?keys(3):'');
    };
    return head+list.join('')+
      card('f5',bloom.level,bloom.name[lang],say('Kỹ năng cấp ','Level ')+bloom.level+say('',' skill')+' · '+lock(bloom.level),
        say('Tiến hóa từ Hỏa Liên Phần Hoa. Vòng sen ở lại 4 giây và tích sát thương bạn gây ra bên trong. Khi tan, sen nổ 35% lượng đã tích (tối đa 220% công) và làm choáng 1.2 giây. Mỗi mục tiêu chỉ bị choáng lại sau 18 giây; Quỷ Vương miễn choáng.',
          'Burning lotus evolves. Its ring stays for 4 seconds and stores the damage you deal inside. It then explodes for 35% of that (up to 220% ATK) and stuns for 1.2 seconds. A foe can be stunned again after 18 seconds; the Oni King is immune.'),
        '',"",'evolved')+
      card('f6',reaver.level,reaver.name[lang],say('Trấn phái · Nội tại','Signature · Passive')+' · '+lock(reaver.level),
        say('Hút hồn kẻ địch: hồi sinh lực bằng 4% sát thương gây ra.','Drains the soul: heals you for 4% of the damage you deal.'),'')+
      '<h3>'+say('Tuyệt học cấp ','Level ')+forms[0].level+say(' · 2 hình thái',' ultimate · 2 forms')+'</h3>'+forms.map(form).join('')+
      '<small>'+say('Chọn một hình thái để dùng. Chỉ đổi trong làng.','Choose the form to use. Change it in the village.')+'</small>'+foot;
  }
  function panel(id) {
    release();
    if(id==='skills'&&screen!==id)tab=me.school;
    if(id!==screen)$('#body').scrollTop=0;
    screen=id;
    const s=stats(me);
    const basic='<p>'+escape(me.name)+' · Lv. '+me.level+'　'+money(me.coins)+'　'+icon('potion')+' × '+me.potions+'　'+icon('elixir')+' × '+me.elixirs+'</p>';
    const current=me.gear.map((it,i)=>equipment(it,i,'current')).join('');

    switch(id) {
      case 'bag':
        show(say('Nhân vật','Character'),basic+
          '<div class="stats"><span>ATK '+s.atk+' · DEF '+s.def+'</span><span>CRIT '+s.crit+'%</span><span>EXP '+me.xp+' / '+need(me.level)+'</span><span>'+say('Đã hạ','Kills')+' '+me.kills+'</span></div>'+
          '<h3>'+say('Trang bị','Equipped')+'</h3>'+current+
          '<h3>'+say('Túi đồ','Bag')+' · '+me.bag.length+'/24</h3>'+
          (me.bag.length?me.bag.map((it,i)=>equipment(it,i,'bag')).join(''):'<small>'+say('Đánh quái để nhặt trang bị.','Defeat enemies to collect gear.')+'</small>')+
          '<div class="buttons">'+action('visit:smith',say('Tìm thợ rèn','Visit smith'))+action('visit:herbalist',say('Mua thuốc','Visit herbalist'))+'</div>');
        break;
      case 'skills':
        show(say('Võ học','Martial arts'),arts());
        break;
      case 'npc': {
        const n=npcs.find(n=>n.id===lastNpc.npc);
        let html='';
        if(n.id==='elder'){
          html='<p>'+(lastNpc.before===5?say('Ánh đèn đã trở về bến. Hãy nhận ngọc Thiên Long, rồi giúp ta bảo vệ dân làng.','The lanterns burn again. Wear this Dragon Charm and keep our people safe.'):
            me.quest===1?say('Hồ ly đã cướp túi thư. Qua cầu son, tìm bốn con ở bìa rừng trúc.','Mist foxes stole the mail. Cross the red bridge and hunt four near the bamboo grove.'):
            say('Gió đổi chiều rồi. Hãy cẩn thận ngoài bến.','The winds are turning. Stay vigilant beyond the river.'))+'</p>';
        } else if(n.id==='smith'){
          html=(lastNpc.before===2?'<p>'+say('Vũ khí của ngươi đã được tôi bằng Hàn Thiết. Dẹp bọn Hắc Y ở phía đông đi!','I tempered your weapon with cold iron. Drive out the brigands to the east!')+'</p>':'')+
            '<p>'+say('Cường hóa trang bị','Refine equipped gear')+' · '+money(me.coins)+'</p>'+me.gear.map((it,i)=>equipment(it,i,'forge')).join('');
        } else {
          html=basic+'<p>'+say('Bình đỏ hồi 55% sinh lực (phím H). Bình xanh hồi 55% nội lực (phím G).','Red potions restore 55% health (H). Blue potions restore 55% mana (G).')+'</p>'+
            [['potion',say('Bình sinh lực','Healing potion')],['elixir',say('Bình nội lực','Mana potion')]].map(([pic,name],k)=>
              '<div class="row">'+icon(pic)+'<span><b>'+name+'</b></span>'+action('buy:'+k,say('Mua ','Buy ')+money(12),true,me.coins<12)+'</div>').join('');
        }
        show(n.name[lang],html+'<div class="buttons">'+action('guide',tasks[me.quest][lang]+' →',true)+action('close',say('Tạm biệt','Leave'))+'</div>');
        break;
      }
      case 'map':
        show(say('Bản đồ','World map'),'<p>'+say('Chạm để di chuyển. Vòng vàng đánh dấu mục tiêu.','Tap to travel. The gold ring marks your objective.')+'</p><canvas id="atlas" width="768" height="352"></canvas>'+
          '<div class="buttons">'+Object.keys(zones).map((z,i)=>action('place:'+i,zones[z][lang])).join('')+'</div>'+
          '<div class="buttons">'+action('guide',tasks[me.quest][lang],true)+'</div>',true);
        hud();
        break;
      case 'options':
        show('Vân Kiếm', '<p>'+say('Hành trình tại Bến Hoa Đăng','A journey from Lantern Ferry')+'</p>'+
          '<form id="rename"><input maxlength="16" required aria-label="Name" value="'+escape(me.name)+'"><button>'+say('Đổi tên','Rename')+'</button></form>'+
          '<div class="buttons">'+action('lang',lang?'Tiếng Việt':'English')+action('sound',say('Âm thanh','Sound')+' '+(sound?'ON':'OFF'))+
          action('zoom',say('Thu phóng','Zoom')+' '+Math.round(view.zoom*100)+'%')+'</div>'+
          '<div class="buttons">'+action('history',say('Nhật ký','Journal'))+action('map',say('Bản đồ','Map'))+action('party',say('Tổ đội','Co-op'),true)+(party?'':action('backup',say('Xuất tiến trình','Export save'))+action('restore',say('Nhập tiến trình','Import save')))+'</div>'+
          '<h3>'+say('Điều khiển','Controls')+'</h3><p>'+say('Chạm đất để đi, chạm người để trò chuyện hoặc đánh. Chạm nhiệm vụ để tự tìm đường. Vòng đỏ báo đòn đánh sắp tới.','Tap to move, talk or attack. Tap the quest to follow it. Step outside red circles before enemies strike.')+'</p>'+
          '<small>WASD / ↑ ↓ ← → · '+say('Chạy','Run')+'　 F · '+say('Tương tác','Interact')+'<br>1 / Q / E / R · '+say('Chiêu thức','Skills')+'　 H · '+say('Bình sinh lực','Healing potion')+'　 G · '+say('Bình nội lực','Mana potion')+'<br>J · '+say('Nhiệm vụ','Quest')+'　 Z · Auto　 T · '+say('Về làng','Home')+
          '<br>B · '+say('Túi đồ','Bag')+'　 K · '+say('Võ học','Skills')+'　 M · '+say('Bản đồ','Map')+'</small><h3>'+
          (party?say('Đang chơi tổ đội • Không tạm dừng','Co-op • Live world'):warned?say('Lưu trữ không khả dụng','Storage unavailable'):say('Chơi đơn • Tự lưu trên trình duyệt','Solo • Autosaves in this browser'))+'</h3>');
        break;
      case 'party':
        show(say('Tổ đội','Co-op'),'<p>'+say('Mỗi kênh có tối đa 8 người. Hạ quái gần nhau để cùng nhận thưởng.','Up to 8 players per room. Fight near each other to share rewards.')+'</p>'+
          '<p>'+say('Tiến trình tổ đội lưu riêng trong bộ nhớ máy chủ, mất khi máy chủ khởi động lại hoặc sau 4 giờ ngoại tuyến.','Co-op progress is separate and temporary. It expires after 4 hours offline or when the host restarts.')+'</p>'+
          (party?'<p>'+players.map(p=>escape(p.name)+' (Lv. '+p.level+')').join(' · ')+'</p><div class="buttons">'+action('history',say('Trò chuyện','Chat'),true)+action('leave',say('Về chơi đơn','Return to solo'))+'</div>':
          '<div class="buttons">'+[0,1,2].map(i=>action('join:'+i,say('Kênh ','Room ')+(i+1),true,joining)).join('')+'</div>'));
        break;
      case 'history': {
        const draft=$('#chat input')?.value||'';
        show(say('Nhật ký','Journal'),(party?'<form id="chat"><input required maxlength="100" value="'+escape(draft)+'" placeholder="'+say('Nhắn trong kênh…','Message room…')+'"><button>'+say('Gửi','Send')+'</button></form>':'')+
          '<div class="buttons">'+action('party',say('Tổ đội','Co-op'))+'</div><h3>'+say('Gần đây','Recent events')+'</h3>'+
          log.slice().reverse().map(s=>'<p>'+escape(s)+'</p>').join(''));
        break;
      }
    }
  }
  function backup() {
    const url=URL.createObjectURL(new Blob([JSON.stringify({game:'van-kiem',version:1,hero:VK.save(hero)})],{type:'application/json'}));
    const link=document.createElement('a');
    link.download='Van-Kiem-Save.json';link.href=url;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  async function restore(file) {
    if(!file)return;
    try {
      if(file.size>100000)throw new Error();
      const data=JSON.parse(await file.text());
      if(data?.game!=='van-kiem'||data.version!==1)throw new Error();
      if(!Array.isArray(data.hero?.gear)||!Array.isArray(data.hero?.bag))throw new Error();
      if(![...data.hero.gear,...data.hero.bag].every(i=>i&&Object.keys(i).every(k=>['slot','tier','plus'].includes(k))))throw new Error();
      data.hero=VK.refit(data.hero);
      const check=new Game().add('solo',data.hero);
      if(JSON.stringify(VK.save(check))!==JSON.stringify(data.hero))throw new Error();
      if(!confirm(say('Thay thế tiến trình hiện tại bằng bản lưu của ','Replace your current progress with the save for ')+check.name+'?'))return;
      Object.assign(hero,check);solo.events.length=0;
      solo.enemies.splice(0,solo.enemies.length,...new Game().enemies);
      view.effects=[];view.pos.clear();log=[];close();hud();welcome();
    }catch {toast(say('Bản lưu không hợp lệ','Cannot load this save'))}
  }
  const sessions=new Map();
  async function api(route,data,token) {
    const res=await fetch('./party/'+route,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(token||'')},
      body:JSON.stringify(data),signal:AbortSignal.timeout(5500)
    });
    if(!res.ok)throw new Error(String(res.status));
    return res.json();
  }
  function offline() {
    const old=party;
    party=null;keys.clear();
    if(old)api('leave',{},old.token).catch(()=>{});
    me=hero;players=solo.players;enemies=solo.enemies;log=[];
    view.effects=[];close();note(say('Đã về chơi đơn','Back in solo mode'),true);hud();
  }
  async function sync(session) {
    const actions=session.queue.splice(0,12);
    const refresh=session.refresh;session.refresh=false;
    try{
      const state=await api('sync',{actions},session.token);
      if(session!==party)return;
      players=state.players;enemies=state.enemies;me=players.find(p=>p.id===session.id);
      for(const e of state.events)handle(e);
      if(refresh&&screen)panel(screen);
      setTimeout(()=>{if(session===party)sync(session)},75);
    } catch {
      if(session===party){offline();toast(say('Mất kết nối tổ đội','Party disconnected'))}
    }
  }
  async function join(channel) {
    if(party||joining)return;
    joining=true;panel('party');store();
    try{
      const info=await api('join',{channel,name:me.name},sessions.get(channel));
      sessions.set(channel,info.token);
      party={...info,channel,queue:[]};
      close();log=[];view.effects=[];
      note(say('Đã vào kênh ','Joined room ')+(channel+1),true);
      sync(party);
    }catch(e) {
      toast(e.message==='409'?say('Kênh đầy','Room full'):say('Không tìm thấy máy chủ. Chạy npm start.','Party host unavailable. Run npm start.'));
    }finally{joining=false;if(screen==='party')panel('party')}
  }
  function go(point) {
    close();send('walk',point);view.event({...point,type:'walk'});
  }
  function activate(command) {
    const [id,arg]=command.split(':'),i=Number(arg);
    switch(id) {
      case 'close':close();break;
      case 'bag':case 'skills':case 'map':case 'options':case 'party':case 'history':
        if(screen===id)close();else panel(id);
        break;
      case 'visit':close();send('target',{i:arg});break;
      case 'place':go([{x:0,y:0},{x:368,y:52},{x:730,y:5},{x:925,y:-138}][i]);break;
      case 'guide': {
        const stop=me.seeking;close();send(stop?'stop':'guide');break;
      }
      case 'home':
        if(me.recallCD>0)toast(say('Hồi thành sau ','Recall in ')+Math.ceil(me.recallCD)+'s');
        else send('home');
        break;
      case 'potion':
        if(!me.potions)toast(say('Hết bình sinh lực • Gặp A Liên','No healing potions • Visit Liên'));
        else if(me.hp>=stats(me).hp)toast(say('Sinh lực đã đầy','Health is full'));
        else send('potion');
        break;
      case 'elixir':
        if(!me.elixirs)toast(say('Hết bình nội lực • Gặp A Liên','No mana potions • Visit Liên'));
        else if(me.mp>=stats(me).mp)toast(say('Nội lực đã đầy','Mana is full'));
        else send('elixir');
        break;
      case 'auto':
        send(me.seeking?'stop':'auto');break;
      case 'school':
        tab=i;
        if(me.x<270&&me.school!==i)send('school',{i});
        panel('skills');break;
      case 'form':case 'equip':case 'sell':case 'rank':case 'forge':case 'buy':
        send(id,{i});break;
      case 'bind': {
        const [skill,slot]=arg.split('-').map(Number);
        send('bind',{i:skill,slot});break;
      }
      case 'dev':send('dev',{what:arg});break;
      case 'lang':
        lang=1-lang;write('vankiem.lang',lang);log=[];setupHUD();panel('options');welcome();break;
      case 'zoom':
        view.zoom=({1:1.25,1.25:1.5,1.5:.85,.85:1})[view.zoom];resize();panel('options');break;
      case 'sound':
        sound=!sound;write('vankiem.sfx',sound);
        unlockAudio();effect('heal');panel('options');break;
      case 'join':join(i);break;
      case 'leave':offline();break;
      case 'backup':backup();break;
      case 'restore': {
        const picker=document.createElement('input');
        picker.type='file';picker.accept='.json';
        picker.onchange=()=>restore(picker.files[0]);
        picker.click();break;
      }
      default:
        if(/^s[0-3]$/.test(id)) {
          const k=Number(id[1]);
          if(k===0&&me.focus===null&&!me.manual&&skillOf(me,bindsOf(me)[0])?.power) {
            const target=nearest(me,enemies.filter(m=>m.hp>0&&dist(me,m)<110));
            if(target){send('target',{i:target.id});break}
          }
          send('skill',{i:k});
        }
    }
  }
  function unlockAudio() {
    if(!sound||!window.AudioContext)return;
    if(!audio)audio=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }
  function direction() {
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    send('keys',{x:held('d','arrowright')-held('a','arrowleft'),y:held('s','arrowdown')-held('w','arrowup')});
  }
  function release() {if(keys.size){keys.clear();direction()}}
  const moves=['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'];
  const shortcuts={'1':'s0',' ':'s0',q:'s1',e:'s2',r:'s3',h:'potion',g:'elixir',z:'auto',b:'bag',c:'bag',k:'skills',m:'map',j:'guide',t:'home',enter:'history'};
  function controls() {
    document.addEventListener('pointerover',e=>{hover=e.target.closest('[data-do]')?.id||''});
    document.addEventListener('focusin',e=>{hover=e.target.id||''});
    document.addEventListener('focusout',()=>{hover=''});
    $('#world').addEventListener('pointerdown',e=>{
      if(e.button!==0||screen)return;
      unlockAudio();release();
      const target=view.pick(e.clientX,e.clientY);
      if(target)send('target',{i:target.id});else go(view.world(e.clientX,e.clientY));
    });
    $('#world').addEventListener('pointermove',e=>{
      $('#world').style.cursor=view.pick(e.clientX,e.clientY)?'pointer':'crosshair';
    });
    document.addEventListener('click',e=>{
      unlockAudio();
      if(e.target===$('#overlay')){close();return}
      if(e.target.id==='atlas'){
        const rect=e.target.getBoundingClientRect();
        go({x:1536*(e.clientX-rect.left)/rect.width-416,y:704*(e.clientY-rect.top)/rect.height-352});
        return;
      }
      const button=e.target.closest('[data-do]');
      if(button&&!button.disabled&&(!screen||button.closest('section')))activate(button.dataset.do);
    });
    document.addEventListener('submit',e=>{
      e.preventDefault();
      const input=e.target.querySelector('input'),text=input.value.trim();
      if(!text)return;
      if(e.target.id==='rename')send('rename',{name:text});
      if(e.target.id==='chat'){send('chat',{text});input.value=''}
    });
    window.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      const k=e.key.toLowerCase();
      if(e.target.tagName==='INPUT'&&k!=='escape')return;
      if(k==='escape'){if(!e.repeat)screen?close():panel('options');return}
      if(screen){
        if(shortcuts[k]===screen&&!e.repeat)close();
        return;
      }
      if(k==='+'||k==='='||k==='-'){
        e.preventDefault();
        if(!e.repeat){
          const levels=[.85,1,1.25,1.5];
          view.zoom=levels[VK.clamp(levels.indexOf(view.zoom)+(k==='-'?-1:1),0,levels.length-1)];
          resize();toast(Math.round(view.zoom*100)+'%');
        }
        return;
      }
      if(e.target.tagName==='BUTTON'&&k==='enter')return;
      if(!moves.includes(k)&&!shortcuts[k]&&k!=='f')return;
      e.preventDefault();if(e.repeat)return;
      unlockAudio();
      if(moves.includes(k)){keys.add(k);direction()}
      else if(k==='f'){
        const target=nearest(me,[...npcs,...enemies.filter(m=>m.hp>0)]);
        if(target)send('target',{i:target.id});
      } else activate(shortcuts[k]);
    });
    window.addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase()))direction()});
    window.addEventListener('blur',release);
    window.addEventListener('resize',resize);
    window.addEventListener('pagehide',()=>{release();store()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){release();store()}});
  }
  function resize(){
    view.resize(innerWidth,innerHeight);regions=VK.layout(innerWidth,innerHeight);
    if($('#s0'))attachHUD();
  }
  function welcome() {
    note(say('Bến Hoa Đăng • Chạm để di chuyển','Lantern Ferry • Tap to move'));
    note(say('Nhấn J để theo nhiệm vụ. Esc mở cài đặt.','J tracks your quest. Esc opens settings.'));
  }
  let lastTime=0,bank=0,lastHUD=0;
  function frame(time) {
    bank+=Math.min(.2,(time-lastTime)/1000);lastTime=time;
    while(bank>=VK.dt) {
      if(!party&&!screen) {
        solo.step();for(const e of solo.events.splice(0))handle(e);
      }
      bank-=VK.dt;
    }
    if(time-lastHUD>90){hud();lastHUD=time}
    view.draw(time/1000,me,players,enemies,lang);
    requestAnimationFrame(frame);
  }
  async function start() {
    try {
      await VK.loadArt(id=>new Promise((resolve,reject)=>{
        const img=new Image();
        img.onload=()=>resolve(img);
        img.onerror=()=>reject(new Error('Missing sprite atlas '+id));
        img.src=VK.sheets[id];
      }));
      view=new View($('#world'),$('#labels'),$('#radar'));
      view.resize(innerWidth,innerHeight);regions=VK.layout(innerWidth,innerHeight);
      controls();welcome();setupHUD();store();
      setInterval(()=>{if(!party)store()},4000);
      view.draw(performance.now()/1000,me,players,enemies,lang);
      $('#loading').hidden=true;
      requestAnimationFrame(frame);
    }catch(err){
      $('#loading small').textContent='Could not start • '+err.message;
      throw err;
    }
  }
  requestAnimationFrame(()=>requestAnimationFrame(start));
})();
