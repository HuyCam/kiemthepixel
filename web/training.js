// The drawer of the training ground. It only reads the catalog and sends dev commands; the
// rules are in offline/src/siege/. The pure helpers on top need no page, so tests can use them.
(() => {
  'use strict';
  const KEY='vankiem.dev.scenes';

  // Values of the address that make no sense are left out, never an error.
  function address(search) {
    const q=new URLSearchParams(search);
    const int=(name,low,high)=>{
      const text=q.get(name),n=Number(text);
      return text!==null&&/^\d+$/.test(text)&&Number.isSafeInteger(n)&&n>=low&&n<=high?n:undefined;
    };
    const scene=q.get('scene'),map=q.get('map'),roads=int('roads',1,3);
    return {map:map==='ferry'||map==='gates'?map:'training',scene:/^[\w-]{1,32}$/.test(scene??'')?scene:undefined,
      school:int('school',0,10),level:int('level',1,120),seed:int('seed',0,Number.MAX_SAFE_INTEGER),
      ...(roads&&{roads})};
  }

  // Damage, casts and kills. All times are seconds of game time, so a pause stops the clock.
  function meter(span=5) {
    let total,hits,rows,recent,head,sum,first,kills,killTime,last;
    const reset=()=>{total=hits=head=sum=kills=killTime=0;rows=new Map();recent=[];first=new Map();last=null};
    const row=(key,name)=>{
      let r=rows.get(key);
      if(!r)rows.set(key,r={key,name,damage:0,hits:0,casts:0});
      return r;
    };
    const trim=now=>{
      while(head<recent.length&&recent[head][0]<=now-span+1e-9)sum-=recent[head++][1];
      if(head>512&&head*2>recent.length){recent.splice(0,head);head=0}
    };
    reset();
    return {
      reset,
      cast(key,name){row(key,name).casts++},
      // `dead`: the foe did not live through the step that dealt this blow.
      hit({t,amount,key,name,foe,dead}) {
        const r=row(key,name);
        r.damage+=amount;r.hits++;total+=amount;hits++;
        recent.push([t,amount]);sum+=amount;trim(t);
        if(foe===undefined)return;
        if(!first.has(foe))first.set(foe,t);
        if(dead&&first.get(foe)!==null){last=t-first.get(foe);killTime+=last;kills++;first.set(foe,null)}
      },
      // Foes taken off the field by hand are not kills.
      forget(){first.clear()},
      report(now) {
        trim(now);
        return {dps:sum/span,total,hits,kills,last,average:kills?killTime/kills:null,
          rows:[...rows.values()].sort((a,b)=>b.damage-a.damage)
            .map(r=>({...r,perCast:r.casts?r.hits/r.casts:null}))};
      }
    };
  }

  // Saved scenes as they lie in storage; anything damaged is left out.
  function scenes(text) {
    try {
      const list=JSON.parse(text);
      return Array.isArray(list)?list.filter(s=>s&&typeof s.name==='string'&&s.data&&typeof s.data==='object'):[];
    }catch{return []}
  }
  // Saving under a name that exists replaces that scene.
  const keep=(list,name,data)=>[...list.filter(s=>s.name!==name),{name,data}];

  const effects={burn:['Thiêu đốt','Burn'],venom:['Độc','Poison'],mark:['Hóa Cốt','Mark'],
    echo:['Hình nhân rơm','Straw effigy'],burst:['Sen nổ','Lotus burst'],
    infantry:['Bộ Binh','Infantry'],archer:['Cung Binh','Archers'],tower:['Tiễn Tháp','Arrow tower'],'trieu-phong':['Triệu Phong','Trieu Phong'],
    shield:['Thuẫn Binh','Shields'],spear:['Thương Binh','Spears'],crossbow:['Nỏ Binh','Crossbows'],cavalry:['Kỵ Binh','Cavalry'],healer:['Y Binh','Healers'],
    'thiet-son':['Thiết Sơn','Thiet Son'],'han-tuyet':['Hàn Tuyết','Han Tuyet'],'xich-viem':['Xích Viêm','Xich Viem'],'than-tien':['Thần Tiễn','Than Tien'],
    'bach-lien':['Bạch Liên','Bach Lien'],'loi-chan':['Lôi Chấn','Loi Chan'],fire:['Lửa','Fire'],mine:['Địa Lôi','Mine'],thunder:['Lôi Phù','Thunder charm']};
  // What the game's own screens say differently here.
  const words={
    place:['Sân Luyện','Training ground'],
    welcome:[['Sân Luyện • Chạm để di chuyển','Training ground • Tap to move'],
      ['Nhấn N để mở bảng luyện. Esc mở cài đặt.','N opens the training panel. Esc opens settings.']],
    death:['Trọng thương • Về chỗ xuất phát','Wounded • Back to the start'],
    potions:['Hết bình • Bấm Hồi đầy trong bảng luyện','No potions • Press Refill in the training panel'],
    school:['Đang dùng. Ở đây đổi môn phái được mọi nơi.','In use. Here you can switch anywhere.'],
    viewing:['Chỉ đang xem. Chọn lại thẻ này để sử dụng.','Viewing only. Pick this tab again to use it.'],
    form:['Chọn một hình thái để dùng.','Choose the form to use.'],
    map:['Chạm để di chuyển.','Tap to travel.'],
    help:['Chạm đất để đi, chạm kẻ địch để đánh. Vòng đỏ báo đòn đánh sắp tới.','Tap to move or attack. Step outside red circles before enemies strike.'],
    store:['Sân Luyện không lưu nhân vật','The training hero is never saved'],
    keys:['N · Bảng luyện　 V · Xây thủ','N · Training panel　 V · Build']
  };
  VK.trainingTools={KEY,address,meter,scenes,keep,words};

  VK.trainingPanel=({game,hero,view,clock,send,say,icon,toast,refresh,address:from={},words:own=words})=>{
    const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    const t=pair=>say(...pair),stats=meter();
    // `battle`: a map with waves. `away`: any map but the training ground, whose scenes stay there.
    const battle=game.siege?.waves>0,away=from.map==='gates';
    const narrow=()=>matchMedia('(max-width:610px)').matches;
    const SHOW={reach:['Tầm chiêu','Skill reach'],bodies:['Thân hình','Bodies'],targets:['Ai nhắm ai','Who targets whom'],numbers:['Máu bằng số','Health numbers']};
    const state={open:false,section:'spawn',tab:VK.catalogTabs[0].id,pick:null,name:'',seed:from.seed??1,
      count:1,shape:'point',behavior:null,tough:1,health:1,tier:1,plus:0};
    let saved=scenes((()=>{try{return localStorage.getItem(KEY)}catch{return null}})());

    // Rule time per step, measured around the rules themselves.
    let cost=0,steps=0;
    const step=game.step;
    game.step=()=>{
      const before=performance.now();step.call(game);
      cost+=(performance.now()-before-cost)/Math.min(++steps,20);
    };

    const root=document.createElement('div');
    root.id='training';
    root.innerHTML='<button class="tp-toggle frame" data-tp="toggle" aria-controls="tp-drawer"></button>'+
      '<div class="tp-placing frame" role="status" hidden><span></span><button data-tp="cancel"></button></div>'+
      '<aside class="tp-drawer frame" id="tp-drawer" hidden><header><strong></strong><button class="tp-close" data-tp="toggle">×</button></header>'+
      '<nav></nav><div class="tp-body"></div></aside>';
    document.querySelector('#game').append(root);
    const $=s=>root.querySelector(s),body=$('.tp-body');

    const entry=id=>VK.catalog.find(e=>e.id===id);
    // Until the tester chooses, a raider that marches by nature marches.
    const behaviorOf=e=>e?.tab==='dummies'||e?.kind==='dummy'?'dummy':
      state.behavior??(game.siege&&VK.monsters[e?.kind]?.behavior==='march'?'march':'fight');
    // Who comes out of an entry: the raider picked in the list, else a bandit.
    const raider=()=>{const e=entry(state.pick);return e?.kind&&e.kind!=='dummy'?e:entry('bandit')};
    const button=(act,arg,label,{on,off,title}={})=>'<button type="button" data-tp="'+act+'"'+(arg===undefined?'':' data-arg="'+escape(arg)+'"')+
      (on?' data-on="'+on+'" aria-pressed="false"':'')+(off?' disabled':'')+(title?' title="'+escape(title)+'"':'')+'>'+label+'</button>';
    const phase=n=>say('giai đoạn ','phase ')+n;
    const later=(label,n)=>button('none',undefined,label+' <small>'+phase(n)+'</small>',{off:true});
    const group=(title,html)=>'<div class="tp-group" role="group" aria-label="'+escape(title)+'"><h4>'+title+'</h4><div>'+html+'</div></div>';
    const choice=(key,values,label)=>values.map(v=>button('opt',key+':'+v,label(v),{on:'opt:'+key+':'+v})).join('');

    function spawnSection() {
      const list=VK.catalog.filter(e=>e.tab===state.tab),items=state.tab==='items';
      // What is built at a post has no shape, side or behavior to choose.
      const built=list.some(e=>e.defense)||['squads','troops','generals','structures'].includes(state.tab);
      // A wave pattern goes out as soon as it is chosen.
      const waves=state.tab==='waves',foes=!items&&!built&&!waves;
      return '<div class="tp-tabs">'+VK.catalogTabs.map(c=>button('tab',c.id,t(c.name),{on:'tab:'+c.id})).join('')+'</div>'+
        '<div class="tp-list">'+list.map(e=>button('pick',e.id,(e.icon?icon(e.icon):'')+'<span>'+escape(t(e.name))+
          (e.ready?e.defense?'<small>'+say('vào chốt gần nhất','to the nearest post')+'</small>':
            e.pattern?'<small>'+say('ra từ các cửa đang mở','through the open entries')+'</small>':'':
            '<small>'+(e.fixed?say('có sẵn trên bản đồ','on the map'):phase(e.phase))+'</small>')+'</span>',e.ready?{on:'pick:'+e.id}:{off:true})).join('')+
        (list.length?'':'<small>'+say('Chưa có gì','Nothing yet')+'</small>')+'</div>'+
        (waves?group(say('Độ trâu','Toughness'),choice('tough',[1,10,50,1000],v=>'×'+v)):group(say('Số lượng','Count'),choice('count',[1,5,10,50,100,500],v=>v)))+
        (waves?'':built?'<small>'+say('Dựng miễn phí ở chốt gần chỗ bấm nhất.','Built for free at the post nearest to your click.')+'</small>':
          group(say('Đội hình','Shape'),choice('shape',['point','line','circle','ranks'],
            v=>t({point:['Một điểm','Point'],line:['Hàng ngang','Line'],circle:['Vòng tròn','Circle'],ranks:['Hàng quân','Ranks']}[v]))))+
        (items?group(say('Bậc đồ','Gear tier'),choice('tier',[1,2,3,4,5],v=>v))+group(say('Cường hóa','Plus'),choice('plus',[0,1,2,3,4,5],v=>'+'+v)):'')+
        (!foes?'':
          // A dummy stays one whatever is asked, so its tab has nothing to choose.
          (state.tab==='dummies'?'':group(say('Hành vi','Behavior'),choice('behavior',['fight','hold','dummy',...(game.siege?['march']:[])],
            v=>t({fight:['Giao chiến','Fight'],hold:['Giữ chỗ','Hold'],dummy:['Đứng yên','Dummy'],march:['Hành quân','March']}[v]))))+
          group(say('Độ trâu','Toughness'),choice('tough',[1,10,50,1000],v=>'×'+v)+later(say('Sức theo ải','Stage strength'),5))+
          group(say('Máu ban đầu','Starting health'),choice('health',[1,.5,.25,.1],v=>Math.round(v*100)+'%')))+
        (battle&&foes&&state.tab!=='dummies'?group(say('Cho ra từ cửa: ','Send from an entry: ')+escape(t(raider().name))+' × '+state.count,
          game.siege.roads.map((r,i)=>button('send',i,escape(t(r.name))+(r.open?'':' <small>'+say('đóng','closed')+'</small>'),{off:!r.open})).join('')):'');
    }
    function number(act,label,value,low,high) {
      return '<form data-form="'+act+'"><label>'+label+' <input type="number" name="n" min="'+low+'" max="'+high+'" step="1" value="'+value+'"></label>'+
        '<button>'+say('Đặt','Set')+'</button></form>';
    }
    const nextWave=()=>Math.min(game.siege.waves,game.siege.wave+1);
    function controlSection() {
      return group(say('Thời gian','Time'),button('pause',undefined,say('Tạm dừng','Pause'),{on:'pause'})+button('step',undefined,say('Một bước','One step'))+
          [.25,.5,1,2,4].map(v=>button('speed',v,'×'+v,{on:'speed:'+v})).join(''))+
        group(say('Nhân vật','Hero'),button('dev','immortal',say('Bất tử','Immortal'),{on:'immortal'})+
          button('dev','endless',say('Nội lực vô hạn','Endless mana'),{on:'endless'})+
          button('dev','eager',say('Không hồi chiêu','No cooldowns'),{on:'eager'})+
          button('dev','master',say('Học hết võ công','Learn everything'))+button('dev','refill',say('Hồi đầy','Refill'))+
          button('dev','return',say('Về chỗ xuất phát','Return to start')))+
        number('setlevel',say('Cấp','Level'),hero.level,1,120)+number('setpoints',say('Điểm','Points'),hero.points,0,9999)+
        group(say('Môn phái','Discipline'),VK.schools.map((s,i)=>button('school',i,escape(t(s.name)),{on:'school:'+i})).join(''))+
        group(say('Chiến trường','Field'),button('dev','freeze',say('Đóng băng địch','Freeze enemies'),{on:'freeze'})+
          button('dev','kill',say('Hạ tất cả','Kill all'))+button('dev','clear',say('Xóa tất cả','Remove all'))+
          button('dev','restart',say('Làm lại sân','Reset area')))+
        (game.siege?.defense?group(say('Phòng thủ','Defenses'),button('silver',1000,say('+1000 Bạc','+1000 silver'))+
          button('dev','rebuild',say('Phục hồi cổng, tháp','Restore gates and towers'))):'')+
        (game.siege?group(say('Đại Đường','Clan Hall'),button('dev','mend',say('Dựng lại','Restore'))+
          button('dev','stout',say('Không thể phá','Unbreakable'),{on:'stout'}))+
          (battle?number('wave',say('Đợt kế tiếp','Next wave'),nextWave(),1,game.siege.waves):''):'')+
        group(say('Hiển thị','Show'),Object.entries(SHOW).map(([k,name])=>button('show',k,t(name),{on:'show:'+k})).join(''));
    }
    function sceneSection() {
      return '<form data-form="seed"><label>'+say('Hạt giống','Seed')+' <input type="number" name="seed" min="0" step="1" value="'+state.seed+'"></label></form>'+
        group(say('Cảnh có sẵn','Ready scenes'),VK.training.scenes.map(s=>button('scene',s.id,escape(t(s.name))+(s.ready?'':' <small>'+phase(s.phase)+'</small>'),{off:!s.ready||away})).join('')+
          (away?'<small>'+say('Chỉ mở được ở Sân Luyện','Only on the training ground')+'</small>':''))+
        '<form data-form="save"><label>'+say('Tên cảnh','Scene name')+' <input type="text" name="name" maxlength="40" autocomplete="off" value="'+escape(state.name)+'"></label>'+
          '<button>'+say('Lưu','Save')+'</button></form>'+
        '<ul>'+saved.map((s,i)=>'<li><span>'+escape(s.name)+'</span>'+button('load',i,say('Mở','Load'))+
          button('drop',i,say('Xóa','Delete'))+'</li>').join('')+'</ul>'+
        '<p class="tp-links"><a href="?map=ferry">'+say('Sang Bến Hoa Đăng','To Lantern Ferry')+'</a>'+
          '<a href="?">'+(away?say('Sang Sân Luyện','To the training ground'):say('Vào lại Sân Luyện','Reload training ground'))+'</a>'+
          '<a href="?map=gates">'+(away?say('Vào lại Ba Cửa','Reload Three Roads'):say('Sang Ba Cửa','To Three Roads'))+'</a></p>';
    }
    function measureSection() {
      const line=(key,label)=>'<dt>'+label+'</dt><dd data-v="'+key+'"></dd>';
      return '<dl>'+line('dps',say('Sát thương/giây (5 giây)','Damage per second (5 s)'))+line('total',say('Tổng sát thương','Total damage'))+
        line('hits',say('Số đòn trúng','Hits'))+line('ttk',say('Thời gian hạ (gần nhất · trung bình)','Time to kill (last · average)'))+
        line('fps',say('Hình mỗi giây','Pictures per second'))+line('cost',say('Luật mỗi bước','Rule time per step'))+
        line('foes',say('Kẻ địch (sống / tất cả)','Enemies (alive / all)'))+line('loot',say('Đồ trên đất','Loot on the ground'))+'</dl>'+
        '<table><thead><tr><th>'+say('Chiêu','Skill')+'</th><th>'+say('Sát thương','Damage')+'</th><th>'+say('Trúng','Hits')+'</th><th>'+
        say('Trúng/lần','Per cast')+'</th></tr></thead><tbody></tbody></table>'+button('remeasure',undefined,say('Đo lại','Reset measures'));
    }
    const sections={spawn:[['Tạo','Spawn'],spawnSection],control:[['Điều khiển','Controls'],controlSection],
      scene:[['Cảnh','Scenes'],sceneSection],measure:[['Đo','Measure'],measureSection]};

    // Built again only after a choice of the tester, never by the clock: live text is updated in place.
    function render() {
      const toggle=$('.tp-toggle'),name=t(own.place);
      toggle.innerHTML=say('Luyện','Train')+' <kbd>N</kbd>';
      toggle.setAttribute('aria-label',say('Bảng luyện (N)','Training panel (N)'));
      toggle.setAttribute('aria-expanded',state.open);
      root.classList.toggle('open',state.open);
      $('.tp-drawer').hidden=!state.open;
      $('.tp-drawer').setAttribute('aria-label',name);
      $('header strong').textContent=name;
      $('.tp-close').setAttribute('aria-label',say('Thu gọn','Collapse'));
      $('nav').innerHTML=Object.entries(sections).map(([id,[title]])=>button('section',id,t(title),{on:'section:'+id})).join('');
      const picked=entry(state.pick);
      $('.tp-placing').hidden=!picked;
      if(picked) {
        $('.tp-placing span').textContent=say('Đang đặt: ','Placing: ')+t(picked.name)+' × '+state.count+
          (picked.defense?say(' • bấm xuống đất để dựng ở chốt gần nhất',' • click to build at the nearest post'):
            say(' • bấm xuống đất, giữ Shift để đặt tiếp',' • click the ground, hold Shift to place more'));
        $('.tp-placing button').textContent=say('Hủy (Esc)','Cancel (Esc)');
      }
      const scroll=body.scrollTop;
      body.innerHTML=state.open?sections[state.section][1]():'';
      body.scrollTop=scroll;
      sync();
    }
    function pressed(on) {
      const [kind,a,b]=on.split(':');
      switch(kind) {
        case 'always':return true;
        case 'section':return state.section===a;
        case 'tab':return state.tab===a;
        case 'pick':return state.pick===a;
        case 'opt':return String(a==='behavior'?behaviorOf(entry(state.pick)??{tab:state.tab}):state[a])===b;
        case 'pause':return clock.paused;
        case 'speed':return clock.speed===Number(a);
        case 'school':return hero.school===Number(a);
        case 'freeze':return !!game.frozen;
        case 'stout':return !!game.siege?.hall.endless;
        case 'show':return !!view.debug[a];
        default:return !!hero[kind];
      }
    }
    let fps=0,frames=0,since=0,lastSync=0;
    const amount=n=>Math.round(n).toLocaleString('en-US');
    const seconds=n=>n===null?'–':n.toFixed(2)+' s';
    function sync() {
      for(const el of root.querySelectorAll('[data-on]'))el.setAttribute('aria-pressed',pressed(el.dataset.on));
      if(!state.open)return;
      if(state.section==='control')for(const [form,value] of [['setlevel',hero.level],['setpoints',hero.points],...(battle?[['wave',nextWave()]]:[])]) {
        const input=body.querySelector('[data-form='+form+'] input');
        if(input&&input!==document.activeElement&&!input.dataset.typed&&input.value!==String(value))input.value=value;
      }
      if(state.section!=='measure')return;
      const r=stats.report(game.tick*VK.dt);
      const values={dps:amount(r.dps),total:amount(r.total),hits:amount(r.hits),ttk:seconds(r.last)+' · '+seconds(r.average),
        fps:Math.round(fps),cost:cost.toFixed(2)+' ms',foes:game.enemies.filter(m=>m.hp>0).length+' / '+game.enemies.length,loot:game.loot.length};
      for(const [key,value] of Object.entries(values))body.querySelector('[data-v='+key+']').textContent=value;
      body.querySelector('tbody').innerHTML=r.rows.map(row=>'<tr><td>'+escape(t(row.name))+'</td><td>'+amount(row.damage)+'</td><td>'+
        row.hits+'</td><td>'+(row.perCast===null?'–':row.perCast.toFixed(1))+'</td></tr>').join('');
    }

    // A skill is told apart by its discipline too: the first four ids are shared.
    function skill(i) {
      if(typeof i!=='number')return [String(i),effects[i]??[String(i),String(i)]];
      const sk=i?VK.skillOf(hero,i):null;
      return [hero.school+':'+i,sk?sk.name:VK.schools[hero.school].attack];
    }
    function event(e) {
      if(e.type==='cast'&&e.id===hero.id) {
        const [key,name]=skill(e.i);stats.cast(key,name);
      } else if(e.type==='damage'&&!e.player&&e.foe!==undefined) {
        const [key,name]=skill(e.via),m=game.foe(e.foe);
        stats.hit({t:game.tick*VK.dt,amount:e.amount,key,name,foe:e.foe,dead:!m||m.hp<=0});
      }
    }

    const dev=(what,info={})=>send('dev',{what,...info});
    // A new field starts its measures and pictures afresh.
    function fresh() {stats.reset();view.effects=[];view.pos.clear();cost=steps=0}
    function store(list) {
      try{localStorage.setItem(KEY,JSON.stringify(list));saved=list;return true}
      catch{toast(say('Không lưu được cảnh','Cannot save the scene'));return false}
    }
    function act(id,arg) {
      switch(id) {
        case 'toggle':state.open=!state.open;render();return;
        case 'cancel':cancel();return;
        case 'section':state.section=arg;body.scrollTop=0;render();return;
        case 'tab':state.tab=arg;render();return;
        case 'pick':
          if(entry(arg)?.pattern){dev('spawn',{entry:arg,x:0,y:0,tough:state.tough});return}
          state.pick=state.pick===arg?null:arg;
          // On a phone the sheet would cover the ground to be tapped.
          if(state.pick&&narrow())state.open=false;
          render();return;
        case 'opt': {
          const [key,value]=arg.split(':');
          state[key]=key==='shape'||key==='behavior'?value:Number(value);
          render();return;
        }
        case 'pause':clock.paused=!clock.paused;clock.steps=0;break;
        case 'step':clock.paused=true;clock.steps++;break;
        case 'speed':clock.speed=Number(arg);break;
        case 'school':dev('school',{i:Number(arg)});break;
        case 'show':view.debug[arg]=!view.debug[arg];break;
        case 'dev':
          dev(arg);
          if(arg==='restart')fresh();
          if(arg==='clear'){stats.forget();view.effects=[]}
          if(arg==='kill')stats.forget();
          break;
        case 'silver':dev('silver',{n:Number(arg)});break;
        case 'send':dev('send',{entry:raider().id,road:Number(arg),count:state.count,tough:state.tough});break;
        case 'scene':dev('scene',{id:arg,seed:state.seed});fresh();break;
        case 'load':if(saved[arg]){dev('restore',{data:saved[arg].data});fresh()}break;
        case 'drop':if(saved[arg]&&store(saved.filter((_,i)=>i!==Number(arg))))render();return;
        case 'remeasure':stats.reset();cost=steps=0;break;
      }
      refresh();sync();
    }
    function submit(form) {
      const kind=form.dataset.form,input=form.querySelector('input');
      if(kind==='save') {
        const name=input.value.trim().slice(0,40);
        if(!name)return toast(say('Hãy đặt tên cho cảnh','Give the scene a name'));
        if(store(keep(saved,name,VK.training.snapshot(game)))){state.name='';render();toast(say('Đã lưu cảnh','Scene saved'))}
      } else if(kind==='setlevel'||kind==='setpoints'||kind==='wave') {
        const n=Number(input.value);
        if(input.value!==''&&Number.isInteger(n)&&n>=Number(input.min)&&n<=Number(input.max))dev(kind,{n});
        delete input.dataset.typed;input.blur();refresh();sync();
      }
    }
    // Nothing done in the drawer reaches the game's own handlers on the page.
    root.addEventListener('click',e=>{
      e.stopPropagation();
      const b=e.target.closest('button[data-tp]');
      if(!b)return;
      act(b.dataset.tp,b.dataset.arg);
      // After a mouse or finger, the space bar should strike again instead of repeating the button.
      if(e.detail>0)b.blur();
    });
    root.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();submit(e.target)});
    root.addEventListener('input',e=>{
      const {name,value}=e.target;
      if(name==='name')state.name=value;
      else if(name==='seed'){const n=Number(value);if(value!==''&&Number.isSafeInteger(n)&&n>=0)state.seed=n}
      else e.target.dataset.typed='1';
    });

    function cancel() {
      if(!state.pick)return false;
      state.pick=null;render();return true;
    }
    render();
    return {
      key(e,k) {
        if(k!=='n')return false;
        if(!e.repeat)act('toggle');
        return true;
      },
      click(at,shift=false) {
        if(!state.pick)return false;
        const e=entry(state.pick);
        dev('spawn',{entry:e.id,x:at.x,y:at.y,count:state.count,shape:state.shape,behavior:behaviorOf(e),
          tough:state.tough,health:state.health,tier:state.tier,plus:state.plus});
        if(!shift){state.pick=null;render()}
        return true;
      },
      cancel,event,
      get placing(){return !!state.pick},
      frame(time) {
        frames++;
        if(time-since>=1000){fps=since?frames*1000/(time-since):0;frames=0;since=time}
        if(time-lastSync>=200){lastSync=time;sync()}
      },
      relabel:render
    };
  };
})();
