// Input, HUD, menus and saves.
(() => {
  'use strict';
  const {Game,View,sects,skills,schools,embers,forms,reaver,bloom,heaven,palms,den,swords,sworn,gift,cap,skillOf,rankOf,topRank,castable,bindsOf,skillIcon,monsters,stats,cost,sale,gearValue,quests,need,nearest,dist,iconURL}=VK;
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
  // On the training ground and Ba Cửa (dev.js, `?map=ferry` leaves them) the hero is a spare one: the save
  // is neither read nor written. `words` are what the screens say differently there.
  const tools=dev?VK.trainingTools:null,address=tools?.address(location.search);
  const training=!!address&&address.map!=='ferry';
  const words=training?{...tools.words,...(address.map==='gates'&&VK.siegeTools?.words)}:null;
  if(dev&&!training)VK.toughen();
  const solo=training?new Game(address.seed,VK.maps[address.map],{roads:address.map==='gates'?1:address.roads}):new Game();
  const hero=solo.add('solo',training?VK.training.hero():read(key));
  // The dev clock. Elsewhere it stays at speed 1 and never pauses.
  const clock={speed:1,paused:false,steps:0};
  let drawer=null,siege=null;
  solo.cheats=dev;
  const place=solo.map,npcs=place.npcs??[];
  let lang=read('vankiem.lang')===1?1:0,sound=!!read('vankiem.sfx');
  const me=hero,enemies=solo.enemies;
  let view,screen='',lastNpc=null,log=[],audio=null,warned=false;
  // A battle hero has a fifth skill, on C.
  let fifth=false;
  const keys=new Set();
  // The left mouse button held on the ground (hold.js).
  const hold=VK.walkHold({at:(x,y)=>view.world(x,y),walk:to=>send('walk',to),hero});
  const say=(vi,en)=>lang?en:vi;
  const icon=(id,cls='')=>'<img class="'+cls+'" src="'+iconURL(id)+'" alt="">';
  const money=n=>icon('coin','coin')+' '+n;
  const zones=place.zones??{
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
  const weaponIcon=()=>sects[me.school]?'w:'+sects[me.school].key:['s0','spear','staff','spear','palm','item0'][me.school];
  const gearName=slot=>slot===0?(sects[me.school]?VK.sectArt[sects[me.school].key].gear.name:me.school===4?['Hộ Thủ','Bracers']:me.school===5?['Kiếm','Sword']:me.school%2?['Thương','Spear']:schools[me.school].name)[lang]:slotNames[slot][lang];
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
    $('#log').innerHTML='<span>'+say('Nhật ký','Journal')+'</span>'+
      log.slice(-2).map(s=>'<span>'+escape(s)+'</span>').join('');
  }
  function store() {
    if(training)return;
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
    drawer?.event(e);
    const took=VK.sfx?.hear(e,{siege:!!solo.siege,school:me.school,id:me.id,sound,running:!!audio&&audio.state==='running',x:me.x,y:me.y,down:me.down,coat:me.coat});
    if(siege?.event(e))return;
    const own=e.id===me.id;
    if(!took&&['cast','heal','strike','drop','level','forge'].includes(e.type)&&(!e.x||dist(me,e)<220))effect(e.type);
    switch(e.type) {
      case 'talk':lastNpc=e;panel('npc');break;
      case 'level':if(own)note(say('Lên cấp ','Level ')+e.level+say(' • +'+(e.points||1)+' điểm võ học',' • +'+(e.points||1)+' skill point'+(e.points>1?'s':'')),true);break;
      case 'reward':note('+'+e.xp+' EXP   ·   +'+e.coins+say(' bạc',' silver'));break;
      case 'quest':note(say('Hoàn thành • ','Complete • ')+chapters[e.old][lang],true);break;
      case 'drop':note((e.kept?say('Nhặt được ','Found '):say('Túi đầy • Đã bán ','Bag full • Sold '))+gearName(e.slot)+' '+tierNames[e.tier-1][lang],true);break;
      case 'death':hold.end();close();note(say(...words?.death??['Trọng thương • Đã về bến','Wounded • Returned to the village']),true);break;
      case 'locked':toast(say('Mở ở cấp ','Unlocks at level ')+e.level);break;
      case 'unlearned':toast(say('Chưa học chiêu này • Bấm K','Not learned yet • Press K'));break;
      case 'loot': {
        const what=e.give==='potions'?say('bình sinh lực','healing potion'):e.give==='elixirs'?say('bình nội lực','mana potion'):
          e.give==='coins'?say('bạc','silver'):gearName(e.slot)+' '+tierNames[e.tier-1][lang]+(e.plus?' +'+e.plus:'');
        note(say('Nhặt được ','Picked up ')+(e.give?e.n+' ':'')+what,true);break;
      }
      case 'refused':toast(e.why[lang]);break;
      case 'uncharged':toast(say('Chưa có Sơ Ảnh • Đánh trúng bằng kiếm khí để tích','No Sparse Shadow stored • Land a sword beam to store one'));break;
      case 'aimless':toast(say('Không có mục tiêu trong tầm','No target in reach'));break;
      case 'mana':toast(say('Không đủ nội lực','Not enough energy'));break;
      case 'forge':toast(say('Cường hóa thành công','Gear refined'));break;
      // The build menu shows what was bought; wherever the hero is, it is heard.
      case 'built':case 'repaired':case 'edged':effect('forge');break;
      case 'buy':toast(e.kind==='elixirs'?say('Đã mua bình nội lực','Mana potion purchased'):say('Đã mua bình sinh lực','Healing potion purchased'));break;
    }
  }
  function send(type,info={}) {
    // A command that moves him another way takes him out of a held walk.
    if(['target','auto','guide','stop','home'].includes(type)||type==='keys'&&(info.x||info.y))hold.end();
    if(type==='school'||type==='siege'||type==='dev')VK.sfx?.hush();
    solo.command(hero,{type,...info});
    for(const e of solo.events.splice(0))handle(e);
    if(['school','form','buy','forge','equip','sell','rank','rename','dev','bind'].includes(type)&&screen)panel(screen);
  }
  // The discipline shown in the skills panel. It can be read anywhere.
  let tab=0;
  let regions=null,hover='';
  function attachHUD() {
    const trim=$('#trim');
    trim.width=innerWidth;trim.height=innerHeight;
    $('#game').classList.toggle('widehud',!!regions);
    const target=regions||VK.layout(1200,800,place,fifth);
    for(const [id,[x,y,w,h]] of Object.entries(target)){
      $('#'+id).style.cssText=regions?'left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px':'';
    }
  }
  // The skill with this id. One that only a battle has is listed apart.
  const skillDef=id=>VK.arcane?.[id]??skillOf(me,id);
  function showFifth() {
    $('#s4').hidden=!fifth;
    $('#game').classList.toggle('five',fifth);
    // C casts it, so the bag stays on B.
    $('#hero').title=say('Nhân vật','Character')+(fifth?' [B]':' [C]');
  }
  function hud() {
    const s=stats(me),q=me.quest,region=place.zone(me.x,me.y),safe=place.peaceful(me.x,me.y);
    const binds=bindsOf(me),style=me.school+'/'+(me.form||0)+'/'+binds;
    if(fifth!==(binds.length===5)) {
      fifth=!fifth;
      showFifth();
      regions=VK.layout(innerWidth,innerHeight,place,fifth);attachHUD();
    }
    if($('#hero').dataset.school!==style) {
      $('#hero').dataset.school=style;
      $('.portrait img').src=iconURL('portrait'+(me.school||''));
      for(let i=0;i<binds.length;i++) {
        const el=$('#s'+i),id=binds[i],sk=skillDef(id),title=!sk?say('Phím trống','Empty key'):(id?sk.name:schools[me.school].attack)[lang];
        el.querySelector('img').hidden=!sk;if(sk)el.querySelector('img').src=iconURL(skillIcon(me,id));
        el.title=title+(sk&&id?' • '+sk.mp+' MP':'')+'  ['+['Q','W','E','R','C'][i]+']';el.setAttribute('aria-label',title);
      }
    }
    const text=(sel,value)=>{const el=$(sel);if(el.textContent!==String(value))el.textContent=value};
    text('#name',me.name);text('#coins',me.coins);text('#level',me.level);
    function meter(cls,value,total) {
      $(cls+' i').style.width=Math.min(100,value/total*100)+'%';
      if(cls!=='.xp')text(cls+' b',Math.ceil(value)+' / '+total);
      else text('.xp b','EXP  '+value+' / '+total+'  ('+Math.floor(100*value/total)+'%)');
    }
    const exp=VK.experience(me);
    meter('.red',me.hp,s.hp);meter('.cyan',me.mp,s.mp);meter('.xp',exp.value,exp.total);
    if(exp.full)text('.xp b',say('EXP • Cấp tối đa','EXP • Max level'));
    text('#chapter',chapters[q][lang]);text('#task',tasks[q][lang]);
    text('#counter',quests[q][1]>1?me.count+'/'+quests[q][1]:'');
    const boss=enemies.find(e=>monsters[e.kind].large);
    text('#track',q===4&&boss?.hp===0?say('Hồi sinh sau ','Respawns in ')+Math.ceil(boss.respawn)+'s':
      me.seeking?say('■  Dừng tìm đường','■  Stop tracking'):say('➤  Tự tìm đường','➤  Track quest'));
    text('#zone',zones[region]?.[lang]??'');text('#safety',(safe?say('Khu an toàn','Safe zone'):say('Vùng chiến đấu','Combat zone')));
    $('#safety').style.color=safe?'var(--jade)':'#ffac7b';
    text('#coords',Math.round((me.x-place.bounds.left)/8)+' , '+Math.round((me.y-place.bounds.top)/8));
    for(let i=0;i<binds.length;i++){
      const el=$('#s'+i),cd=me.cd[binds[i]]||0,level=VK.openLevel?.(me,binds[i])??skillDef(binds[i])?.level??0,locked=level>me.level;
      el.classList.toggle('locked',locked);
      // A skill that spends stored charges shows how many there are.
      text('#s'+i+' b',skillDef(binds[i])?.charged?me.shade:'');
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
      lang,log,tasks,chapters,zones,place,radar:$('#radar'),hover,tracking:$('#track').textContent
    });
    if(screen==='map')view.map($('#atlas').getContext('2d'),me,enemies,true);
  }
  function setupHUD() {
    $('#hero').dataset.school='';
    document.documentElement.lang=lang?'en':'vi';
    document.querySelectorAll('[data-icon]').forEach(el=>el.src=iconURL(el.dataset.icon));
    const slot=(id,key,title,nav=false)=>'<button class="slot" id="'+id+'" data-do="'+id+'" title="'+escape(title+'  ['+key+']')+'" aria-label="'+escape(title)+'">'+icon(id)+
      (nav?'<small>'+title+'</small>':'<kbd>'+key+'</kbd><em hidden></em>')+'<b></b></button>';
    $('#actions').innerHTML=skills.map((s,i)=>slot('s'+i,['Q','W','E','R'][i],s.name[lang]+' • '+s.mp+' MP')).join('')+
      slot('s4','C',say('Chiêu phụ','Extra skill'))+
      slot('potion','H',say('Hồi 55% sinh lực','Restore 55% health'))+slot('elixir','G',say('Hồi 55% nội lực','Restore 55% mana'))+slot('auto','Z',say('Tự luyện công','Auto-train'));
    $('#commands').innerHTML=slot('bag','B',say('Túi đồ','Bag'),true)+slot('skills','K',say('Võ học','Skills'),true)+
      slot('home','T',say('Hồi thành','Return'),true)+slot('options','Esc',say('Cài đặt','Menu'),true);
    attachHUD();
    $('#mini').title=say('Bản đồ','Map')+' [M]';showFifth();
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
    store();
  }
  // What each heavenly skill does at rank `r`, from the same numbers as the rules.
  const pct=v=>Math.round(v*100)+'%';
  const deeds=[
    r=>say('+'+pct(gift.zeal(r))+' công, +'+gift.zealCrit(r)+'% chí mạng trong 30 giây.','You gain +'+pct(gift.zeal(r))+' attack and +'+gift.zealCrit(r)+'% critical chance for 30 seconds.'),
    r=>say('+'+gift.keen(r)+'% chí mạng. Mỗi đòn trúng có '+pct(gift.mend(r))+' cơ hội hồi 2% sinh lực.','Critical chance +'+gift.keen(r)+'%. Each hit has a '+pct(gift.mend(r))+' chance to restore 2% health.'),
    ()=>say('Đâm liên tiếp 5 thương cực nhanh vào kẻ địch phía trước.','Five lightning-fast thrusts at every foe ahead.'),
    r=>say('Tăng toàn bộ năng lực thương pháp: +'+pct(gift.war(r))+' công, +'+gift.warCrit(r)+'% chí mạng, +'+pct(gift.warVigor(r))+' sinh lực.','Raises all spear ability: attack +'+pct(gift.war(r))+', critical chance +'+gift.warCrit(r)+'%, health +'+pct(gift.warVigor(r))+'.'),
    ()=>say('Đánh liền 10 chiêu như sét vào mọi kẻ địch xung quanh. Trong lúc ra chiêu giảm 80% sát thương phải chịu.','Ten blows like lightning at every foe around you. You take 80% less damage meanwhile.'),
    r=>say('Vòng sáng hộ thể: giảm '+pct(gift.march(r))+' sát thương phải chịu trong 8 giây.','A protective ring: you take '+pct(gift.march(r))+' less damage for 8 seconds.'),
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
  // The same for the Võ Đang swords.
  const verses=[
    ()=>say('Kiếm khí giáng xuống mục tiêu, đánh 2 lần vào kẻ địch ở sát bên.','Sword energy falls on the target and strikes everyone close to it twice.'),
    r=>say('Trong 15 giây, nội lực gánh '+pct(gift.ward(r))+' sát thương phải chịu, chừng nào còn nội lực. Bảo vệ cả đồng đội ở gần.','For 15 seconds mana pays '+pct(gift.ward(r))+' of the damage you take, as long as it lasts. Also protects allies nearby.'),
    ()=>say('Kiếm trận âm dương mở ra dưới mục tiêu, đánh 2 lần vào mọi kẻ địch trong vùng rộng.','A yin and yang sword circle opens under the target and strikes everyone in a wide area twice.'),
    r=>say('Mỗi đòn trúng có '+pct(gift.jolt(r))+' cơ hội làm choáng '+swords[3].stun+' giây. Công tăng thêm '+pct(gift.inner(r))+' nội lực tối đa (+'+Math.round(stats(me).mp*gift.inner(r))+'). Mỗi mục tiêu chỉ bị choáng lại sau '+swords[3].rest+' giây; Quỷ Vương miễn choáng.','Each hit has a '+pct(gift.jolt(r))+' chance to stun for '+swords[3].stun+' second. Attack grows by '+pct(gift.inner(r))+' of maximum mana (+'+Math.round(stats(me).mp*gift.inner(r))+'). A foe can be stunned again after '+swords[3].rest+' seconds; the Oni King is immune.'),
    ()=>say('Muôn vàn thanh kiếm từ trời trút xuống mục tiêu, đánh 10 lần vào mọi kẻ địch trong vùng rộng.','Countless swords rain from the sky on the target and strike everyone in a wide area 10 times.'),
    ()=>me.kit?say('Linh ảnh vung kiếm 3 lần. Mỗi nhát phóng một luồng kiếm khí dọc mặt đất, chỉ gây sát thương một lần lên mỗi địch. Nhát cuối bay xa nhất.','The spirit strikes three times. Each slash sends a wave of Qi along the ground and hits each foe once. The last wave travels farthest.'):say('Kiếm hóa thân: linh ảnh khổng lồ của bạn hiện ra, cùng bạn vung 3 nhát kiếm hình trăng khuyết mang sấm sét, trúng mọi kẻ địch trước mặt và hai bên.','The sword becomes the swordsman: a giant spirit of you appears and mirrors 3 crescent slashes full of lightning, striking every foe in front of you and at your sides.')
  ];
  // The same for the flame spear. From 35 on they are the battle hero's, see `arcane` in game.js.
  const fires={
    0:()=>say('Đâm thương lửa hình rồng, quét kẻ địch trước mặt.','A dragon of fire that sweeps the foes ahead.'),
    1:()=>say('Sóng lửa trồi lên theo đường thẳng, đẩy lùi quái thường. Bậc 5: tỏa ra 5 luồng lửa.','Flames erupt in a line and push back lesser foes. Rank 5: five lines of fire.'),
    2:()=>say('Sen lửa nở quanh người. +12% công trong 6 giây.','A lotus of fire around you. You gain 12% attack for 6 seconds.'),
    3:()=>say('Biển lửa quanh mục tiêu. Giảm 18% kháng hỏa và thiêu đốt 4 giây.','A field of fire around the target. Cuts fire resistance by 18% and burns for 4 seconds.'),
    35:r=>say('Hồi sinh lực bằng '+(gift.drain(r)*100).toFixed(1).replace('.0','')+'% sát thương gây ra.','Heals you for '+(gift.drain(r)*100).toFixed(1).replace('.0','')+'% of the damage you deal.'),
    36:()=>say('Từ bậc 3: vòng sen ở lại 4 giây rồi nổ 35% sát thương bạn gây ra bên trong (tối đa 220% công) và làm choáng 1.2 giây.','From rank 3 the lotus stays for 4 seconds, then explodes for 35% of the damage you dealt inside (up to 220% ATK) and stuns for 1.2 seconds.'),
    37:()=>say('Ngọn thương lửa giáng vào một mục tiêu. Giảm 20% kháng hỏa và thiêu đốt 4 giây.','One huge spear of fire on a single foe. Cuts fire resistance by 20% and burns for 4 seconds.'),
    38:r=>say('Áo lửa hộ thể '+VK.arcane[38].time+' giây: giảm '+pct(gift.coat(r))+' sát thương phải chịu và thiêu đốt kẻ địch ở sát bên.','A coat of fire for '+VK.arcane[38].time+' seconds: you take '+pct(gift.coat(r))+' less damage and foes close to you burn.')
  };
  // What skill `i` does at rank `r`, in the words of the panel. The battle's panel uses them too.
  function deed(i,r) {
    const school=me.school,sect=sects[school];
    if(sect)return say(...VK.sectArt[sect.key].words[i-sect.first](r,sect.skills[i-sect.first],me));
    // The heavenly skills start at id 4, after the four shared ones.
    return (school===1?deeds[i-4]:school===3?fires[i]:school===4?lore[i-den]:school===5?verses[i-sworn]:null)?.(r);
  }
  // Kiếm and Trượng can no longer be picked here. A hero who is one still sees his own skills.
  const retired=[0,2];
  // Skills panel: one tab per discipline. The flame spear lists every technique as a card.
  function arts() {
    const mine=tab===me.school,town=place.free||place.peaceful(me.x,me.y),shown={...me,school:tab},rank=i=>rankOf(shown,i);
    // Four small buttons put a skill on a key; the lit one is where it sits now.
    const keys=i=>{
      if(!castable(tab,i))return '';
      const at=bindsOf(shown).indexOf(i);
      return '<span class="keys">'+['Q','W','E','R'].map((key,slot)=>
        action('bind:'+i+'-'+slot,key,at===slot,!mine||rank(i)<1).replace('<button','<button aria-label="'+escape(say('Gán phím ','Put on key ')+key)+'" aria-pressed="'+(at===slot)+'"')).join('')+'</span>';
    };
    const bonus=i=>Math.round((i?skillOf(shown,i).power:schools[tab].damage)*(1+.18*(rank(i)-1))*100)+'% ATK';
    const up=i=>{
      const sk=skillOf(shown,i),open=sk.level<=me.level;
      return action('rank:'+i,open?'+1':'Lv.'+sk.level,true,!mine||!open||me.points<=0||rank(i)===topRank(i));
    };
    const head='<div class="buttons tabs">'+schools.map((school,i)=>retired.includes(i)?'':action('school:'+i,school.name[lang],tab===i)).join('')+'</div>'+
      '<p></p><p>'+schools[tab].description[lang]+'</p><small>'+
      (mine?say(...words?.school??['Đang dùng. Chỉ đổi môn phái trong làng, giữ nguyên trang bị và cấp chiêu.','In use. Switch in the village; gear and skill ranks are kept.']):
        say(...words?.viewing??['Chỉ đang xem. Về làng rồi chọn lại thẻ này để sử dụng.','Viewing only. Return to the village and pick this tab again to use it.']))+
      '</small><h3>'+say('Chiêu thức','Techniques')+'</h3><p>'+say('Điểm tiềm năng','Skill points')+' • '+me.points+'</p><small>'+say('Bấm Q, W, E hoặc R dưới mỗi chiêu để gán phím. Đánh thường dùng chiêu ở phím Q trước.','Press Q, W, E or R under a skill to put it on that key. Attacks lead with the skill on key Q.')+'</small>'+
      (dev?'<div class="buttons">'+action('dev:points',say('DEV: +5 điểm','DEV: +5 points'))+action('dev:level',say('DEV: +5 cấp','DEV: +5 levels'),false,me.level>=cap)+
        action('dev:max',say('DEV: Cấp '+cap,'DEV: Level '+cap),false,me.level>=cap)+
        action('dev:reset',say('DEV: Tẩy điểm','DEV: Reset ranks'),false,me.ranks.every(r=>r===1)&&[me.heaven,me.palms,me.swords,...Object.values(me.arts)].every(list=>!list.some(r=>r)))+
        action('dev:eager',say('DEV: Không hồi chiêu ','DEV: No cooldown ')+(me.eager?say('BẬT','ON'):say('TẮT','OFF')),me.eager)+'</div>':'');
    const clan={1:['Thiên Vương','Heavenly'],4:['Cái Bang','Palm'],5:['Võ Đang','Wudang']}[tab]||sects[tab]&&schools[tab].name;
    const foot='<p></p><small>'+say('Mỗi cấp nhân vật cho 1 điểm. '+(clan?'Đòn thường: mỗi bậc cộng 18% sát thương cơ bản. Chiêu '+(clan[0])+': học bằng 1 điểm, mỗi bậc sau cộng 5%.':'Mỗi bậc cộng 18% sát thương cơ bản của chiêu.')+'','Each level awards 1 point. '+(clan?'The basic attack gains 18% base damage a rank. '+(clan[1])+' skills take 1 point to learn and gain 5% a rank after that.':'Each rank adds 18% of the base skill damage.')+'')+'</small>';
    const card=(pic,level,name,tag,text,meta,button='',cls='',dock='')=>
      '<div class="tech '+cls+(me.level<level?' shut':'')+'">'+icon(pic)+'<span><small class="tag">'+tag+'</small><b>'+name+'</b><small>'+text+'</small>'+
      (meta?'<small class="meta">'+meta+'</small>':'')+dock+'</span>'+button+'</div>';
    const cost=sk=>'CD '+sk.cd+'s · '+sk.mp+' '+say('nội lực','MP');
    // Cards go by level; ids, keys and ranks still go by a skill's place in its list.
    const crown=(title,list,start,text,letter)=>'<h3>'+title+'</h3>'+list.map((sk,k)=>[sk,k]).sort((a,b)=>a[0].level-b[0].level).map(([sk,k])=>{
      const i=k+start,r=rank(i),kind=sk.power||sk.effigy?say('Chủ động','Active'):sk.time?say('Hỗ trợ','Buff'):say('Bị động','Passive');
      const hits=(sk.hits>1?sk.hits+' × ':'')+Math.round(sk.power*(1+.05*(Math.max(1,r)-1))*100)+'% ATK · ';
      return card(letter+k,sk.level,sk.name[lang]+' '+r+'/'+sk.max,kind+' · Lv.'+sk.level,text[k](Math.max(1,r)),
        sk.cd?(sk.power?hits:'')+cost(sk):'',up(i),'',keys(i));
    }).join('');
    // A later sect brings the words of its own skills.
    function sectCards({key,first,skills}) {
      const words=VK.sectArt[key].words.map((line,k)=>r=>say(...line(r,skills[k],shown)));
      return crown(say('Võ công '+schools[tab].name[0],schools[tab].name[1]+' arts'),skills,first,words,'a:'+key+':');
    }
    if(tab!==3)return head+skills.filter((_,i)=>castable(tab,i)).map((sk,i)=>
      '<div class="row">'+icon(skillIcon(shown,i))+'<span><b>'+(i?sk.name[lang]:schools[tab].attack[lang])+' '+rank(i)+'/5</b><small>'+
        (i?(lang?['','Piercing wave','Lotus area attack','Dragon area attack']:['','Kiếm khí xuyên địch','Liên hoa diện rộng','Long khí diện rộng'])[i]:schools[tab].name[lang])+
        ' · '+bonus(i)+'</small><small>'+sk.cd+'s · '+sk.mp+' MP</small>'+keys(i)+'</span>'+up(i)+'</div>').join('')+(tab===1?crown(say('Võ công Thiên Vương','Heavenly king arts'),heaven,4,deeds,'k'):
        tab===4?crown(say('Võ công Cái Bang',"Beggars' Sect arts"),palms,den,lore,'p'):
        tab===5?crown(say('Võ công Võ Đang','Wudang arts'),swords,sworn,verses,'w'):
        sects[tab]?sectCards(sects[tab]):'')+foot;

    const lock=level=>me.level<level?say('Chưa mở','Locked')+' · Lv.'+level:say('Đã mở','Unlocked');
    const role=[say('Chủ lực','Main'),say('Chủ động','Active'),say('Hỗ trợ','Buff')];
    const list=embers.map((sk,i)=>card('f'+i,sk.level,sk.name[lang]+' '+rank(i)+'/5',role[i]+' · Lv.'+sk.level,fires[i](),
      bonus(i)+' · '+cost(sk),up(i),'',keys(i)));
    const form=(sk,i)=>{
      const on=(me.form===1?1:0)===i;
      return card('f'+(3+i),sk.level,sk.name[lang]+' '+rank(3)+'/5',(i?say('Đơn thể','Single target'):say('Quần công','Area'))+' · '+cost(sk),
        fires[i?37:3](),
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
      '<small>'+say(...words?.form??['Chọn một hình thái để dùng. Chỉ đổi trong làng.','Choose the form to use. Change it in the village.'])+'</small>'+foot;
  }
  function panel(id) {
    release();hold.end();VK.sfx?.hush();
    if(id==='skills'&&screen!==id)tab=me.school;
    if(id!==screen)$('#body').scrollTop=0;
    screen=id;
    const s=stats(me);
    const basic='<p>'+escape(me.name)+' · Lv. '+me.level+'　'+money(me.coins)+'　'+icon('potion')+' × '+me.potions+'　'+icon('elixir')+' × '+me.elixirs+'</p>';
    const current=me.gear.map((it,i)=>equipment(it,i,'current')).join('');

    switch(id) {
      case 'bag':
        show(say('Nhân vật','Character'),basic+
          '<div class="stats"><span>ATK '+s.atk+' · DEF '+s.def+'</span><span>CRIT '+s.crit+'%</span><span>EXP '+(me.kit?VK.experience(me).value+' / '+VK.experience(me).total:me.xp+' / '+need(me.level))+'</span><span>'+say('Đã hạ','Kills')+' '+me.kills+'</span></div>'+
          '<h3>'+say('Trang bị','Equipped')+'</h3>'+current+
          '<h3>'+say('Túi đồ','Bag')+' · '+me.bag.length+'/24</h3>'+
          (me.bag.length?me.bag.map((it,i)=>equipment(it,i,'bag')).join(''):'<small>'+say('Đánh quái để nhặt trang bị.','Defeat enemies to collect gear.')+'</small>')+
          (training?'':'<div class="buttons">'+action('visit:smith',say('Tìm thợ rèn','Visit smith'))+action('visit:herbalist',say('Mua thuốc','Visit herbalist'))+'</div>'));
        break;
      case 'skills':
        // A battle hero has his own five places in place of the adventure's ranks.
        show(say('Võ học','Martial arts'),me.kit&&siege?.arts?siege.arts(deed):arts());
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
      case 'map': {
        const {left,right,top,bottom}=place.bounds;
        show(say('Bản đồ','World map'),'<p>'+say(...words?.map??['Chạm để di chuyển. Vòng vàng đánh dấu mục tiêu.','Tap to travel. The gold ring marks your objective.'])+'</p><canvas id="atlas" width="768" height="'+Math.round(768*(bottom-top)/(right-left))+'"></canvas>'+
          // The shortcuts lead to places of the ferry only.
          (place===VK.maps.ferry?'<div class="buttons">'+Object.keys(zones).map((z,i)=>action('place:'+i,zones[z][lang])).join('')+'</div>':'')+
          (siege?.overview()??'')+
          (training?'':'<div class="buttons">'+action('guide',tasks[me.quest][lang],true)+'</div>'),true);
        hud();
        break;
      }
      case 'siege':show(...siege.content());break;
      case 'build':show(...siege.build());break;
      case 'supply':show(...siege.supply());break;
      case 'options':
        show('Vân Kiếm', '<p>'+say(...words?.place??['Hành trình tại Bến Hoa Đăng','A journey from Lantern Ferry'])+'</p>'+
          '<form id="rename"><input maxlength="16" required aria-label="Name" value="'+escape(me.name)+'"><button>'+say('Đổi tên','Rename')+'</button></form>'+
          '<div class="buttons">'+action('lang',lang?'Tiếng Việt':'English')+action('sound',say('Âm thanh','Sound')+' '+(sound?'ON':'OFF'))+
          action('zoom',say('Thu phóng','Zoom')+' '+Math.round(view.zoom*100)+'%')+'</div>'+
          '<div class="buttons">'+action('history',say('Nhật ký','Journal'))+action('map',say('Bản đồ','Map'))+(training?'':action('backup',say('Xuất tiến trình','Export save'))+action('restore',say('Nhập tiến trình','Import save')))+
            (dev&&siege&&solo.siege.waves?action('siege:open',say('Đánh lại trận này','Restart battle')):'')+'</div>'+
          (dev&&!training?'<p><a href="?">'+say('DEV: Vào Sân Luyện','DEV: Training ground')+'</a> · <a href="?map=gates">'+say('DEV: Vào Ba Cửa','DEV: Three Roads')+'</a></p>':'')+
          '<h3>'+say('Điều khiển','Controls')+'</h3><p>'+say(...words?.help??['Chạm đất để đi, chạm người để trò chuyện hoặc đánh. Chạm nhiệm vụ để tự tìm đường. Vòng đỏ báo đòn đánh sắp tới.','Tap to move, talk or attack. Tap the quest to follow it. Step outside red circles before enemies strike.'])+'</p>'+
          '<small>↑ ↓ ← → · '+say('Chạy','Run')+'　 F · '+say('Tương tác','Interact')+'<br>Q / W / E / R'+(fifth?' / C':'')+' · '+say('Chiêu thức','Skills')+'　 H · '+say('Bình sinh lực','Healing potion')+'　 G · '+say('Bình nội lực','Mana potion')+'<br>'+(training?say(...words.keys):'J · '+say('Nhiệm vụ','Quest'))+'　 Z · Auto　 T · '+say('Về làng','Home')+
          '<br>B · '+say('Túi đồ','Bag')+'　 K · '+say('Võ học','Skills')+'　 M · '+say('Bản đồ','Map')+'</small><h3>'+
          (training?say(...words.store):warned?say('Lưu trữ không khả dụng','Storage unavailable'):say('Tự lưu trên trình duyệt','Autosaves in this browser'))+'</h3>');
        break;
      case 'history':
        show(say('Nhật ký','Journal'),'<h3>'+say('Gần đây','Recent events')+'</h3>'+
          log.slice().reverse().map(s=>'<p>'+escape(s)+'</p>').join(''));
        break;
    }
  }
  function backup() {
    if(training)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify({game:'van-kiem',version:1,hero:VK.save(hero)})],{type:'application/json'}));
    const link=document.createElement('a');
    link.download='Van-Kiem-Save.json';link.href=url;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  async function restore(file) {
    if(!file||training)return;
    try {
      if(file.size>100000)throw new Error();
      const data=JSON.parse(await file.text());
      if(data?.game!=='van-kiem'||data.version!==1)throw new Error();
      if(!Array.isArray(data.hero?.gear)||!Array.isArray(data.hero?.bag))throw new Error();
      if(![...data.hero.gear,...data.hero.bag].every(i=>i&&Object.keys(i).every(k=>['slot','tier','plus'].includes(k))))throw new Error();
      data.hero=VK.refit(data.hero);
      const check=new Game(undefined,place).add('solo',data.hero);
      if(JSON.stringify(VK.save(check))!==JSON.stringify(data.hero))throw new Error();
      if(!confirm(say('Thay thế tiến trình hiện tại bằng bản lưu của ','Replace your current progress with the save for ')+check.name+'?'))return;
      Object.assign(hero,check);solo.events.length=0;
      solo.enemies.splice(0,solo.enemies.length,...new Game(undefined,place).enemies);
      solo.loot.length=0;
      view.effects=[];view.pos.clear();log=[];close();hud();welcome();
    }catch {toast(say('Bản lưu không hợp lệ','Cannot load this save'))}
  }
  function go(point) {
    close();send('walk',point);view.event({...point,type:'walk'});
  }
  function activate(command) {
    const [id,arg]=command.split(':'),i=Number(arg);
    if(siege?.holds(id))return;
    switch(id) {
      case 'close':close();break;
      case 'bag':case 'skills':case 'map':case 'options':case 'history':
        if(screen===id)close();else panel(id);
        break;
      case 'visit':close();send('target',{i:arg});break;
      case 'place':go([{x:0,y:0},{x:368,y:52},{x:730,y:5},{x:925,y:-138}][i]);break;
      case 'guide': {
        if(training)break;
        const stop=me.seeking;close();send(stop?'stop':'guide');break;
      }
      case 'home':
        if(me.recallCD>0)toast(say('Hồi thành sau ','Recall in ')+Math.ceil(me.recallCD)+'s');
        else send('home');
        break;
      case 'potion':
        if(!me.potions)toast(say(...words?.potions??['Hết bình sinh lực • Gặp A Liên','No healing potions • Visit Liên']));
        else if(me.hp>=stats(me).hp)toast(say('Sinh lực đã đầy','Health is full'));
        else send('potion');
        break;
      case 'elixir':
        if(!me.elixirs)toast(say(...words?.potions??['Hết bình nội lực • Gặp A Liên','No mana potions • Visit Liên']));
        else if(me.mp>=stats(me).mp)toast(say('Nội lực đã đầy','Mana is full'));
        else send('elixir');
        break;
      case 'auto':
        send(me.seeking?'stop':'auto');break;
      case 'school':
        tab=i;
        if((place.free||place.peaceful(me.x,me.y))&&me.school!==i)send('school',{i});
        panel('skills');break;
      case 'form':case 'equip':case 'sell':case 'rank':case 'forge':case 'buy':
        send(id,{i});break;
      case 'bind': {
        const [skill,slot]=arg.split('-').map(Number);
        send('bind',{i:skill,slot});break;
      }
      case 'dev':send('dev',{what:arg});break;
      case 'siege':siege?.act(arg);break;
      case 'lang':
        lang=1-lang;write('vankiem.lang',lang);log=[];setupHUD();panel('options');welcome();drawer?.relabel();siege?.relabel();break;
      case 'zoom':
        view.zoom=({1:1.25,1.25:1.5,1.5:.85,.85:1})[view.zoom];resize();panel('options');break;
      case 'sound':
        sound=!sound;write('vankiem.sfx',sound);VK.sfx?.setOn(sound);
        unlockAudio();effect('heal');panel('options');break;
      case 'backup':backup();break;
      case 'restore': {
        const picker=document.createElement('input');
        picker.type='file';picker.accept='.json';
        picker.onchange=()=>restore(picker.files[0]);
        picker.click();break;
      }
      default:
        if(/^s[0-4]$/.test(id)) {
          const k=Number(id[1]);
          // A battle hero's first key casts its skill; his basic attack finds its own foe.
          if(k===0&&!me.kit&&me.focus===null&&!me.manual&&skillOf(me,bindsOf(me)[0])?.power) {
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
    VK.sfx?.allow();VK.sfx?.unlock?.(audio);
  }
  function direction() {
    const held=k=>Number(keys.has(k));
    send('keys',{x:held('arrowright')-held('arrowleft'),y:held('arrowdown')-held('arrowup')});
  }
  function release() {if(keys.size){keys.clear();direction()}}
  const moves=['arrowup','arrowleft','arrowdown','arrowright'];
  const shortcuts={q:'s0',' ':'s0',w:'s1',e:'s2',r:'s3',h:'potion',g:'elixir',z:'auto',b:'bag',c:'bag',k:'skills',m:'map',j:'guide',t:'home',enter:'history'};
  // C is the bag's too, until there is a fifth skill to cast.
  const shortcut=k=>k==='c'&&bindsOf(me).length===5?'s4':shortcuts[k];
  function tapWorld(e) {
    if(screen)return;
    unlockAudio();release();
    // A supply in hand takes the tap.
    if(siege?.aimed(view.world(e.clientX,e.clientY),e.shiftKey))return;
    if(drawer?.click(view.world(e.clientX,e.clientY),e.shiftKey)||siege?.holds('walk'))return;
    const target=view.pick(e.clientX,e.clientY);
    if(target)send('target',{i:target.id});
    else {go(view.world(e.clientX,e.clientY));return true}
  }
  // The sword shows where a click would set the hero on a foe, else the arrow. It is asked once a
  // frame, as a foe may walk under a mouse that lies still, or die there.
  let pointer=null,striking=false;
  function aim() {
    let on=false;
    // A panel, a fallen hero, a supply in hand or something being placed takes the click instead.
    if(pointer&&!screen&&!siege?.holds('walk')&&!siege?.aiming&&!drawer?.placing&&!hold.on) {
      const hit=view.pick(pointer.x,pointer.y);
      on=!!hit&&solo.foe(hit.id)?.hp>0;
    }
    if(on!==striking){striking=on;$('#world').classList.toggle('strike',on)}
  }
  function controls() {
    document.addEventListener('pointerover',e=>{hover=e.target.closest('[data-do]')?.id||''});
    document.addEventListener('focusin',e=>{hover=e.target.id||''});
    document.addEventListener('focusout',()=>{hover=''});
    $('#world').addEventListener('pointerdown',e=>{
      if(screen||siege?.press(e)||e.button!==0)return;
      // Only a press that set him walking may be held; a finger drags the view instead.
      if(!tapWorld(e)||e.pointerType==='touch')return;
      hold.start(e,performance.now());
      // The release is then told here even over the HUD or outside the window.
      $('#world').setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointermove',hold.move);
    window.addEventListener('pointerup',hold.release);
    window.addEventListener('pointercancel',hold.end);
    window.addEventListener('blur',hold.end);
    // Right click drops what was about to be placed. A siege map has more uses for that button.
    if(training&&!siege)$('#world').addEventListener('contextmenu',e=>{e.preventDefault();drawer?.cancel()});
    // Where a mouse or pen rests on the field; null over the HUD, a panel or outside the window.
    const rest=e=>{pointer=e.pointerType!=='touch'&&e.target===$('#world')?{x:e.clientX,y:e.clientY}:null};
    document.addEventListener('pointerover',rest);
    document.addEventListener('pointermove',rest);
    document.addEventListener('pointerout',e=>{if(!e.relatedTarget)pointer=null});
    document.addEventListener('click',e=>{
      unlockAudio();
      if(e.target===$('#overlay')){close();return}
      if(e.target.id==='atlas'){
        const rect=e.target.getBoundingClientRect(),{left,right,top,bottom}=place.bounds;
        const at={x:left+(right-left)*(e.clientX-rect.left)/rect.width,y:top+(bottom-top)*(e.clientY-rect.top)/rect.height};
        if(siege?.jump(at))close();else go(at);
        return;
      }
      const button=e.target.closest('[data-do]');
      if(button&&!button.disabled&&(!screen||button.closest('section'))&&!siege?.pressed(button.id))activate(button.dataset.do);
    });
    document.addEventListener('submit',e=>{
      e.preventDefault();
      const input=e.target.querySelector('input'),text=input.value.trim();
      if(!text)return;
      if(e.target.id==='rename')send('rename',{name:text});
    });
    window.addEventListener('keydown',e=>{
      if(dev&&training&&VK.heavenly?.key(e,solo,me,view,screen||clock.paused)){unlockAudio();return}
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      const k=e.key.toLowerCase();
      if(e.target.tagName==='INPUT'&&k!=='escape')return;
      if(k==='escape'){if(!e.repeat){if(screen)close();else if(!siege?.unaim()&&!drawer?.cancel())panel('options')}return}
      if(screen){
        if(siege?.panelKey(e,k))return;
        if(shortcut(k)===screen&&!e.repeat)close();
        return;
      }
      if(siege?.key(e,k))return;
      if(drawer) {
        // Keys that press the drawer's focused button must not also strike.
        if((k===' '||k==='enter')&&e.target.closest?.('#training'))return;
        if(drawer.key(e,k)){e.preventDefault();return}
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
      if(!moves.includes(k)&&!shortcut(k)&&k!=='f')return;
      e.preventDefault();if(e.repeat)return;
      unlockAudio();
      if(moves.includes(k)){keys.add(k);direction()}
      else if(k==='f'){
        const target=nearest(me,[...npcs,...enemies.filter(m=>m.hp>0)]);
        if(target)send('target',{i:target.id});
      } else activate(shortcut(k));
    });
    window.addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase()))direction()});
    window.addEventListener('blur',release);
    window.addEventListener('resize',resize);
    window.addEventListener('pagehide',()=>{release();store()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){release();hold.end();store()}});
  }
  function resize(){
    view.resize(innerWidth,innerHeight);regions=VK.layout(innerWidth,innerHeight,place,fifth);
    if($('#s0'))attachHUD();
    siege?.resize();
  }
  function welcome() {
    if(training){for(const line of words.welcome)note(say(...line));return}
    note(say('Bến Hoa Đăng • Chạm để di chuyển','Lantern Ferry • Tap to move'));
    note(say('Nhấn J để theo nhiệm vụ. Esc mở cài đặt.','J tracks your quest. Esc opens settings.'));
  }
  let lastTime=0,bank=0,lastHUD=0;
  function tick() {
    if(screen)return;
    solo.step();for(const e of solo.events.splice(0))handle(e);
  }
  function frame(time) {
    const passed=Math.min(.2,(time-lastTime)/1000);lastTime=time;
    // Paused, only the steps asked for one by one are run. A slow machine drops time beyond a second.
    // A pause dialog stops the steps; the coat loop must stop with them.
    const held=clock.paused||!!screen;
    if(held) {
      if(!clock.held){VK.sfx?.hush();clock.held=true}
      VK.sfx?.tick?.({siege:!!solo.siege,school:me.school,sound,running:!!audio&&audio.state==='running',paused:true,coat:me.coat,down:me.down});
      bank=0;
      for(;clock.steps>0;clock.steps--)tick();
    } else {
      clock.held=false;
      clock.steps=0;bank=Math.min(1,bank+passed*clock.speed);
      for(;bank>=VK.dt;bank-=VK.dt)tick();
      VK.sfx?.tick?.({siege:!!solo.siege,school:me.school,sound,running:!!audio&&audio.state==='running',paused:false,coat:me.coat,down:me.down});
    }
    if(time-lastHUD>90){hud();lastHUD=time}
    drawer?.frame(time);
    siege?.frame(time);
    view.loot=solo.loot;
    view.siege=solo.siege;
    view.draw(time/1000,me,enemies,lang);
    if(screen)hold.end();else hold.frame(time);
    aim();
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
      // Before the view: it may take the map's canvas out of the compass.
      if(training&&solo.siege)siege=VK.siegeScreen?.({game:solo,hero,view:()=>view,screen:()=>screen,send,say,icon,toast,note,
        panel,close,tap:tapWorld,cancel:()=>drawer?.cancel(),changed:()=>{hud();drawer?.relabel()}});
      view=new View($('#world'),$('#labels'),$('#radar'),place);
      view.loot=solo.loot;view.siege=solo.siege;
      view.resize(innerWidth,innerHeight);regions=VK.layout(innerWidth,innerHeight,place);
      if(training) {
        $('#journal').hidden=true;
        $('#loading small').textContent=say(...words.place);
      }
      controls();welcome();setupHUD();store();VK.sfx?.setOn(sound);
      setInterval(store,4000);
      if(training) {
        drawer=VK.trainingPanel?.({game:solo,hero,view,clock,send,say,icon,toast,note,address,words,
          refresh:()=>{hud();if(screen)panel(screen)}});
        // What the address asks for. The scene comes first, as it sets up the hero's field.
        const {scene,seed,level,school}=address;
        if(VK.training.scenes.some(s=>s.id===scene&&s.ready))send('dev',{what:'scene',id:scene,seed:seed??1});
        // A battle starts a hero low; the training ground gives one who knows everything.
        const rank=level??(address.map==='gates'?20:undefined);
        if(rank!==undefined)send('dev',{what:'setlevel',n:rank});
        if(school!==undefined)send('dev',{what:'school',i:school});
      }
      siege?.resize();
      if(solo.siege?.waves)siege?.open();
      view.draw(performance.now()/1000,me,enemies,lang);
      $('#loading').hidden=true;
      requestAnimationFrame(frame);
    }catch(err){
      $('#loading small').textContent='Could not start • '+err.message;
      throw err;
    }
  }
  requestAnimationFrame(()=>requestAnimationFrame(start));
})();
