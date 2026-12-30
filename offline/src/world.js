// World units are art pixels.
(() => {
  const bounds = {left:-416, right:1120, top:-352, bottom:352};
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function rng(seed) {
    return () => {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const random = rng(2735);
  const river = y => 202 + 27*Math.sin(y/73) - 14*Math.sin(y/39);
  function shore(x,y) {
    const bank = Math.abs(x-river(y))-48-4*Math.cos(y/14);
    const pond = (Math.hypot((x+142)*.73,y-166)-59);
    return Math.min(bank, pond, Math.hypot(x-680,(y+246)*1.4)-89)
      + 2*Math.sin(y/5+x/9) + 1.5*Math.sin(x/3-y/6);
  }
  const bridge = (x,y) => x>=136 && x<=268 && Math.abs(y)<=28;
  const trail = x => x<272 ? 0 : 42*Math.sin((x-272)/85) + 18*Math.sin((x-272)/54);
  function road(x,y) {
    const lane = Math.abs(y-trail(x)) - (x<270?30:21);
    return Math.min(lane, Math.hypot(x,y)-72, Math.abs(x+36*Math.sin(y/72))-29,
      Math.hypot(x+49,y+57)-45, Math.hypot(x+143,y-12)-43, Math.hypot(x-29,y-94)-46,
      Math.abs(x-920-28*Math.sin(y/46))-23, Math.hypot(x-925,y+166)-101);
  }
  function zone(x,y) {
    return x<270?'town':x<623?'grove':x>786 && y < -80?'shrine':'camp';
  }
  const npcs = [
    {id:'elder',x:-49,y:-50,name:['Lão Trúc','Elder Trúc']},
    {id:'herbalist',x:-166,y:29,name:['A Liên','Liên • Herbs']},
    {id:'smith',x:42,y:109,name:['Thợ rèn Kỳ','Kỳ • Smith']}
  ];
  const spawns = [
    [346,46],[420,98],[504,30],[389,-68],[546,-99],[491,200],[333,191],[452,-199],
    [662,-30],[718,36],[839,72],[766,151],[946,40],[1012,125],[646,166],[937,217],
    [925,-168]
  ].map(([x,y],i)=>({x,y,kind:i<8?'fox':i<16?'rogue':'boss'}));
  const props = [];
  function add(type,x,y,w=0,h=w,variant=0) {
    props.push({type,x,y,w,h,variant,seed:Math.floor(random()*65536)});
  }
  add('hall',-54,-83,62,27);
  add('stall',-192,13,32,16);
  add('forge',62,87,39,18);
  add('hall',-300,-137,62,27,1);
  add('hall',-309,143,62,27,1);
  add('gate',-28,226); add('gate',-305,5);
  add('gate',923,-55); add('hall',926,-267,62,27,2);
  for(const [x,y] of [[-204,4],[-280,-62],[-128,-64],[91,-57],[105,155],[-247,224],[-206,-198],[58,-223],[-72,283],[334,-157],[850,-214],[1025,-206]]) {
    if(x!==-204)add('bloom',x,y,10,6);
  }
  for(const [x,y] of [[-83,87],[-121,77],[82,-120],[118,-148],[-251,-95],[19,-157],[316,115],[371,-176],[296,-86],[-240,114],[-80,172]])add('pine',x,y,8,6);
  for(const [x,y] of [[-119,-33],[41,-75],[91,52],[-91,54],[129,30],[129,-30],[277,30],[277,-30],[-58,215],[2,215],[874,-77],[976,-77]])add('light',x,y,5,4);
  for(const [x,y] of [[-112,-78],[24,-89],[-146,65],[70,-65],[123,-69],[94,113],[-217,48],[-48,153],[296,-38],[315,68],[578,-22]])add('rock',x,y,11,6);
  for(const [x,y] of [[-103,-69],[9,-76],[-166,-18],[-131,57],[92,100],[120,-51],[80,-36],[-64,106],[-219,86],[-196,-66],[300,-69]])add('bush',x,y);
  for(let i=0;i<5;i++){
    add('wall',-193+i*17,-94,8,5); add('wall',17+i*17,-100,8,5);
    add('wall',-172+i*17,97,8,5);
  }
  for(const [x,y] of [[702,-75],[810,122],[1005,212]]) {
    add('tent',x,y,33,15); add('fire',x+12,y+43,6,4);
  }
  for(const [x,y] of [[119,0],[-87,-14],[585,23],[870,-51]])add('sign',x,y-21,4,3);
  for(let i=0;i<420;i++) {
    const x = Math.round(random()*1580-440), y = Math.round(random()*770-382);
    if(shore(x,y)<6 || road(x,y)<14 || (x>-242&&x<310&&Math.abs(y)<165)
      || props.some(p=>Math.abs(p.x-x)<p.w+14 && Math.abs(p.y-y)<p.h+14)
      || spawns.some(s=>dist(s,{x,y})<44)) continue;
    const type = ['pine',x<0?'bloom':'bamboo','rock','bush','bamboo'][i%5];
    add(type,x,y,type==='bush'?0:8,5);
  }
  for(let i=0;i<135;i++){
    const x = Math.round(random()*1580-440), y = Math.round(random()*790-395);
    if((x<bounds.left || x>bounds.right || y<bounds.top || y>bounds.bottom) && shore(x,y)>0)
      add('pine',x,y);
  }
  // Village gardens and waterside objects. Small decorations allow passage.
  for(const p of props) {
    if(p.type==='light' && Math.abs(p.x-205)>82)p.type='lamp';
    if(p.type==='lamp'&&p.x===41){p.x=31;p.y=-66}
    if(p.type==='lamp'&&p.x>800)p.y=-55;
    if(p.type==='bloom'&&p.x===91){p.x=102;p.y=-62}
    if(p.type==='pine' && p.y===87)p.type='willow';
    if(p.type==='pine' && (p.x===-121||p.seed%3===1))p.type='cedar';
    if(p.type==='bloom' && p.x===105)p.x=120;
    if(p.type==='bloom' && p.x===-128){p.x=-148;p.y=-76}
    if(p.type==='hall' && p.x===-309)p.type='stall';
    if(p.type==='sign' && p.x===-87){p.type='stele';p.x=-95}
    if(p.type==='sign' && p.x===119)p.x=108;
    if(p.type==='light' && p.x===277)p.x=280;
    if(p.type==='lamp' && p.x===91){p.x=111;p.y=63}
  }
  for(const [type,x,y,w,h] of [
    ['well',-213,90,15,10],['tea',-160,67,12,6],['cart',-236,-30,17,5],
    ['cedar',-229,-52,5,4],['tea',-295,-24,13,7],['bamboo',-245,38,8,4],
    ['lamp',-195,-61,4,3],['bamboo',-258,94,8,6],['willow',130,-164,8,6],
    ['stele',-38,77,6,6],['cart',-13,124,16,7],['bush',7,89],
    ['dummy',93,147,5,5],['dummy',62,150,5,5],
    ['bush',65,-41],['bush',123,82],['bush',-37,88],['cedar',125,201,6,5],
    ['cedar',298,106,6,5],['bamboo',298,78,5,5],['bamboo',329,93,7,5],
    ['willow',300,-160,9,5],['willow',655,-150,7,6],['bamboo',-197,234,8,6],
    ['stele',973,-208,6,6],['stele',883,-205,7,5],['lamp',787,60,4,4]
  ])add(type,x,y,w,h);
  const flowers=rng(448);
  for(let i=0;i<420;i++){
    const x=Math.round(-408+flowers()*1508),y=Math.round(-346+flowers()*698);
    const edge=shore(x,y);
    if(edge< -12 && edge> -26 && (Math.abs(y)>55||Math.abs(x-200)>90))add('lotus',x,y);
  }
  for(const [x,y] of [[179,72],[204,88],[262,116],[172,-55],[190,-69],[224,-173],
    [-98,167],[-160,128],[-142,142],[-193,184],[-164,206],[-125,205],[698,-216]])
    if(shore(x,y)<-6)add('lotus',x,y);
  props.sort((a,b)=>a.y-b.y);

  // Keyboard motion and pathfinding both use the same walkability test. Every map is built
  // here: the def names its bounds and what stands on it; `land(x,y)` may forbid ground.
  const cell = 8;
  function makeMap(def) {
    const map = {quests:true, free:false, start:{x:0,y:0}, props:[], spawns:[], npcs:[],
      peaceful:()=>false, heals:()=>false, zone:()=>def.id, ...def};
    const {bounds, land} = map;
    const cols=Math.floor((bounds.right-bounds.left)/cell)+1, rows=Math.floor((bounds.bottom-bounds.top)/cell)+1;
    // What stands near each square of 32, as a flat list: `open` is asked millions of times.
    const wide = Math.floor(bounds.right/32)-Math.floor(bounds.left/32)+1, first = Math.floor(bounds.left/32)+Math.floor(bounds.top/32)*wide;
    const buckets = Array((Math.floor(bounds.bottom/32)-Math.floor(bounds.top/32)+1)*wide).fill(null);
    for (const p of map.props.filter(o=>o.w)) {
      for(let i=Math.floor((p.x-p.w-6)/32);i<=Math.floor((p.x+p.w+6)/32);i++)
        for(let j=Math.floor((p.y-p.h-6)/32);j<=Math.floor((p.y+6)/32);j++) {
          if(i*32>bounds.right || (i+1)*32<=bounds.left)continue;
          const key = i+j*wide-first;
          if(key>=0 && key<buckets.length)(buckets[key]||=[]).push(p);
        }
    }
    function open(x,y) {
      if (x<bounds.left || x>bounds.right || y<bounds.top || y>bounds.bottom) return false;
      if (land && !land(x,y)) return false;
      const near = buckets[Math.floor(x/32)+Math.floor(y/32)*wide-first];
      return !near || !near.some(p=>Math.abs(x-p.x)<p.w+4 && y>p.y-p.h-3 && y<p.y+4);
    }
    const at = (i,j) => i+j*cols;
    const point = id=>({x:bounds.left+id%cols*cell,y:bounds.top+Math.floor(id/cols)*cell});
    const count = cols*rows;
    function visible(a,b) {
      const n=Math.ceil(dist(a,b)/2);
      for(let i=1;i<=n;i++)if(!open(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
      return true;
    }
    // Which neighbors a cell leads to is looked up when a route first comes by and then kept, so
    // a large map costs nothing until it is crossed. The order of `steps` decides between equal routes.
    const steps=[-cols-1,-cols,1-cols,-1,1,cols,cols+1,cols-1];
    let links, ahead, state, queue, prev;
    const walkable = id=>{
      if(!(id>=0&&id<count))return false;
      if(!state[id]){const p=point(id);state[id]=open(p.x,p.y)?1:2}
      return state[id]===1;
    };
    // Bits 4..7: the way is free to the right and to the three cells below, at the points `visible`
    // would look at. The other half of a cell's links are the same ways seen from their other end.
    function forward(id) {
      if(ahead[id])return ahead[id];
      const column=id%cols,x=bounds.left+column*cell,y=bounds.top+Math.floor(id/cols)*cell;
      let bits=1;
      if(walkable(id))for(let k=4;k<8;k++) {
        const u=k===5?0:k===7?-cell:cell,v=k===4?0:cell,n=u&&v?6:4;
        if(column+u/cell<0 || column+u/cell>=cols || !walkable(id+steps[k]))continue;
        let i=1;
        while(i<n && open(x+u*i/n,y+v*i/n))i++;
        if(i===n)bits|=1<<k;
      }
      return ahead[id]=bits;
    }
    // Step k undoes step `back[k]`.
    const back=[6,5,7,4];
    function link(id) {
      let bits=256|forward(id)&240;
      for(let k=0;k<4;k++)if(id+steps[k]>=0 && forward(id+steps[k])&1<<back[k])bits|=1<<k;
      return links[id]=bits;
    }
    // BFS finds a reachable endpoint even if the click lands on a roof or lake.
    function path(a,b) {
      if(visible(a,b))return [{x:b.x,y:b.y}];
      if(!links) {
        links=new Uint16Array(count);ahead=new Uint8Array(count);state=new Uint8Array(count);
        queue=new Int32Array(count);prev=new Int32Array(count);
      }
      const origin=at(Math.round((a.x-bounds.left)/cell),Math.round((a.y-bounds.top)/cell));
      prev.fill(-1);
      let end=0, best=-1, min=Infinity;
      for(const d of [0,1,-1,cols,-cols,cols+1,cols-1,1-cols,-1-cols]) {
        const id=origin+d;
        if(walkable(id) && dist(a,point(id))<=12 && visible(a,point(id))) {
          prev[id]=id;queue[end++]=id;
        }
      }
      for(let i=0;i<end;i++){
        const id=queue[i], distance=dist(point(id),b);
        if(distance<min){min=distance;best=id}
        if(min<=cell*.71)break;
        const bits=links[id]||link(id);
        for(let j=0;j<8;j++)if(bits&1<<j) {
          const k=id+steps[j];
          if(prev[k]===-1){prev[k]=id;queue[end++]=k}
        }
      }
      if(best<0)return [];
      const nodes=[];
      if(min<12 && visible(point(best),b)) nodes.push({x:b.x,y:b.y});
      for(let k=best;;k=prev[k]) {
        nodes.push(point(k));
        if(prev[k]===k)break;
      }
      const result=[];
      let from=a;
      while(nodes.length) {
        let i=nodes.length-1;
        while(i>0 && visible(from,nodes[i-1]))i--;
        from=nodes[i];result.push(from);nodes.length=i;
      }
      return result;
    }
    return Object.assign(map,{open,visible,path});
  }
  const ferry = makeMap({id:'ferry', bounds, props, spawns, npcs, zone, river:true,
    peaceful:x=>x<270, heals:x=>x<270,
    // The river, the bridge over it and the bridge's rails.
    land:(x,y)=>(bridge(x,y) || shore(x,y)>=4) && !(x>=136 && x<=268 && Math.abs(Math.abs(y)-31)<4)});
  globalThis.VK = {bounds,clamp,dist,rng,river,shore,bridge,trail,road,zone,npcs,spawns,props,
    open:ferry.open,path:ferry.path,visible:ferry.visible,makeMap,maps:{ferry}};
})();
