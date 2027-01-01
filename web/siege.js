// The screens of a siege, dev only: battle bar, map strip, panels, messages and panning. It only
// reads `game.siege` and sends commands; the rules are in offline/src/siege/siege.js. The pure
// helpers on top need no page, so tests can use them.
(() => {
  'use strict';
  const HALL=['Đại Đường','Clan Hall'];

  // The point of the map under a point of its picture, which shows all of `bounds`.
  function spot({left,right,top,bottom},rect,x,y) {
    const part=(v,from,size)=>Math.max(0,Math.min(1,(v-from)/size));
    return {x:left+(right-left)*part(x,rect.left,rect.width),y:top+(bottom-top)*part(y,rect.top,rect.height)};
  }

  // The field is long, so a plain wheel moves along it and Shift moves across. A trackpad gives
  // both directions at once and browsers may already swap them for Shift: the larger one counts.
  function wheel({deltaX=0,deltaY=0,deltaMode=0,shiftKey=false}) {
    const d=(Math.abs(deltaX)>Math.abs(deltaY)?deltaX:deltaY)*([1,32,400][deltaMode]??1);
    return shiftKey?{x:0,y:d}:{x:d,y:0};
  }

  // Tells a right-drag from a right click, and two fingers from a tap. A finger may be the first
  // of two, so its tap counts only once it is lifted alone. The ground follows hand and fingers.
  function gestures({pan,tap,menu},slop=5) {
    const fingers=new Map();
    let first=null,alone=true,right=null;
    const middle=()=>{
      let x=0,y=0;
      for(const f of fingers.values()){x+=f.x/fingers.size;y+=f.y/fingers.size}
      return {x,y};
    };
    const drop=()=>{fingers.clear();first=right=null};
    return {
      drop,
      // True when the press is taken care of here.
      down(e) {
        if(e.pointerType==='touch') {
          if(!fingers.size){first=e;alone=true}else alone=false;
          fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
          return true;
        }
        if(e.button!==2)return false;
        right={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
        return true;
      },
      move(e) {
        const f=fingers.get(e.pointerId);
        if(f) {
          const from=middle();
          f.x=e.clientX;f.y=e.clientY;
          if(fingers.size>1){const to=middle();pan(from.x-to.x,from.y-to.y)}
        } else if(right?.id===e.pointerId) {
          if(!right.moved&&Math.hypot(e.clientX-right.x,e.clientY-right.y)<slop)return;
          pan(right.x-e.clientX,right.y-e.clientY);
          right={id:right.id,x:e.clientX,y:e.clientY,moved:true};
        }
      },
      up(e) {
        if(fingers.delete(e.pointerId)) {
          if(fingers.size)return;
          const press=first;first=null;
          if(alone&&press)tap(press);
        } else if(right?.id===e.pointerId) {
          const click=!right.moved;right=null;
          if(click)menu();
        }
      },
      // A press the browser took away is neither a tap nor a click.
      cancel(e){if(fingers.delete(e.pointerId))alone=false;else if(right?.id===e.pointerId)right=null}
    };
  }

  // What deserves a warning. A road is named when raiders come to the Hall on it, again only after
  // they were gone and never within `gap` seconds; the Hall once as it falls to a half and a quarter.
  function watch(gap=8) {
    let clock=-Infinity,said=[],calm=[],worst=0;
    return (t,{hall,roads})=>{
      const news=[];
      // Time runs backwards only when a scene or battle began anew.
      if(t<clock){said=[];calm=[];worst=0}
      clock=t;
      roads.forEach((r,i)=>{
        if(!(r.near>0)){calm[i]=true;return}
        if(calm[i]===false||t-said[i]<gap)return;
        calm[i]=false;said[i]=t;news.push({road:i});
      });
      const share=hall.hp/hall.max,now=share<=.25?2:share<=.5?1:0;
      if(now>worst&&hall.hp>0)news.push({hall:now===2?25:50});
      worst=now;
      return news;
    };
  }

  function roadStatus({open,alive,near}) {
    if(!open)return ['Đóng','Closed'];
    if(near>0)return [near+' sát Đại Đường!',near+' at the Hall!'];
    return alive>0?[alive+' giặc',alive+(alive===1?' raider':' raiders')]:['Đang mở','Open'];
  }
  // Whole seconds until the next wave starts by itself, 0 when nothing counts down.
  const countdown=({phase,wave,prep})=>phase==='ready'&&wave>=1&&prep>0?Math.ceil(prep):0;
  // The state of the wave in a few words. Raiders placed by hand count too.
  function waveStatus(s) {
    const {phase,left,alive}=s;
    if(phase==='won')return ['Đại thắng','Victory'];
    if(phase==='lost')return ['Đã thất thủ','Fallen'];
    const wait=countdown(s);
    if(wait)return ['Còn '+wait+' giây','Next in '+wait+' s'];
    const n=left+alive;
    return n>0?['Còn '+n+' giặc',n+(n===1?' raider':' raiders')+' left']:['Yên ắng','All quiet'];
  }
  // Which page the battle panel shows: before the first wave, after the end, or in the middle.
  const page=({phase,wave,left,alive})=>phase==='won'||phase==='lost'?phase:wave||left||alive?'again':'start';

  const percent=(hp,max)=>hp>0?Math.max(1,Math.floor(hp/max*100)):0;
  // The gate the raiders of a road meet first: the standing one furthest out, else a ruin.
  function frontGate(structures,road) {
    let best=null,ruin=null;
    for(const o of structures) {
      if(o.cls!=='gate'||o.road!==road)continue;
      if(!(o.hp>0))ruin=o;
      else if(!best||o.x>best.x)best=o;
    }
    return best||ruin;
  }
  const gateWords=gate=>gate.hp>0?['Cổng '+percent(gate.hp,gate.max)+'%','Gate '+percent(gate.hp,gate.max)+'%']:['Cổng đổ','Gate down'];
  // What is coming in a wave, as {kind:count}: "20 Sơn Tặc, 6 Phi Tặc". Null when nothing is told.
  function waveWords(kinds,types=VK.monsters) {
    const list=Object.entries(kinds||{}).filter(([,n])=>n>0);
    if(!list.length)return null;
    const name=kind=>types?.[kind]?.name??[kind,kind];
    return [list.map(([k,n])=>n+' '+name(k)[0]).join(', '),list.map(([k,n])=>n+' '+name(k)[1]+(n>1?'s':'')).join(', ')];
  }
  // Said the first time each elite shows up.
  const ELITES={
    'war-general':['Phản Tướng: giặc quanh cờ của hắn đánh mạnh và lì hơn','War general: raiders near his banner hit harder and take less'],
    assassin:['Sát Thủ nhảy qua cổng, tìm cung thủ và y binh trước','Assassin: leaps over a gate and hunts archers and healers'],
    'poison-master':['Độc Sư ném bình độc vào chỗ đông người, hãy tránh khỏi vòng độc','Poison master: throws poison into crowds. Leave the circle'],
    'dark-monk':['Tà Tăng có Kim Chung hộ thể, chờ chuông tan rồi hãy dồn đòn','Dark monk: a golden bell shields him. Strike when it fades'],
    sorcerer:['Tà Pháp Sư gọi sét: dồn đòn khi hắn niệm chú để phá chiêu','Sorcerer: calls lightning. Strike hard during his cast to break it'],
    'demon-healer':['Tà Y chữa thương cho giặc, nên hạ hắn trước','Demonic healer: mends the raiders. Fell him first']
  };
  // Losses at the posts that deserve a warning; the higher the number, the worse.
  const LOSSES={gatelow:1,towerfall:1,'general-down':2,gatefall:3};
  // The name a general goes by, from his entry in the arsenal.
  const chief=(unit,types=VK.arsenal)=>Object.values(types??{}).find(d=>d.cls==='general'&&d.unit===unit)?.name??['Võ tướng','The general'];
  // What a warning says about the road named `name`. `back`: seconds until a general returns.
  function lossWords({type,hp,max,near,item,unit},[vi,en],back) {
    const v=vi.toLowerCase(),e=en.toLowerCase();
    switch(type) {
      case 'gatelow': {
        const n=percent(hp,max);
        return ['Cổng '+v+' còn '+n+'%'+(near>0?', '+near+' giặc':''),en+' gate at '+n+'%'+(near>0?', '+near+(near===1?' raider':' raiders'):'')];
      }
      case 'gatefall':return ['Cổng '+v+' đã đổ!','The '+e+' gate has fallen!'];
      case 'towerfall': {
        const [a,b]=VK.arsenal?.[item]?.name??['Tiễn Tháp','Arrow tower'];
        return [a+' ở '+v+' đã đổ!',b+' on the '+e+' has fallen!'];
      }
      case 'general-down': {
        const n=Math.ceil(back);
        const [a,b]=chief(unit);
        return [a+' gục ngã ở '+v+(n>0?', trở lại sau '+n+' giây':'!'),b+' is down on the '+e+(n>0?', back in '+n+' s':'!')];
      }
    }
    return null;
  }
  // One warning a road every `gap` seconds, but a worse one does not wait.
  function warner(gap=8) {
    const last=new Map();
    return (t,road,rank)=>{
      const was=last.get(road);
      // Time runs backwards only when a battle began anew.
      if(was&&t>=was.t&&t-was.t<gap&&rank<=was.rank)return false;
      last.set(road,{t,rank});
      return true;
    };
  }

  // What the game's own screens say differently on the three roads.
  const words={
    place:['Ba Cửa','Three Roads'],
    welcome:[['Ba Cửa • Giữ Đại Đường qua 10 đợt giặc','Three Roads • Hold the Clan Hall through 10 waves'],
      ['Enter gọi đợt giặc. N mở bảng luyện.','Enter calls a wave. N opens the training panel.']],
    map:['Chạm để đưa khung nhìn tới đó.','Tap to look at a place.'],
    help:['Chạm đất để đi, chạm kẻ địch để đánh. Kéo chuột phải, lăn chuột hoặc kéo hai ngón để xem chiến trường; giữ Shift khi lăn để xem lên xuống. Chạm chân dung để quay lại nhân vật.',
      'Tap to move or attack. Drag with the right button, use the wheel or drag with two fingers to look around; hold Shift with the wheel to look up and down. Tap the portrait to return to the hero.'],
    keys:['N · Bảng luyện　 V · Xây thủ　 X · Tiếp tế　 Enter · Nghênh chiến　 P · Tạm dừng',
      'N · Training panel　 V · Build　 X · Supplies　 Enter · Call the wave　 P · Pause']
  };
  VK.siegeTools={ELITES,spot,wheel,gestures,watch,roadStatus,countdown,waveStatus,page,words,frontGate,gateWords,waveWords,chief,lossWords,warner,LOSSES};

  const FOLLOW=new Set(['arrowup','arrowleft','arrowdown','arrowright',' ','q','w','e','r']);
  // What a fallen hero cannot do. Asking for it is no mistake worth a message.
  const HELD=new Set(['walk','potion','elixir','home','auto','guide','s0','s1','s2','s3','s4']);
  const SILENT=new Set(['locked','unlearned','uncharged','aimless','mana']);

  VK.siegeScreen=({game,hero,view,screen,send,say,icon,toast,note,panel,close,tap,cancel,changed})=>{
    const place=game.map,battle=game.siege.waves>0,wide=!!place.wide;
    const t=pair=>say(...pair),down=()=>hero.down>0;
    const frame=document.querySelector('#game'),world=document.querySelector('#world');
    const alarms=watch(),losses=warner();
    const met=new Set();
    // One a wave: the journal shows only its last two lines.
    const meet=kinds=>{
      const k=Object.keys(kinds??{}).find(k=>kinds[k]>0&&ELITES[k]&&!met.has(k));
      if(k){met.add(k);note(t(ELITES[k]),true)}
    };
    // The build menu: only where the defenses and build.js are loaded.
    const builder=game.siege.defense?VK.buildScreen?.({game,hero,view,send,say,icon,panel,close}):null;
    let pick=3,shown='start',due=null,last=0,supplies=null;
    // Right click drops what was in hand: a supply first, then a spawn of the training panel.
    const drop=()=>{if(!supplies?.cancel())cancel()};

    const add=html=>{
      const box=document.createElement('div');
      box.innerHTML=html;
      const el=box.firstElementChild;
      frame.insertBefore(el,document.querySelector('#toasts'));
      return el;
    };
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
    const roadList=()=>'<div class="sg-roads">'+game.siege.roads.map(()=>'<span><b></b><small></small><em class="sg-gate" hidden><i></i><span></span></em></span>').join('')+'</div>';
    function fillRoads(root) {
      const {defense}=game.siege;
      root.querySelectorAll('.sg-roads>span').forEach((el,i)=>{
        const r=game.siege.roads[i],[name,status,meter]=el.children;
        set(name,t(r.name));set(status,t(roadStatus(r)));
        el.className=!r.open?'shut':r.near>0?'near':r.alive>0?'busy':'';
        const gate=defense&&r.open&&frontGate(defense.structures,i);
        meter.hidden=!gate;
        if(!gate)return;
        meter.firstChild.style.width=Math.max(0,gate.hp/gate.max)*100+'%';
        meter.classList.toggle('low',gate.hp/gate.max<=.3);
        set(meter.lastChild,t(gateWords(gate)));
      });
    }
    // The way into the build menu, with the silver at hand.
    const buildButton=cls=>'<button data-do="siege:build" class="'+cls+'">'+icon('coin')+'<b></b><span></span> <kbd>V</kbd></button>';
    const supplyButton=cls=>'<button data-do="siege:supply" class="'+cls+'"><span></span> <kbd>X</kbd></button>';
    function fillSupply(el) {
      set(el.querySelector('span'),say('Tiếp tế','Supply'));
      el.title=say('Tiếp tế (X)','Supplies (X)');
      el.setAttribute('aria-label',el.title);
    }
    if(game.siege.defense?.supplyWhy)supplies=VK.supplyScreen?.({game,hero,view,screen,send,say,toast,panel,close,cancel,add})??null;
    function fillBuild(el) {
      const silver=Math.floor(game.siege.defense.silver),label=say('Xây thủ (V), '+silver+' Bạc','Build defenses (V), '+silver+' silver');
      set(el.querySelector('b'),String(silver));set(el.querySelector('span'),say('Xây','Build'));
      if(el.getAttribute('aria-label')!==label){el.setAttribute('aria-label',label);el.title=label}
    }
    // Where the rules of battle heroes are loaded: their screens (stage.js). A map with waves is then
    // a stage, with its own start, pause and result screens in place of the battle panel.
    let stage=null,staged=false;

    let bar=null,strip=null,radar=null;
    if(battle) {
      frame.classList.add('battle');
      document.querySelector('#location').hidden=true;
      staged=!!(VK.battle&&VK.stageScreen);
      bar=add('<div id="battle" class="frame" role="group"><div class="sg-main"><div class="sg-line"><strong></strong><span></span>'+
        '<button data-do="siege:launch"><span></span> <kbd>Enter</kbd></button></div>'+
        '<div class="sg-row"><div class="sg-hall"><i></i><b></b></div>'+(builder?buildButton('sg-build'):'')+(supplies?supplyButton('sg-supply'):'')+
        (staged?'<button data-do="siege:st.pause" class="sg-pause"><i></i><i></i></button>':'')+'</div></div>'+roadList()+'</div>');
      // Messages and hints start below the bar, whose height depends on the screen.
      const observer=new ResizeObserver(layoutHallHud);
      for(const el of [bar,...frame.querySelectorAll('#hero, #commands')])observer.observe(el);
    }
    if(wide) {
      frame.classList.add('widemap');
      strip=add('<div id="strip"><button class="frame" data-do="siege:base">'+icon('home')+'<small></small></button><div class="frame"></div></div>');
      // The live map moves out of the compass, which has no place here.
      radar=document.querySelector('#radar');
      document.querySelector('#mini').hidden=true;
      strip.lastElementChild.append(radar);
      const look=e=>{
        const at=spot(place.bounds,radar.getBoundingClientRect(),e.clientX,e.clientY);
        view().look(at.x,at.y);
      };
      let held=null;
      radar.addEventListener('pointerdown',e=>{
        if(e.button!==0||screen())return;
        held=e.pointerId;radar.setPointerCapture(held);look(e);
      });
      radar.addEventListener('pointermove',e=>{if(e.pointerId===held)look(e)});
      for(const type of ['pointerup','pointercancel'])radar.addEventListener(type,()=>{held=null});
      radar.addEventListener('contextmenu',e=>e.preventDefault());
    }
    // A map without waves has no battle bar, so the button stands by itself.
    const lone=builder&&!battle?add('<div id="build-open">'+buildButton('frame')+(supplies?supplyButton('frame sg-supply'):'')+'</div>'):null;
    const fallen=add('<div id="fallen" class="frame" role="status" hidden><strong></strong><span></span></div>');
    if(VK.battle)stage=VK.stageScreen?.({game,hero,view,screen,send,say,icon,note,panel,close,changed,add,bar})??null;
    if(staged) {
      // Looking away from a battle under way stops it.
      window.addEventListener('blur',()=>stage.away());
      document.addEventListener('visibilitychange',()=>{if(document.hidden)stage.away()});
    }

    // Looking around, on every map with a siege.
    const hands=gestures({pan:(x,y)=>{if(!screen())view().pan(x,y)},tap,menu:drop});
    let byRight=false;
    world.addEventListener('pointermove',hands.move);
    world.addEventListener('pointerup',hands.up);
    world.addEventListener('pointercancel',hands.cancel);
    window.addEventListener('blur',hands.drop);
    // Some systems send this on the press, some on the release: a right button is judged by the
    // gesture, and only the others (Ctrl+click) cancel here.
    world.addEventListener('contextmenu',e=>{e.preventDefault();if(!byRight)drop()});
    world.addEventListener('wheel',e=>{
      e.preventDefault();
      // A pinch arrives as a wheel with Ctrl.
      if(e.ctrlKey||screen())return;
      const d=wheel(e);
      view().pan(d.x,d.y);
    },{passive:false});

    const button=(act,label,cls='',more='')=>'<button data-do="siege:'+act+'" class="'+cls+'"'+more+'>'+label+'</button>';
    function choice() {
      const names=[['Đường giữa','Middle'],['Trên và dưới','Upper and lower'],['Cả ba đường','All three']];
      return '<h3>'+say('Giặc đến từ mấy đường?','How many roads do raiders take?')+'</h3><div class="sg-pick">'+names.map((name,i)=>
        button('roads-'+(i+1),'<b>'+(i+1)+'</b><small>'+t(name)+'</small>','',' aria-pressed="'+(pick===i+1)+'"')).join('')+'</div>';
    }
    function content() {
      if(staged)return stage.content();
      const s=game.siege,keep=say('Cấp và trang bị được giữ nguyên.','Your level and gear are kept.');
      const look=button('close',say('Xem chiến trường','Look at the field'));
      const text={
        start:[say('Giữ Đại Đường','Hold the Clan Hall'),
          '<p>'+say('Sơn tặc từ bên phải kéo về Đại Đường. Giữ Đại Đường đứng vững qua '+s.waves+' đợt là thắng.','Bandits march on the Clan Hall from the right. Keep it standing through '+s.waves+' waves to win.')+'</p><p>'+
          say('Đến gần, chúng sẽ quay sang đánh bạn. Nếu gục ngã, bạn đứng dậy ở sân trước sau 5 giây.','Come close and they turn on you. If you fall, you rise again in the courtyard after 5 seconds.')+'</p>'],
        won:[say('Đại thắng!','Victory!'),'<p>'+say('Đại Đường vẫn đứng vững sau '+s.waves+' đợt giặc, còn '+Math.ceil(s.hall.hp/s.hall.max*100)+'% độ bền.',
          'The Clan Hall stands after '+s.waves+' waves, with '+Math.ceil(s.hall.hp/s.hall.max*100)+'% of its health.')+'</p><p>'+keep+'</p>'],
        lost:[say('Đại Đường thất thủ','The Clan Hall has fallen'),'<p>'+(s.wave>1?say('Bạn đã dẹp '+(s.wave-1)+' trên '+s.waves+' đợt giặc.','You cleared '+(s.wave-1)+' of '+s.waves+' waves.'):
          say('Giặc đã phá Đại Đường ngay từ đợt đầu.','The first wave broke through.'))+'</p><p>'+keep+'</p>'],
        again:[say('Đánh lại từ đầu','Restart the battle'),'<p>'+say('Trận đang đánh sẽ bị bỏ. ','The battle under way will be lost. ')+keep+'</p>']
      }[shown];
      const guide=shown!=='start'?'':'<p></p><small>Enter · '+say('Gọi đợt giặc kế tiếp','Call the next wave')+'<br>'+
        say('Kéo chuột phải, lăn chuột hoặc kéo hai ngón · Xem chiến trường','Right-drag, wheel or two fingers · Look around')+'<br>'+
        say('Chạm chân dung · Quay lại nhân vật','Tap the portrait · Back to the hero')+'<br>M · '+say('Toàn cảnh','Overview')+
        (builder?'<br>V · '+say('Xây cổng, tháp và đội quân bằng Bạc','Build gates, towers and squads with silver'):'')+
        (supplies?'<br>X · '+say('Dùng địa lôi, bùa và viện binh','Mines, charms and reinforcements'):'')+'</small>';
      return [text[0],text[1]+choice()+'<div class="buttons">'+
        button('go',shown==='start'?say('Bắt đầu','Start'):say('Đánh lại','Fight again'),'primary')+(shown==='start'?'':look)+'</div>'+guide];
    }
    function open() {
      due=null;
      if(staged)return stage.show();
      shown=page(game.siege);pick=game.siege.entries;
      panel('siege');
    }
    function restart() {
      send('siege',{what:'restart',roads:pick});
      const v=view();
      v.effects=[];v.pos.clear();v.follow();
      supplies?.cancel();
      due=null;changed();sync();
    }
    function launch() {
      const {phase}=game.siege;
      // A stage is fought by a chosen hero, so the choice comes first.
      if(phase==='won'||phase==='lost'||staged&&!hero.kit)open();
      else if(phase!=='ready')toast(say('Dẹp hết đợt này đã','Clear this wave first'));
      else{send('siege',{what:'launch'});sync()}
    }
    function act(what) {
      const {hall}=game.siege;
      if(what.startsWith('roads-')){pick=Number(what.slice(6));panel('siege');return}
      if(what.startsWith('bd.')){builder?.act(what.slice(3));return}
      if(what.startsWith('st.')){stage?.act(what.slice(3));return}
      if(what.startsWith('sp.')){supplies?.act(what.slice(3));return}
      switch(what) {
        case 'build':builder?.open();break;
        case 'supply':supplies?.open();break;
        case 'open':open();break;
        case 'close':close();break;
        case 'launch':launch();break;
        case 'base':close();view().look(hall.x,hall.y);break;
        case 'go':
          close();
          // Nothing has happened yet, so the same roads need no new battle.
          if(shown!=='start'||pick!==game.siege.entries)restart();
          break;
      }
    }

    function sync() {
      const s=game.siege,{hall}=s;
      fallen.hidden=!down();
      if(down()) {
        set(fallen.firstChild,say('Bạn đã gục ngã','You have fallen'));
        set(fallen.lastChild,say('Đứng dậy sau ','Rising in ')+Math.ceil(hero.down)+say(' giây',' s'));
      }
      if(lone)fillBuild(lone.firstChild);
      for(const el of frame.querySelectorAll('.sg-supply'))fillSupply(el);
      stage?.sync();
      if(!bar)return;
      if(builder)fillBuild(bar.querySelector('.sg-build'));
      set(bar.querySelector('strong'),say('Đợt ','Wave ')+s.wave+'/'+s.waves);
      set(bar.querySelector('.sg-line>span'),t(waveStatus(s)));
      const go=bar.querySelector('.sg-line button'),over=s.phase==='won'||s.phase==='lost';
      set(go.firstChild,over?say('Đánh lại','Fight again'):staged&&!hero.kit?say('Chọn nhân vật','Choose hero'):
        // The countdown beside it says which wave is meant, and a phone has no room for both.
        countdown(s)?say('Nghênh chiến','Call wave'):s.phase==='ready'?say('Nghênh chiến đợt ','Call wave ')+Math.min(s.waves,s.wave+1):say('Đang giao chiến','Under attack'));
      go.disabled=!over&&s.phase!=='ready';
      go.className=go.disabled?'':'ready';
      const share=Math.max(0,hall.hp/hall.max),box=bar.querySelector('.sg-hall');
      box.firstChild.style.width=share*100+'%';
      box.className='sg-hall'+(share<=.25?' dire':share<=.5?' hurt':'');
      set(box.lastChild,t(HALL)+'  '+(hall.endless?'∞':Math.ceil(hall.hp)+' / '+hall.max));
      fillRoads(bar);
    }
    function relabel() {
      if(bar)bar.setAttribute('aria-label',say('Tình hình trận đánh','State of the battle'));
      const stop=bar?.querySelector('.sg-pause');
      if(stop){stop.title=say('Tạm dừng (P)','Pause (P)');stop.setAttribute('aria-label',stop.title)}
      if(strip) {
        const base=strip.firstElementChild;
        base.title=say('Xem Đại Đường','Look at the Clan Hall');
        base.setAttribute('aria-label',base.title);
        set(base.lastChild,t(HALL));
        radar.title=say('Chạm hoặc kéo để xem chiến trường','Click or drag to look around');
      }
      sync();
    }
    function layoutHallHud() {
      if(!bar)return;
      const bottom=bar.offsetTop+bar.offsetHeight;
      frame.style.setProperty('--battle',bottom+'px');
      const field=view();
      if(!field||place.id!=='gates')return;
      field.hallHudBottom=bottom;
      for(const el of frame.querySelectorAll('#hero, #commands')) {
        // On phones the commands are below the play area.
        if(el.offsetTop<field.h*.25)
          field.hallHudBottom=Math.max(field.hallHudBottom,el.offsetTop+el.offsetHeight);
      }
    }
    // One canvas dot per dot of the page, or thin marks would vanish on a small strip.
    function resize() {
      layoutHallHud();
      if(!radar)return;
      const {clientWidth:w,clientHeight:h}=radar;
      if(w&&h&&(radar.width!==w||radar.height!==h)){radar.width=w;radar.height=h}
    }
    // After a mouse or finger, Enter and the space bar belong to the battle again.
    frame.addEventListener('click',e=>{if(e.detail>0&&!screen())e.target.closest('button')?.blur()});
    relabel();resize();

    return {
      open,act,relabel,resize,content,
      // The battle hero's skills panel; `deed` tells what a skill does at a rank.
      arts:stage?deed=>stage.arts(deed):null,
      build:()=>builder.content(),
      // The supply row, and the supply in hand: a tap on the ground, and putting it away.
      supply:()=>supplies.content(),
      aimed:(at,shift)=>!!supplies?.aimed(at,shift),
      unaim:()=>!!supplies?.cancel(),
      // A press on the ground: true when it is, or may become, a look around.
      press(e) {
        byRight=e.button===2;
        if(byRight)world.setPointerCapture(e.pointerId);
        return hands.down(e);
      },
      // A key on the field, asked before the game's own.
      key(e,k) {
        const on=e.target.closest?.('button,a');
        if((k===' '||k==='enter')&&on) {
          if(on.closest('#battle,#strip')) {
            // The browser presses it; a held key must not press it again and again.
            if(e.repeat)e.preventDefault();
            return true;
          }
          if(k==='enter'||on.closest('#training'))return false;
        }
        if((FOLLOW.has(k)||k==='c'&&hero.kit)&&!e.repeat)view().follow();
        if(k==='p'&&staged) {
          e.preventDefault();
          if(!e.repeat)open();
          return true;
        }
        if(k==='v'&&builder) {
          e.preventDefault();
          if(!e.repeat)builder.open();
          return true;
        }
        if(supplies?.key(e,k))return true;
        if(k!=='enter'||!battle)return false;
        e.preventDefault();
        if(!e.repeat)launch();
        return true;
      },
      // Enter in the start panel begins; the wave waits for the next press.
      panelKey(e,k) {
        if(screen()==='build') {
          // A held key must not buy again and again.
          if((k==='enter'||k===' ')&&e.repeat)e.preventDefault();
          if(k!=='v')return false;
          if(!e.repeat)close();
          return true;
        }
        if(screen()==='supply') {
          if((k==='enter'||k===' ')&&e.repeat)e.preventDefault();
          if(k!=='x')return false;
          if(!e.repeat)close();
          return true;
        }
        if(screen()==='siege'&&staged)return stage.key(e,k);
        if(screen()!=='siege'||k!=='enter'||e.target.closest?.('button'))return false;
        e.preventDefault();
        if(!e.repeat&&shown==='start')act('go');
        return true;
      },
      // A button of the HUD. The portrait first brings the camera back.
      pressed(id) {
        if(/^s[0-4]$/.test(id))view().follow();
        if(id!=='hero'||!view().free)return false;
        view().follow();
        return true;
      },
      holds:id=>down()&&HELD.has(id),
      // A supply is in hand: the next click drops it.
      get aiming(){return !!supplies?.aiming},
      // A place chosen on the overview.
      jump(at) {
        if(!wide)return false;
        view().look(at.x,at.y);
        return true;
      },
      overview() {
        const build=builder?button('build',say('Xây thủ','Build')+' · '+Math.floor(game.siege.defense.silver)+say(' Bạc',' silver')+' (V)','primary'):'';
        if(!wide)return build&&'<div class="buttons">'+build+'</div>';
        const {hall}=game.siege,box=document.createElement('div');
        box.innerHTML=roadList();fillRoads(box);
        return box.innerHTML+'<div class="buttons">'+button('base',t(HALL)+' · '+Math.ceil(hall.hp)+' / '+hall.max)+build+'</div>';
      },
      // True for an event that needs none of the game's own messages.
      event(e) {
        if(down()&&SILENT.has(e.type))return true;
        if(stage?.event(e))return true;
        const {defense,roads}=game.siege;
        // A general's events may not name a road; his man does.
        const general=(e.type==='general-down'||e.type==='general-up')&&defense?.allies.find(a=>a.cls==='general'&&a.unit===e.unit);
        if(Object.hasOwn(LOSSES,e.type)) {
          const road=e.road??general?.road;
          const words=lossWords(e,roads[road]?.name??HALL,general?.down);
          // Every loss goes into the journal; only some are called out.
          if(words)note(t(words),losses(game.tick*VK.dt,road,LOSSES[e.type]));
          return true;
        }
        switch(e.type) {
          case 'general-up': {
            const [a,b]=chief(e.unit);
            note(say(a+' đã trở lại',b+' is back'),true);return true;
          }
          case 'wave': {
            const who=waveWords(e.kinds);
            note(say('Đợt ','Wave ')+e.n+'/'+e.total+' • '+(who?t(who):say(e.count+' tên giặc đang tới',e.count+' raiders are coming')),true);
            meet(e.kinds);return true;
          }
          case 'surge': {
            const who=waveWords(e.kinds);
            if(who)note(t(who),true);
            meet(e.kinds);return true;
          }
          case 'cleared':note(say('Đã dẹp xong đợt '+e.n,'Wave '+e.n+' cleared'),true);return true;
          case 'won':note(say('Đại thắng • Đại Đường vẫn đứng vững','Victory • The Clan Hall stands'),true);break;
          case 'lost':
            note(say('Đại Đường thất thủ','The Clan Hall has fallen')+(battle?'':say(' • Bấm Dựng lại trong bảng luyện',' • Press Restore in the training panel')),true);break;
          case 'death':
            if(!e.wait)return false;
            close();sync();
            note(say('Bạn đã gục ngã • Đứng dậy sau '+e.wait+' giây','You have fallen • Rising in '+e.wait+' s'));return true;
          case 'risen':sync();return true;
          case 'hall':return true;
          default:return false;
        }
        // The last blow is seen before the panel stops the game.
        if(battle)due={phase:e.type,at:performance.now()+1300};
        return true;
      },
      frame(time) {
        if(due&&due.phase!==game.siege.phase)due=null;
        if(due&&time>=due.at&&!screen())open();
        supplies?.frame();
        if(time-last<150)return;
        last=time;
        const s=game.siege;
        if(s.phase!=='lost')for(const n of alarms(game.tick*VK.dt,s))
          toast(n.hall?say('Đại Đường chỉ còn '+n.hall+'% độ bền!','The Clan Hall is down to '+n.hall+'%!'):
            t(s.roads[n.road].name)+say(': giặc đã tới Đại Đường!',': raiders are at the Hall!'));
        sync();
      }
    };
  };
})();
