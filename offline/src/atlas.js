// Source rectangles and foot pivots for our original hand-posed sprite sheets.
// [left, top, right, bottom, horizontal anchor in source pixels]
(() => {
  const {surface}=VK;
  const regions={
    cast:{
      hero:[18,10,406,403,216],staff:[883,16,1184,404,1028],
      elder:[60,424,325,824,185],herbalist:[512,427,717,826,610],smith:[909,425,1188,825,1032],
      rogue:[31,922,359,1236,184],boss:[411,834,810,1241,588],fox:[817,868,1230,1234,1049],
      face:[119,9,284,171],face2:[944,12,1104,172],
      // The armoured spearman that no villager or hero uses: the war general's stand-in.
      warlord:[428,9,814,401,600],
    },
    places:{
      hall:[10,13,450,412],stall:[450,67,841,409],forge:[854,35,1261,410],
      bloom:[5,425,426,810,185],pine:[427,435,892,810,595],bamboo:[892,416,1242,805],
      rock:[8,865,409,1220],light:[503,827,759,1232],well:[856,830,1243,1229]
    },
    extras:{
      gate:[23,50,448,444],tent:[448,3,892,433],sign:[945,58,1229,443],
      s0:[57,461,397,793],s1:[458,461,796,793],s2:[861,461,1202,793],
      s3:[54,832,399,1178],potion:[459,832,799,1178],auto:[861,832,1204,1178]
    },
    garden:{
      willow:[52,20,391,414,193],cedar:[462,15,785,410,618],lamp:[935,23,1165,411,996],
      tea:[25,457,410,800],stele:[445,435,801,804],bush:[860,480,1230,792],
      lotus:[42,894,398,1190],cart:[430,912,809,1199],dummy:[890,840,1190,1208]
    },
    moves:{
      hero0:[12,20,334,312,187],hero1:[414,11,689,321,564],hero2:[785,18,1094,315,958],hero3:[1159,46,1534,314,1307],
      staff0:[18,685,324,1005,184],staff1:[430,675,682,1002,560],staff2:[782,695,1093,1005,952],staff3:[1145,716,1532,1002,1314]
    },
    general:{general:[0,0,1720,515],face1:[0,415,100,515]},
    ember:{ember:[0,0,1848,545],face3:[0,445,100,545]},
    dragon:{dragon:[0,0,1792,976]},
    palm:{palm:[0,0,1342,465],face4:[0,365,100,465]},
    sage:{sage:[0,0,1716,535],face5:[0,435,100,535]},
    fire:{fire:[0,0,832,64]},
    aura:{aura:[0,0,1512,268]},
    demon:{demon:[0,0,1336,320]},
    skyspear:{skyspear:[0,0,1280,352]},
    heaven:{heaven:[0,0,1152,488]},
    army:{army:[0,0,1152,640]},
    guard:{guard:[0,0,912,268]},
    // Skill icons in 64 px cells along the top row, effects below them.
    kingfx:{kingfx:[0,0,896,644]},
    flamefx:{flamefx:[0,0,1760,404]},
    palmfx:{palmfx:[0,0,1440,532]},
    swordfx:{swordfx:[0,0,1584,892]},
    avatar:{avatar:[0,0,2560,1136]},
    cedarWind:{cedarWind:[0,0,1120,432]}
  };
  const cache=new Map(),assets=new Map();
  // Keys that borrow another key's picture until they have a sheet of their own. A stand-in may
  // bring `make`, which paints a new tile from the finished one or from the raw rectangle.
  const skins={bandit:{from:'rogue'},runner:{from:'rogue'},breaker:{from:'rogue'},'breaker-hit':{from:'rogue'},
    'war-general':{from:'warlord'},overlord:{from:'boss'},'overlord-iron':{from:'boss'}};
  // One ready picture a key for the crowd, see `quick`.
  const sprites=new Map();
  function skin(key,from,make) {
    skins[key]={from,make};
    sprites.delete(key);
    for(const ref of [...cache.keys()])if(ref.startsWith(key+'/'))cache.delete(ref);
  }
  // A sheet that only some games load: a file registers it before `loadArt` runs.
  function sheet(id,rectangles){regions[id]=rectangles}
  async function loadArt(loader) {
    await Promise.all(Object.entries(regions).map(async ([id,rectangles])=>{
      const img=await loader(id);
      for(const [key,rect] of Object.entries(rectangles))assets.set(key,{img,rect});
    }));
  }
  // Cache at two texture pixels per world unit. A narrow dark rim keeps the
  // silhouette readable on cobblestone and on the denser bamboo backgrounds.
  function tile(key,height,width,edge=true){
    const ref=key+'/'+height+'/'+(width||0)+'/'+Number(edge);
    if(cache.has(ref))return cache.get(ref);
    const look=skins[key],{img,rect}=assets.get(look?.from||key);
    const [x,y,x2,y2,anchor=(x+x2)/2]=rect;
    const w=Math.round(2*(width||height*(x2-x)/(y2-y))),h=Math.round(2*height);
    const sprite=surface(w+4,h+4);
    sprite.imageSmoothingEnabled=true;
    sprite.imageSmoothingQuality='high';
    sprite.drawImage(img,x,y,x2-x,y2-y,2,2,w,h);
    const out=surface(w+4,h+4);
    if(edge){
      for(const [i,j] of [[0,1],[1,0],[-1,0],[0,-1]]){
        out.drawImage(sprite.canvas,i,j);
      }
      out.globalCompositeOperation='source-in';
      out.fillStyle='#160f18c7';out.fillRect(0,0,w+4,h+4);
      out.globalCompositeOperation='source-over';
    }
    out.drawImage(sprite.canvas,0,0);
    let t={image:out.canvas,x:Math.round((anchor-x)*w/(x2-x))+2,y:h+2,scale:.5};
    if(look?.make)t=look.make(t,{img,rect,anchor,height});
    cache.set(ref,t);
    return t;
  }
  function paint(g,id,x,y,h,w,flip=false,edge=true) {
    const t=tile(id,h,w,edge);
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.scale(flip?-t.scale:t.scale,t.scale);
    g.drawImage(t.image,-t.x,-t.y);g.restore();
  }
  const pose={
    hero:[38,36,38,37,33],spear:[45],flame:[46],palm:[45],sage:[46],staff:[39,37,39,38,34],
    elder:[36],herbalist:[35],smith:[37],rogue:[31],bandit:[31],runner:[29],breaker:[42],'breaker-hit':[42],
    boss:[56],fox:[22],'war-general':[50],overlord:[76],'overlord-iron':[76]
  };
  // One of a crowd with a single pose: the same picture `figure` would paint, in one call, with no
  // canvas state to save and nothing to allocate. The mirrored copy is made once.
  function quick(g,key,x,y,flip) {
    let s=sprites.get(key);
    if(!s) {
      const t=tile(key,pose[key][0],0),{width,height}=t.image,m=surface(width,height);
      m.translate(width,0);m.scale(-1,1);m.drawImage(t.image,0,0);
      s={image:t.image,mirror:m.canvas,left:t.x*t.scale,up:t.y*t.scale,w:width*t.scale,h:height*t.scale};
      sprites.set(key,s);
    }
    x=Math.round(x*2)/2;y=Math.round(y*2)/2;
    if(flip)g.drawImage(s.mirror,x+s.left-s.w,y-s.up,s.w,s.h);
    else g.drawImage(s.image,x-s.left,y-s.up,s.w,s.h);
  }
  // Spear thrust: coil back, drive along the aim, hold, then ease home.
  function lunging(f) {
    if(f<.22)return -4*Math.sin(f/.22*Math.PI/2);
    if(f<.36)return -4+12*(f-.22)/.14;
    return f<.7?8:8-6*(f-.7)/.3;
  }
  function figure(g,key,u,t,x,y,thrust,way,shine) {
    if(lancers[key])return lancer(g,lancers[key],u,t,x,y,thrust,way,shine);
    const frames=pose[key];
    const moving=u.moving;
    let f=0;
    if(frames.length>1){
      if(u.attack>0)f=4;
      else if(moving)f=[1,2,3,2][Math.floor(t*15)%4];
    }
    if(thrust)f=thrust.f<.22?2:4;
    const bounce=f?0:moving?Math.round(Math.sin(t*19)*1.5):0;
    const push=thrust?lunging(thrust.f):0;
    const lunge=thrust?Math.abs(Math.cos(thrust.angle))*push:f===4?3:(skins[key]?.from||key)==='rogue'&&u.charge>0?2:0;
    const sign=u.face||1;
    g.save();
    if(u.hit>.08)g.globalAlpha=.64;
    paint(g,f?key+(f-1):key,x+lunge*sign,y+bounce+(thrust?Math.sin(thrust.angle)*push*.7:0),frames[f],0,sign===-1);
    if(key==='hero'&&!f) {
      const a=Math.max(0,Math.sin(t*2.2));
      g.globalAlpha=a;
      const px=x+15*sign,py=y-32;
      g.fillStyle='#fff6cf';g.fillRect(px-1,py,3,.5);g.fillRect(px,py-1,.5,3);
    }
    g.restore();
  }
  // Spear, palm and sword heroes have real directions: five drawn sheet rows, the other three
  // mirrored. Columns: 8 standing, then running, then 6 thrust. Each 64 px sprite
  // pixel covers .75 world units, so the pixels stay large and hard-edged.
  // Heroes always run; there is no walk. `ways` maps the eight headings, clockwise
  // from east, to [row, mirror]; `run` is the loop length of each row.
  const lancers={
    spear:{sheet:'general',w:86,h:83,x:43,y:73,run:[6,6,6,6,6],strike:14,
      ways:[[2,1],[1,-1],[0,1],[1,1],[2,-1],[4,-1],[3,1],[4,1]]},
    flame:{sheet:'ember',w:84,h:89,x:42,y:76,run:[8,6,6,6,6],strike:16,
      ways:[[2,-1],[1,1],[0,1],[1,-1],[2,1],[4,1],[3,1],[4,-1]]},
    palm:{sheet:'palm',w:61,h:73,x:31,y:66,run:[8,7,5,6,6],strike:16,
      ways:[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,1],[3,1],[4,-1]]},
    sage:{sheet:'sage',w:78,h:87,x:39,y:74,run:[8,6,6,8,6],strike:16,
      ways:[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,1],[3,1],[4,-1]]}
  };
  const strikes=[.22,.3,.5,.76,.9];
  // A later sect brings its own hero and effect sheets (see sects/registry.js). `school` is its
  // discipline, which names the portrait; `idle` and `go` are the standing frames and the first running one.
  function register(key,school,hero,fx) {
    const {size:[width,height],cell:[w,h],foot:[x,y],run,idle,go,strike,beats,ways}=hero;
    regions[key]={['hero_'+key]:[0,0,width,height],['face'+school]:hero.portrait};
    regions[key+'fx']={[key+'fx']:[0,0,...fx.size]};
    lancers[key]={sheet:'hero_'+key,w,h,x,y,run,idle,go,strike,beats,ways};
    pose[key]=[hero.height];
  }
  // Eighths of a turn, clockwise from east. A walker keeps the previous heading
  // until clearly past the halfway line, so it never flickers between two.
  function heading(angle,previous) {
    const a=angle/(Math.PI/4);
    if(previous!==undefined&&Math.abs(((a-previous)%8+12)%8-4)<.65)return previous;
    return (Math.round(a)+8)%8;
  }
  const lit=new Map();
  // The whole sheet as a flat colour, for the glowing outline of a figure.
  function silhouette(sheet,c) {
    if(!lit.has(sheet+c)) {
      const {img}=assets.get(sheet),s=surface(img.width,img.height);
      s.drawImage(img,0,0);s.globalCompositeOperation='source-in';
      s.fillStyle=c;s.fillRect(0,0,img.width,img.height);lit.set(sheet+c,s.canvas);
    }
    return lit.get(sheet+c);
  }
  function lancer(g,cell,u,t,x,y,thrust,way,shine) {
    const [row,flip]=cell.ways[way??(u.face===-1?3:1)];
    const beats=cell.beats||strikes,beat=beats.findIndex(end=>thrust&&thrust.f<end);
    const idle=cell.idle??8;
    const column=thrust?cell.strike+(beat<0?beats.length:beat):u.attack>0?cell.strike+2:
      u.moving?(cell.go??idle)+Math.floor(t*13)%cell.run[row]:Math.floor(t*6)%idle;
    const push=thrust?lunging(thrust.f):0;
    if(thrust){x+=Math.cos(thrust.angle)*push;y+=Math.sin(thrust.angle)*push*.7}
    const {w,h}=cell;
    g.save();
    if(u.hit>.08)g.globalAlpha=.64;
    g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.scale(.75*flip,.75);
    g.save();g.globalAlpha*=shine||0;
    if(shine)for(const [r,c] of [[2,'#ff9a2e90'],[1,'#fff0a8']])for(const [i,j] of [[r,0],[-r,0],[0,r],[0,-r]])
      g.drawImage(silhouette(cell.sheet,c),column*w,row*h,w,h,i-cell.x,j-cell.y,w,h);
    g.restore();
    g.drawImage(assets.get(cell.sheet).img,column*w,row*h,w,h,-cell.x,-cell.y,w,h);
    g.restore();
  }
  // Part of an effect sheet at sprite scale, with its pivot (u, v) on (x, y).
  function stamp(g,sheet,sx,sy,w,h,u,v,x,y,flip) {
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.scale(flip?-.75:.75,.75);
    g.drawImage(assets.get(sheet).img,sx,sy,w,h,-u,-v,w,h);g.restore();
  }
  // One flame bursting from the ground: spark, burst, full height, then embers.
  // `f` runs from 0 to 1. A low flame never shows its five tallest frames.
  function fire(g,x,y,f,flip,low) {
    let column=Math.min(12,Math.floor(f*13));
    if(low&&column>3&&column<9)column=9;
    stamp(g,'fire',column*64,0,64,64,31,53,x,y,flip);
  }
  const sizes={
    gate:[80,98],sign:[23,17],tent:[67,76],
    hall:[91,121],stall:[60,74],forge:[65,79],bloom:[79,89],pine:[67,92],bamboo:[55,45],
    rock:[24,31],light:[33,20],well:[45,46],willow:[86,76],cedar:[61,39],
    lamp:[50,28],tea:[28,40],stele:[37,34],bush:[17,24],lotus:[15,20],cart:[36,50],dummy:[38,30]
  };
  const windBox={
    pine:[{h:102,w:132},{h:91,w:132}],
    willow:[{h:102,w:134},{h:103,w:132}]
  };
  function size(prop) {
    if(prop.wind!=null&&windBox[prop.type]&&assets.get(prop.type+'Wind')) {
      const box=windBox[prop.type][prop.wind]||windBox[prop.type][0];
      return [box.h,box.w];
    }
    const [height,width]=sizes[prop.type]||[25,28];
    const scale=prop.scale||(['pine','bloom','bush','rock','cedar','bamboo','lotus'].includes(prop.type)?
      .84+.075*(prop.seed%5):1);
    return [Math.round(height*scale),Math.round(width*scale)];
  }
  function cedar(g,p,t,h,w,img) {
    const period=7.5,gust=1.85,frames=25,cellW=112,cellH=144;
    // Each gust reaches the southeast trees first. Keep its direction across the map.
    const phase=((t+(p.x+p.y)*.007)%period+period)%period;
    const frame=VK.heavenly?.bend?.(p.x)?frames-1:phase<gust?Math.floor(phase/gust*frames):0;
    const sourceX=frame%10*cellW,sourceY=Math.floor(frame/10)*cellH;
    const sx=w/76,sy=h/118,anchorX=59,anchorY=134;
    g.drawImage(img,sourceX,sourceY,cellW,cellH,Math.round(p.x*2)/2-anchorX*sx,
      Math.round((p.y+1)*2)/2-anchorY*sy,cellW*sx,cellH*sy);
  }
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const windLook={
    pine:[{row:0,ax:125,ay:162},{row:2,ax:111,ay:155}],
    willow:[{row:0,ax:135,ay:167},{row:2,ax:122,ay:168}]
  };
  function windTree(g,p,t,img) {
    const look=windLook[p.type][p.wind]||windLook[p.type][0];
    const period=7.5,gust=1.85,cellW=224,cellH=192,scale=.75;
    const phase=((t+(p.x+p.y)*.007)%period+period)%period;
    let row=look.row,frame=0;
    if(VK.heavenly?.bend?.(p.x)){row=look.row+1;frame=23}
    else if(!calm()) {
      if(phase<gust){row=look.row+1;frame=Math.min(23,Math.floor(phase/gust*24))}
      else {const local=(phase-gust)%2;frame=Math.min(15,Math.floor(local/2*16))}
    }
    g.drawImage(img,frame*cellW,row*cellH,cellW,cellH,Math.round(p.x*2)/2-look.ax*scale,
      Math.round((p.y+1)*2)/2-look.ay*scale,cellW*scale,cellH*scale);
  }
  function object(g,p,t) {
    const [h,w]=size(p);
    const flip=!['hall','stall','forge','well','dummy','light','gate','sign'].includes(p.type)&&!p.wind&&!!(p.seed%2);
    const wind=p.type==='cedar'&&assets.get('cedarWind');
    if(wind)return cedar(g,p,t,h,w,wind.img);
    const sheet=p.wind!=null&&windLook[p.type]&&assets.get(p.type+'Wind');
    if(sheet)return windTree(g,p,t,sheet.img);
    let y=p.y;
    if(p.type==='lotus')y+=.5*Math.sin(p.x+t*1.7);
    paint(g,p.type,p.x,y+1,h,w,flip);
  }
  Object.assign(VK,{loadArt,art:{paint,object,figure,quick,fire,stamp,heading,size,pose,register,skin,sheet,has:key=>assets.has(key),
    // The sheet a key is cut from, for stand-ins that tint a copy of it.
    image:key=>assets.get(key)?.img}});
})();
