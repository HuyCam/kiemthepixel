// The screens of a stage, dev only: choosing the hero, pause, victory and defeat, the battle hero's
// skills, the boss bar and the announcements. It only reads the field and sends commands; the rules
// are in offline/src/siege/. The pure helpers on top need no page, so tests can use them.
(() => {
  'use strict';
  // Results have their own place in the browser, far from the adventure's save.
  const KEY='vankiem.siege.v1',STAGE=1;
  const TITLE=['Màn 1 · Sơn Trại','Stage 1 · Mountain Stronghold'];
  const LINES={
    1:['Cận chiến: đứng giữa vòng vây, quét thương quanh mình.','Melee: stands among the raiders and strikes all around.'],
    3:['Cận chiến: thiêu đốt cả bầy và hút sinh lực của giặc.','Melee: burns whole groups and drains life from them.'],
    5:['Đánh xa: giữ khoảng cách, gọi kiếm trút xuống cả bầy.','Ranged: keeps away and drops swords on whole groups.']
  };
  // What the game's own panel has no words for.
  const WORDS={39:['Dồn tám đạo kiếm khí rồi một kiếm kết liễu vào một kẻ địch. Dành cho đầu lĩnh.',
    'Eight streaks of sword energy and a finishing blow on a single foe. Made for leaders.']};
  // The five skills the player casts, in the order of their keys, and the five places that take points.
  const KEYS=['Q','W','E','R','C'],SLOTS=['main1','main2','main3','main4','extra'];
  const PLACES=['main1','main2','inner','main3','main4'];
  // The bosses that change or have moves of their own: name, what to watch for when one comes, and
  // what is called out as a phase `n` begins.
  const BOSSES={
    patriarch:{name:['Huyết Ma Lão Tổ','Blood Patriarch'],
      tip:['Hút máu lính ta, hóa Huyết Ma khi còn 30%','Drains our soldiers, transforms at 30%'],
      phases:{2:['hóa thân Huyết Ma!','turns into a blood demon!']}},
    'sword-demon':{name:['Độc Cô Kiếm Ma','Sword Demon'],
      tip:['Né các vòng kiếm rơi, cổng chặn được hắn','Leave the marked rings; a gate stops him']},
    'nine-tails':{name:['Cửu Vĩ Yêu Hồ','Nine-Tailed Fox'],
      tip:['Mê hoặc lính ta, phân thân sang đường khác','Charms soldiers, sends doubles elsewhere']},
    'black-dragon':{name:['Hắc Long Vương','Black Dragon King'],
      tip:['Phun lửa đốt đường, bay vượt qua cổng','Burns the road and flies over gates'],
      phases:{2:['cất mình bay qua thành!','takes to the air!'],3:['lại cất mình bay lên!','takes to the air again!']}},
    'demon-emperor':{name:['Vô Thiên Ma Đế','Demon Emperor'],
      tip:['Dưới 30% máu: phải phá chiêu cuối của hắn!','Below 30%: break his final cast!'],
      phases:{2:['hiện sáu tay ma thần!','unfolds six demon arms!'],3:['nhập ma cảnh tối thượng!','takes his final demon form!']}},
    'puppet-master':{name:['Thiên Cơ Khôi Lỗi Sư','Puppet Master'],
      tip:['Hạ khôi lỗi trước, kẻo chúng chết thay hắn','Clear the puppets; they die in his place']},
    'bell-tyrant':{name:['Kim Chung Cuồng Tăng','Bell Tyrant'],
      tip:['Khi chuông vàng hiện, áp sát mà đánh','Golden bell up: strike from close by']},
    'frost-weaver':{name:['Hàn Băng Tiên Tử','Frost Weaver'],
      tip:['Bị nhốt trong băng thì ra đòn để thoát','Trapped in ice? Strike to break out']},
    'scorpion-queen':{name:['Độc Hạt Nữ Vương','Scorpion Queen'],
      tip:['Độc cộng dồn, kết liễu lính yếu máu','Poison stacks; she executes weak soldiers']},
    'moon-archer':{name:['Xạ Nhật Thần Quân','Moon Archer'],
      tip:['Bị khóa mục tiêu thì núp sau cổng, tháp','Locked on? Hide behind a gate or tower']},
    'ash-phoenix':{name:['Bất Tử Hỏa Phượng','Ash Phoenix'],
      tip:['Hóa trứng khi ngã: đập vỡ trong 15 giây!','Her fall leaves an egg: break it in 15 s!'],
      phases:{2:['tái sinh từ trứng lửa!','rises again from her egg!']}}
  };

  const whole=(n,low,high)=>Number.isInteger(n)&&n>=low&&n<=high;
  // What the browser holds, with anything damaged left out.
  function read(text) {
    const clean={v:1,stages:{}};
    try {
      const data=JSON.parse(text),kept=data?.v===1&&data.stages?.[STAGE];
      if(!kept||typeof kept!=='object')return clean;
      const entry={won:kept.won===true},{best,last}=kept;
      if(best&&whole(best.wave,0,999)&&Number.isFinite(best.time)&&best.time>=0&&Number.isFinite(best.hall)&&best.hall>=0&&best.hall<=1)
        entry.best={wave:best.wave,time:best.time,hall:best.hall};
      if(last&&whole(last.school,0,99)&&typeof last.set==='string'&&whole(last.roads,1,3))
        entry.last={school:last.school,set:last.set,roads:last.roads};
      clean.stages[STAGE]=entry;
    }catch{}
    return clean;
  }
  // A further wave is better, then a Hall still standing, then more of it left, then the quicker win.
  // Of two defeats the longer stand counts.
  function better(a,b) {
    if(!b)return true;
    if(a.wave!==b.wave)return a.wave>b.wave;
    if(a.hall!==b.hall)return a.hall>b.hall;
    return a.hall>0?a.time<b.time:a.time>b.time;
  }
  // The stored data with the choice made (`last`) or a battle's end (`result`) written into it.
  function record(data,{last,result}) {
    const entry={won:false,...data.stages[STAGE]};
    let fresh=false;
    if(last)entry.last=last;
    if(result) {
      if(result.won)entry.won=true;
      const now={wave:result.wave,time:Math.round(result.time),hall:result.hall};
      if(better(now,entry.best)){entry.best=now;fresh=true}
    }
    return {data:{v:1,stages:{...data.stages,[STAGE]:entry}},fresh};
  }
  // The choice to show: the last one while it still exists, else the first discipline on one road.
  function choice(kits,last) {
    const school=kits[last?.school]?last.school:Number(Object.keys(kits)[0]);
    const set=(kits[school].find(k=>k.id===last?.set)??kits[school][0]).id;
    return {school,set,roads:whole(last?.roads,1,3)?last.roads:1};
  }
  const span=seconds=>{
    const n=Math.max(0,Math.floor(seconds));
    return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  };
  const percent=share=>share>0?Math.max(1,Math.floor(share*100)):0;
  VK.stageTools={KEY,read,better,record,choice,span,BOSSES};

  // `add` puts an element on the page and `bar` is the battle bar, both left out where there is none.
  VK.stageScreen=({game,hero,view,screen,send,say,icon,note,panel,close,changed,add,bar})=>{
    const battle=VK.battle,t=pair=>say(...pair);
    const button=(act,label,cls='',more='')=>'<button data-do="siege:st.'+act+'" class="'+cls+'"'+more+'>'+label+'</button>';
    const stored=()=>{try{return read(localStorage.getItem(KEY))}catch{return read(null)}};
    function save(what) {
      const {data,fresh}=record(stored(),what);
      try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}
      return fresh;
    }
    let shown='start',pick=choice(battle.kits,stored().stages[STAGE]?.last),recorded=null,newBest=false,cried=0;
    const over=()=>game.siege.phase==='won'||game.siege.phase==='lost';
    const skill=(school,id)=>VK.arcane?.[id]??VK.skillOf({school,form:0},id);
    const picture=(school,id)=>icon(VK.skillIcon({school,form:0},id));
    const kind=id=>VK.monsters[id]?.name??BOSSES[id]?.name??['Đầu lĩnh','The leader'];
    const top=()=>{const body=globalThis.document?.querySelector('#body');if(body)body.scrollTop=0};

    function show(which) {
      shown=which??(!hero.kit?'start':over()?game.siege.phase:'pause');
      if(shown==='start')pick=choice(battle.kits,hero.kit?{school:hero.kit.school,set:hero.kit.set,roads:game.siege.entries}:stored().stages[STAGE]?.last);
      top();panel('siege');
    }
    // The choice changed: the panel is built anew and the keyboard stays where it was.
    function redraw(act) {
      panel('siege');
      globalThis.document?.querySelector('#body [data-do="siege:st.'+act+'"]')?.focus({preventScroll:true});
    }

    function start() {
      const {school,set,roads}=pick,kits=battle.kits,kit=kits[school].find(k=>k.id===set);
      const chosen=on=>' aria-pressed="'+on+'"';
      const schools='<div class="st-schools">'+Object.keys(kits).map(Number).map(s=>
        button('school.'+s,icon('portrait'+s)+'<span><b>'+t(VK.schools[s].name)+'</b><small>'+t(kits[s][0].line??LINES[s]??VK.schools[s].description)+'</small></span>','',chosen(s===school))).join('')+'</div>';
      const sets=kits[school].length<2?'':'<div class="sg-pick st-sets">'+kits[school].map(k=>
        button('set.'+k.id,'<b>'+t(k.name)+'</b><small>R · '+t(skill(school,k.main[3])?.name??['?','?'])+'</small>','',chosen(k.id===set))).join('')+'</div>';
      const cast='<ol class="st-skills">'+[...kit.main,kit.extra].map((id,i)=>'<li'+(i===3?' class="st-ult"':'')+'><span>'+picture(school,id)+'<kbd>'+KEYS[i]+'</kbd></span>'+
        '<b>'+t(skill(school,id)?.name??['?','?'])+'</b><small>'+say('Cấp ','Lv. ')+battle.opens[SLOTS[i]]+'</small></li>').join('')+'</ol>';
      const rest='<small>'+say('Đánh thường tự ra đòn: ','The basic attack goes by itself: ')+t(VK.schools[school].attack)+
        '. '+say('Tâm pháp (cấp ','Inner art (Lv. ')+battle.opens.inner+'): '+kit.inner.map(id=>t(skill(school,id)?.name??['?','?'])).join(', ')+'.</small>';
      const names=[['Đường giữa','Middle'],['Trên và dưới','Upper and lower'],['Cả ba đường','All three']];
      const ways='<h3>'+say('Giặc đến từ mấy đường?','How many roads do raiders take?')+'</h3><div class="sg-pick">'+names.map((name,i)=>
        button('roads.'+(i+1),'<b>'+(i+1)+'</b><small>'+t(name)+'</small>','',chosen(roads===i+1))).join('')+'</div>';
      const {best,won}=stored().stages[STAGE]??{};
      const past='<p class="st-best">'+say('Kỷ lục: ','Best: ')+(best?(won?say('đã thắng · ','won · '):'')+say('đợt ','wave ')+best.wave+
        ' · '+span(best.time)+' · '+say('Đại Đường còn ','Clan Hall ')+percent(best.hall)+'%':say('chưa có','none yet'))+'</p>';
      const back=hero.kit&&!over()?button('resume',say('Tiếp tục trận này','Back to the battle')):'';
      return [t(TITLE),'<div class="st-start">'+schools+sets+cast+rest+ways+past+
        '<div class="buttons st-go">'+button('go',say('Bắt đầu','Start'),'primary')+back+'</div></div>',true];
    }
    function pause() {
      const s=game.siege;
      return [say('Tạm dừng','Paused'),'<p>'+t(TITLE)+'<br>'+say('Đợt ','Wave ')+s.wave+'/'+s.waves+' · '+
        say('Đại Đường còn ','Clan Hall ')+percent(s.hall.hp/s.hall.max)+'%</p><div class="st-menu">'+
        button('resume',say('Tiếp tục','Continue'),'primary')+button('again',say('Đánh lại từ đầu','Restart'))+
        button('choose',say('Chọn nhân vật','Choose hero'))+'</div><p></p><small>'+
        say('P hoặc Esc để tiếp tục. Đánh lại hay chọn nhân vật khác sẽ bỏ trận này.','P or Esc continues. Restarting or choosing another hero gives this battle up.')+'</small>'];
    }
    // What the rules tell about the end, or what the field itself shows.
    function outcome() {
      const s=game.siege;
      return s.result??{won:s.phase==='won',wave:s.wave,waves:s.waves,hall:s.hall.hp/s.hall.max};
    }
    function result() {
      const r=outcome(),line=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>';
      return [r.won?say('Đại thắng!','Victory!'):say('Đại Đường thất thủ','The Clan Hall has fallen'),
        '<p>'+t(TITLE)+'</p><dl class="st-result">'+
        line(say('Đợt đã tới','Wave reached'),r.wave+'/'+r.waves)+line(say('Thời gian','Time'),r.time===undefined?'–':span(r.time))+
        line(say('Giặc đã hạ','Raiders felled'),r.kills??'–')+line(say('Đại Đường còn','Clan Hall left'),percent(r.hall)+'%')+'</dl>'+
        (newBest?'<p class="st-new">'+say('Kỷ lục mới!','A new best!')+'</p>':'')+
        '<div class="buttons">'+button('again',say('Đánh lại','Fight again'),'primary')+button('choose',say('Chọn nhân vật','Choose hero'))+
        button('resume',say('Xem chiến trường','Look at the field'))+'</div>'];
    }

    function begin(what) {
      pick={...what};
      // The field answers `begun`, or says why not and the screen stays.
      send('siege',{what:'begin',...what});
    }
    function act(what) {
      const [verb,arg]=what.split('.'),{kit}=hero;
      switch(verb) {
        case 'school':pick=choice(battle.kits,{school:Number(arg),roads:pick.roads});redraw(what);break;
        case 'set':pick.set=arg;redraw(what);break;
        case 'roads':pick.roads=Number(arg);redraw(what);break;
        case 'go':begin(pick);break;
        case 'again':begin(kit?{school:kit.school,set:kit.set,roads:game.siege.entries}:pick);break;
        case 'choose':show('start');break;
        case 'resume':close();break;
        case 'pause':show();break;
        case 'rank':send('siege',{what:'rank',place:arg});panel('skills');break;
        case 'auto':send('siege',{what:'autorank',on:!kit?.auto});panel('skills');break;
      }
    }

    // The battle hero's skills. `deed(id,rank)` tells what a skill does at a rank of the adventure.
    function arts(deed) {
      const {kit,level}=hero,{school}=kit,set=battle.kits[school].find(k=>k.id===kit.set);
      const real=(sk,rank)=>battle.steps[sk?.max]?.[Math.max(1,rank)-1]??Math.max(1,rank);
      const tells=(id,rank)=>WORDS[id]?t(WORDS[id]):skill(school,id)?.words?t(skill(school,id).words(real(skill(school,id),rank))):deed(id,real(skill(school,id),rank))??'';
      const name=id=>id===0?t(VK.schools[school].attack):t(skill(school,id)?.name??['?','?']);
      const cost=sk=>sk?.cd?'CD '+sk.cd+'s · '+sk.mp+' '+say('nội lực','MP'):'';
      const card=(id,tag,title,text,meta,side,shut)=>'<div class="tech'+(shut?' shut':'')+'">'+picture(school,id)+
        '<span><small class="tag">'+tag+'</small><b>'+title+'</b>'+text+(meta?'<small class="meta">'+meta+'</small>':'')+'</span>'+side+'</div>';
      const opens=n=>say('mở ở cấp ','opens at Lv. ')+n;
      const spent=PLACES.map(place=>{
        const inner=place==='inner',ids=inner?set.inner:[set.main[Number(place.slice(4))-1]];
        const rank=kit.ranks[place]||0,from=battle.opens[place],open=level>=from,full=rank>=battle.RANKS;
        const key=inner?say('Luôn tác dụng','Always works'):say('Phím ','Key ')+KEYS[SLOTS.indexOf(place)];
        const text=ids.map(id=>'<small>'+(inner?'<i>'+name(id)+':</i> ':'')+tells(id,rank)+'</small>').join('');
        const plus=button('rank.'+place,!open?say('Cấp ','Lv. ')+from:full?say('Tối đa','Full'):'+1','primary',
          (!open||full||!(kit.points>0)?' disabled':'')+' aria-label="+1 '+(inner?say('Tâm pháp','Inner art'):name(ids[0]))+'"');
        return card(ids[0],key+' · '+opens(from),(inner?say('Tâm pháp','Inner art'):name(ids[0]))+' '+rank+'/'+battle.RANKS,
          text,inner?'':cost(skill(school,ids[0])),plus,!open);
      }).join('');
      // These two grow with the level and take no points.
      const grown=(id,rank,tag,text,shut)=>card(id,tag+' · '+say('tự lớn theo cấp','grows with your level'),name(id)+' '+rank+'/'+battle.RANKS,
        text,id===0?'':cost(skill(school,id)),'',shut);
      const extra=set.extra,shut=level<battle.opens.extra;
      const steps=battle.steps[skill(school,extra)?.max],grade=(steps?.indexOf(VK.rankOf(hero,extra))??-1)+1;
      return '<div class="st-spend"><b>'+say('Điểm còn: ','Points left: ')+(kit.points||0)+'</b>'+
        button('auto',say('Tự cộng: ','Spend for me: ')+(kit.auto?say('BẬT','ON'):say('TẮT','OFF')),kit.auto?'primary':'',' aria-pressed="'+!!kit.auto+'"')+'</div>'+
        spent+'<h3>'+say('Tự lớn theo cấp','Grows by itself')+'</h3>'+
        grown(extra,grade,say('Phím C','Key C')+' · '+opens(battle.opens.extra),
          '<small>'+tells(extra,grade)+'</small>',shut)+
        grown(0,hero.ranks[0],say('Đánh thường','Basic attack'),'<small>'+say('Tự ra đòn vào kẻ địch đã chọn.','Strikes the chosen foe by itself.')+'</small>',false);
    }

    // The boss bar sits in the battle bar; announcements cross the field.
    const boss=add?.('<div class="st-boss" hidden><strong></strong><em></em><span><i></i><u hidden></u><u hidden></u><b></b></span>'+
      '<small hidden><i></i><b></b></small></div>')??null;
    // The end of the world is warned at every edge of the screen.
    const doom=add?.('<div id="st-doom" role="status" hidden></div>')??null;
    if(boss&&bar)bar.append(boss);
    else boss?.classList.add('frame','lone');
    const herald=add?.('<div id="herald" role="status" hidden><span></span></div>')??null;
    function cry(text) {
      note(text);
      if(!herald)return;
      // A new element, so that its animation starts over.
      const line=globalThis.document.createElement('span');
      line.textContent=text;herald.replaceChildren(line);herald.hidden=false;
      clearTimeout(cried);cried=setTimeout(()=>{herald.hidden=true},3200);
    }
    // The rules tell the outcome once; it is written down once.
    function tally() {
      const {result:r}=game.siege;
      if(!hero.kit||!r||r===recorded||!over())return;
      recorded=r;newBest=save({result:r});
    }
    function sync() {
      tally();
      // A boss ending the world comes before the one the bar would show.
      const ending=game.siege.phase==='lost'?null:game.enemies?.find(m=>m.hp>0&&m.casting?.doom);
      if(doom) {
        doom.hidden=!ending;
        if(ending)doom.textContent=say('Phá chiêu ngay! Thiên Địa Diệt Tuyệt: ','Break it now! Annihilation in ')+Math.ceil(ending.casting.left)+say(' giây','s');
      }
      if(!boss)return;
      const m=ending??game.siege.boss;
      boss.hidden=!m;
      if(!m)return;
      const [title,iron,fill,cast]=boss.children,max=VK.topOf(m);
      title.textContent=t(kind(m.kind));
      iron.textContent=m.iron>0?say('Thiết Thân','Iron body'):m.egg?say('Trứng lửa · nở sau ','Egg · hatches in ')+Math.ceil(m.egg.left)+say(' giây','s'):'';
      boss.classList.toggle('iron',m.iron>0);
      fill.firstChild.style.width=Math.max(0,Math.min(1,m.hp/max))*100+'%';
      fill.lastChild.textContent=Math.ceil(Math.max(0,m.hp))+' / '+Math.round(max);
      // Where its phases begin.
      const marks=VK.monsters[m.kind]?.phases??[];
      fill.querySelectorAll?.('u').forEach((el,i)=>{el.hidden=!(i<marks.length);el.style.left=(marks[i]??0)*100+'%'});
      // The move it casts now, and how near that is to breaking.
      if(!cast)return;
      const move=m.casting;
      cast.hidden=!move;
      if(!move)return;
      const near=Math.max(0,Math.min(1,1-move.guard/move.max));
      cast.firstChild.style.width=near*100+'%';
      cast.lastChild.textContent=t(move.name)+say(' · phá ',' · break ')+Math.floor(near*100)+'%';
    }

    return {
      show,act,arts,sync,content:()=>shown==='start'?start():shown==='pause'?pause():result(),
      // Keys on a stage screen. P leaves the pause; Enter starts or continues.
      key(e,k) {
        if(k==='p'&&shown==='pause'){if(!e.repeat)close();return true}
        if(k!=='enter'||e.target.closest?.('button'))return false;
        e.preventDefault();
        if(!e.repeat){if(shown==='start')act('go');else if(shown==='pause')close()}
        return true;
      },
      // The window lost the player: a wave, or the count toward one, must not go on alone.
      away() {
        if(!screen()&&hero.kit&&(game.siege.phase==='fight'||VK.siegeTools.countdown(game.siege)>0))show('pause');
      },
      // True for an event that needs no other message.
      event(e) {
        switch(e.type) {
          case 'begun': {
            save({last:{school:e.school,set:e.set,roads:game.siege.entries}});
            recorded=null;newBest=false;
            close();
            const v=view();
            v.effects=[];v.pos.clear();v.follow();
            if(herald)herald.hidden=true;
            changed();sync();
            note(say('Bấm Nghênh chiến (Enter) khi đã sẵn sàng','Call the first wave (Enter) when ready'),true);
            return true;
          }
          case 'surge':
          case 'wave': {
            const elite=Object.keys(e.kinds??{}).find(k=>e.kinds[k]>0&&VK.monsters[k]?.elite);
            if(elite)cry(say(kind(elite)[0]+' xuất trận!','The '+kind(elite)[1]+' takes the field!'));
            return false;
          }
          case 'boss': {
            cry(say(kind(e.kind)[0]+' đã tới!','The '+kind(e.kind)[1]+' has come!'));
            const tip=BOSSES[e.kind]?.tip;
            if(tip)note(t(tip),true);
            sync();return true;
          }
          case 'phase': {
            const [vi,en]=BOSSES[e.kind]?.phases?.[e.n]??['biến đổi!','changes!'];
            cry(say(kind(e.kind)[0]+' '+vi,'The '+kind(e.kind)[1]+' '+en));sync();return true;
          }
          case 'phoenixegg':cry(say('Hỏa Phượng hóa trứng lửa! Đập vỡ ngay!','The phoenix is an egg! Break it now!'));sync();return true;
          case 'ma-doom':cry(say('Thiên Địa Diệt Tuyệt! Dồn đòn để phá chiêu!','Heaven and Earth Annihilation! Strike to break it!'));sync();return true;
          case 'bossfall':cry(say('Đã hạ '+kind(e.kind)[0]+'!','The '+kind(e.kind)[1]+' has fallen!'));sync();return true;
          case 'iron':note(say(kind(game.siege.boss?.kind)[0]+' vận Thiết Thân!','The '+kind(game.siege.boss?.kind)[1]+' turns to iron!'),true);sync();return true;
          case 'prep':return true;
          case 'edged':note(say('Đã cường hóa vũ khí • bậc '+e.n,'Weapon improved • step '+e.n),true);return false;
          case 'won':case 'lost':tally();return false;
          default:return false;
        }
      }
    };
  };
})();
