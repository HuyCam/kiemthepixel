// The build menu of a siege, dev only: what stands at a post and what can be bought for it. It only
// reads `game.siege.defense` and sends commands; the rules are in offline/src/siege/defense.js. The
// pure helpers on top need no page, so tests can use them.
(() => {
  'use strict';
  const POSTS={1:[['Chốt','Post']],2:[['Chốt trong','Inner post'],['Chốt ngoài','Outer post']],
    3:[['Chốt trong','Inner post'],['Chốt giữa','Middle post'],['Chốt ngoài','Outer post']]};
  const postName=(post,of)=>POSTS[of]?.[post]??['Chốt '+(post+1),'Post '+(post+1)];
  // One line on what each item does.
  const PURPOSE={
    'wood-gate':['Chặn đường: giặc phải phá mới qua được.','Bars the road until raiders break it.'],
    'arrow-tower':['Mỗi giây bắn một tên vào giặc gần nhất.','Shoots the nearest raider once a second.'],
    'squad-infantry':['10 lính cận chiến, xông ra chặn giặc.','10 fighters who step out to meet raiders.'],
    'squad-archers':['10 cung thủ đứng sau, bắn qua cả cổng.','10 bowmen who shoot from behind, even over the gate.'],
    'trieu-phong':['Võ tướng cầm thương, giúp lính ở gần đánh mạnh hơn.','A spear general. Soldiers near him hit harder.']
  };

  // The road and post nearest to `at`, among the open roads.
  function nearest(roads,at) {
    let best={road:0,post:0},least=Infinity;
    roads.forEach((r,road)=>{
      if(r.open)(r.posts||[]).forEach((x,post)=>{
        const d=Math.hypot(x-at.x,r.y-at.y);
        if(d<least){least=d;best={road,post}}
      });
    });
    return best;
  }
  // One card: what its button says, its price, and why it is off (null when it can be bought).
  function offer(defense,item,road,post) {
    const def=VK.arsenal[item],{gate}=defense.at(road,post);
    return {item,again:def.cls==='gate'&&!!gate&&!(gate.hp>0),price:def.price,why:defense.why(item,road,post)};
  }
  // The repair of the gate at a post, or null when there is nothing to repair.
  function repair(defense,road,post,phase) {
    const cost=defense.repairCost(defense.at(road,post).gate);
    if(!cost)return null;
    return {cost,why:phase==='won'||phase==='lost'?['Trận đã kết thúc','The battle is over']:
      defense.silver<cost?['Không đủ Bạc','Not enough silver']:null};
  }
  // What stands at a post in a few words, for its button.
  function summary({gate,towers,squads,general}) {
    const parts=[];
    if(gate)parts.push(VK.siegeTools.gateWords(gate));
    if(towers.length)parts.push(['Tháp '+towers.length,towers.length+(towers.length>1?' towers':' tower')]);
    if(squads.length)parts.push(['Đội '+squads.length,squads.length+(squads.length>1?' squads':' squad')]);
    if(general)parts.push(['Có tướng','General']);
    return parts.length?[0,1].map(i=>parts.map(p=>p[i]).join(' · ')):['Còn trống','Empty'];
  }
  // The next step of the battle hero's weapon: null without such a hero or without the prices.
  function sharpen(p,silver,phase,prices) {
    if(!p.kit||!prices)return null;
    const step=p.edge||0,price=prices[step];
    return {step,of:prices.length,price,why:price===undefined?['Đã tối đa','Fully improved']:
      phase==='won'||phase==='lost'?['Trận đã kết thúc','The battle is over']:
      silver<price?['Không đủ Bạc','Not enough silver']:null};
  }
  // The three lists of the menu: [id, classes it holds, name].
  const TABS=[['works',['gate','tower'],['Công trình','Works']],['squads',['squad'],['Đội quân','Squads']],
    ['generals',['general'],['Võ tướng','Generals']]];
  // What a squad's tiers are called, by their look.
  const TIERS=[['Thường','Plain'],['Bạc Giáp','Silver'],['Kim Giáp','Gold']];
  // The cards of one tab: a squad's tiers share one, everything else has its own. Gates come before
  // towers, the cheaper before the dearer. `hidden` entries are never sold.
  function families(arsenal,tab) {
    const classes=TABS.find(o=>o[0]===tab)[1],groups=new Map();
    for(const [item,def] of Object.entries(arsenal)) {
      if(def.hidden||!classes.includes(def.cls))continue;
      const family=def.cls==='squad'?def.family??item:item;
      if(!groups.has(family))groups.set(family,[]);
      groups.get(family).push(item);
    }
    const first=items=>arsenal[items[0]];
    return [...groups].map(([family,items])=>({family,items:items.sort((a,b)=>(arsenal[a].tier??1)-(arsenal[b].tier??1))}))
      .sort((a,b)=>classes.indexOf(first(a.items).cls)-classes.indexOf(first(b.items).cls)||first(a.items).price-first(b.items).price);
  }
  // Old entries keep their words here; a new one brings its own.
  const purpose=(arsenal,items,item)=>PURPOSE[item]??arsenal[item].purpose??PURPOSE[items[0]]??arsenal[items[0]].purpose??['',''];
  // What a general can be told, see the `order` command.
  const ORDERS=[['hold',['Giữ chốt này','Hold this post']],['advance',['Tiến lên','Advance']],
    ['follow',['Theo ta','Follow me']],['retreat',['Lui về Đại Đường','Fall back']]];
  // The command for one of them. Only holding names the post chosen in the menu.
  const command=(item,order,road,post)=>({what:'order',item,order,...(order==='hold'&&{road,post})});
  // The generals in the field with the order each follows.
  const chiefs=defense=>defense.squads.filter(s=>s.cls==='general')
    .map(s=>({item:s.item,order:s.order??'hold',road:s.road,post:s.post,
      down:defense.allies.find(a=>a.squad===s.id)?.down||0}));
  VK.buildTools={postName,nearest,offer,repair,summary,sharpen,TABS,families,purpose,ORDERS,command,chiefs};

  VK.buildScreen=({game,hero,view,send,say,panel,close,icon})=>{
    const t=pair=>say(...pair);
    let road=0,post=0,tab='works';
    // The tier chosen on each squad's card: family -> item.
    const chosen=new Map();
    const button=(act,label,cls='',more='')=>'<button data-do="siege:bd.'+act+'" class="'+cls+'"'+more+'>'+label+'</button>';
    const bac=n=>n+say(' Bạc',' silver');

    // The post in question must still exist: a new battle may have closed its road.
    function check() {
      const {siege}=game;
      if(!siege.roads[road]?.open||siege.defense.posts(road)[post]===undefined)
        ({road,post}=nearest(siege.roads,view().free||hero));
    }
    function edgeRow() {
      const {defense,phase}=game.siege,o=sharpen(hero,defense.silver,phase,VK.edgePrices);
      if(!o)return '';
      return '<div class="bd-edge"><span><b>'+say('Cường hóa vũ khí ','Weapon improvement ')+o.step+'/'+o.of+'</b><small>'+
        say('Mỗi bậc +10% công, giữ đến hết trận.','Each step adds 10% attack, for this battle.')+'</small>'+
        (o.why?'<small class="bd-why">'+t(o.why)+'</small>':'')+'</span>'+
        (o.price===undefined?'':button('edge',say('Cường hóa','Improve')+'<small>'+bac(o.price)+'</small>','primary',o.why?' disabled':''))+'</div>';
    }
    function gateRow(gate) {
      if(!gate)return '<div class="bd-gate"><span>'+say('Chưa có cổng','No gate yet')+'</span></div>';
      if(!(gate.hp>0))return '<div class="bd-gate"><span class="bd-bad">'+say('Cổng đã đổ','The gate has fallen')+'</span></div>';
      const share=gate.hp/gate.max,mend=repair(game.siege.defense,road,post,game.siege.phase);
      return '<div class="bd-gate"><span>'+t(VK.arsenal[gate.item].name)+
        '<span class="bd-health'+(share<=.3?' low':'')+'"><i style="width:'+share*100+'%"></i><b>'+Math.ceil(gate.hp)+' / '+gate.max+'</b></span>'+
        (mend?.why?'<small class="bd-why">'+t(mend.why)+'</small>':'')+'</span>'+
        (mend?button('repair',say('Sửa cổng','Repair')+'<small>'+bac(mend.cost)+'</small>','primary',mend.why?' disabled':''):'')+'</div>';
    }
    function crew({towers,squads,general}) {
      const spots=VK.postSpots,{defense}=game.siege;
      const own=general&&defense.allies.find(a=>a.squad===general.id);
      const lines=[
        [say('Tháp','Towers'),towers.length+'/'+spots.tower+(towers.length?
          ' <small>'+towers.map(o=>t(VK.arsenal[o.item].name)).join(' · ')+'</small>':'')],
        [say('Đội quân','Squads'),squads.length+'/'+spots.squad+(squads.length?
          ' <small>'+squads.map(s=>t(VK.arsenal[s.item].name)+' '+s.left+'/'+s.men).join(' · ')+'</small>':'')],
        [say('Võ tướng','General'),!general?say('chưa có','none'):t(VK.arsenal[general.item].name)+
          (own?.down>0?' <small>'+say('đã gục, trở lại sau '+Math.ceil(own.down)+' giây','down, back in '+Math.ceil(own.down)+' s')+'</small>':'')]
      ];
      return '<dl>'+lines.map(([name,value])=>'<dt>'+name+'</dt><dd>'+value+'</dd>').join('')+'</dl>';
    }
    function card({family,items}) {
      const item=items.includes(chosen.get(family))?chosen.get(family):items[0];
      const def=VK.arsenal[item],o=offer(game.siege.defense,item,road,post),{gate}=game.siege.defense.at(road,post);
      const verb=o.again?say('Dựng lại','Rebuild'):def.cls==='gate'&&gate&&!o.why?say('Thay','Replace'):say('Mua','Buy');
      const tiers=items.length<2?'':'<div class="bd-tiers" role="group" aria-label="'+say('Chọn bậc','Choose a tier')+'">'+
        items.map((id,i)=>button('tier.'+family+'.'+id,t(TIERS[(VK.arsenal[id].tier??i+1)-1]??[String(i+1),String(i+1)]),'',
          ' aria-pressed="'+(id===item)+'"')).join('')+'</div>';
      return '<div class="bd-card'+(o.why?' shut':'')+'"><span><b>'+t(def.name)+'</b><small>'+t(purpose(VK.arsenal,items,item))+'</small>'+
        (o.why?'<small class="bd-why">'+t(o.why)+'</small>':'')+'</span>'+
        button('buy.'+item,verb+'<small>'+bac(o.price)+'</small>','primary',
          (o.why?' disabled':'')+' aria-label="'+verb+' '+t(def.name)+', '+bac(o.price)+'"')+tiers+'</div>';
    }
    // The orders of the generals in the field, on top of their tab.
    function commands() {
      const {defense,roads}=game.siege;
      return chiefs(defense).map(c=>{
        const name=t(VK.arsenal[c.item].name),posts=defense.posts(c.road);
        const where=c.down>0?say('đã gục, trở lại sau '+Math.ceil(c.down)+' giây','down, back in '+Math.ceil(c.down)+' s'):
          roads[c.road]?t(roads[c.road].name)+(Number.isInteger(c.post)?' · '+t(postName(c.post,posts.length)):''):'';
        return '<div class="bd-chief" role="group" aria-label="'+say('Lệnh cho ','Orders for ')+name+'"><span><b>'+name+'</b><small>'+where+'</small></span><div>'+
          ORDERS.map(([order,label])=>button('order.'+c.item+'.'+order,t(label),'',' aria-pressed="'+(c.order===order)+'"')).join('')+'</div></div>';
      }).join('');
    }
    function content() {
      check();
      const {siege}=game,{defense,roads}=siege,posts=defense.posts(road),here=defense.at(road,post);
      const choice=(label,list)=>'<div class="bd-pick" role="group" aria-label="'+label+'">'+list.join('')+'</div>';
      const tile=(act,name,sub,on,off)=>button(act,'<b>'+name+'</b><small>'+sub+'</small>','',' aria-pressed="'+on+'"'+(off?' disabled':''));
      const html='<div class="bd"><div class="bd-silver">'+icon('coin','coin')+'<b>'+bac(Math.floor(defense.silver))+'</b><small>'+
        say('V hoặc Esc để đóng','V or Esc closes')+'</small></div>'+edgeRow()+
        (roads.filter(r=>r.open).length>1?choice(say('Chọn đường','Choose a road'),roads.flatMap((r,i)=>{
          if(!r.open)return [];
          const gate=VK.siegeTools.frontGate(defense.structures,i);
          return [tile('road.'+i,t(r.name),gate?t(VK.siegeTools.gateWords(gate)):t(VK.siegeTools.roadStatus(r)),i===road)];
        })):'')+
        choice(say('Chọn chốt','Choose a post'),posts.map((_,i)=>tile('post.'+i,t(postName(i,posts.length)),t(summary(defense.at(road,i))),i===post)))+
        '<div class="bd-here"><div class="bd-head"><h3>'+t(roads[road].name)+' · '+t(postName(post,posts.length))+'</h3>'+
        button('see',say('Xem chốt','Look there'))+'</div>'+gateRow(here.gate)+crew(here)+'</div>'+
        choice(say('Chọn loại','Choose a kind'),TABS.map(([id,,name])=>button('tab.'+id,'<b>'+t(name)+'</b>','',' aria-pressed="'+(id===tab)+'"')))+
        (tab==='generals'?commands():'')+
        '<div class="bd-cards">'+families(VK.arsenal,tab).map(card).join('')+'</div></div>';
      return [say('Xây thủ','Build defenses'),html,true];
    }
    const find=act=>document.querySelector('#body [data-do="siege:bd.'+act+'"]:not(:disabled)');
    // The panel is built anew after every choice; the keyboard stays where it was.
    function show(act) {
      panel('build');
      (find(act)||find('post.'+post))?.focus({preventScroll:true});
    }
    return {
      content,
      // Each opening starts at the post nearest to the hero, or to the camera when it has left him.
      open() {
        ({road,post}=nearest(game.siege.roads,view().free||hero));
        document.querySelector('#body').scrollTop=0;
        show('post.'+post);
      },
      act(what) {
        const [verb,arg,more]=what.split('.'),{siege}=game;
        switch(verb) {
          case 'road':road=Number(arg);break;
          case 'post':post=Number(arg);break;
          case 'tab':tab=arg;break;
          case 'tier':chosen.set(arg,more);break;
          case 'order':send('siege',command(arg,more,road,post));break;
          case 'buy':send('siege',{what:'build',item:arg,road,post});break;
          case 'repair':send('siege',{what:'repair',road,post});break;
          case 'edge':send('siege',{what:'edge'});break;
          case 'see':close();view().look(siege.defense.posts(road)[post],siege.roads[road].y);return;
        }
        show(what);
      }
    };
  };
})();
