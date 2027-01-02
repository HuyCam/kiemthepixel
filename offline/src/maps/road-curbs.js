// Fine-pixel GPT sprites for the middle road. The bases of the stones are visual only.
(() => {
  const {rng,surface}=VK,cellW=76,cellH=38,columns=6;
  const art={
    long:[[33,10],[30,10],[35,12],[32,10]],
    round:[[23,13],[25,14],[20,15],[24,14]],
    small:[[12,6],[10,7],[14,7],[13,8]],
    grass:[[17,15],[21,15],[18,12],[16,17],[23,13]],
    flowers:[[11,12],[15,11],[12,13]],
    leaves:[[5,3],[7,4],[9,5]]
  };
  // Padded 64×64 wind cells: extra room on the left so the blades can lean with the trees.
  const pad=[[24,28],[16,28],[22,34],[26,24],[12,32]],windCell=64,windFrames=8;
  let slot=0;
  for(const pieces of Object.values(art))for(const piece of pieces) {
    piece.push(slot%columns*cellW,Math.floor(slot/columns)*cellH);
    slot++;
  }
  const layouts=new WeakMap();
  let sheet,wind,revision=0;
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function load(url) {
    const image=new Image();
    image.onload=()=>{
      if(image.naturalWidth!==columns*cellW||image.naturalHeight!==Math.ceil(slot/columns)*cellH)return;
      sheet=image;
      revision++;
    };
    image.src=url;
  }
  function loadWind(url) {
    const image=new Image();
    image.onload=()=>{
      if(image.naturalWidth!==windCell*windFrames||image.naturalHeight!==windCell*pad.length)return;
      wind=image;
      revision++;
    };
    image.src=url;
  }
  function windFrame(p,t) {
    if(VK.heavenly?.bend?.(p.left))return windFrames-1;
    if(calm())return 0;
    const period=7.5,gust=1.85;
    const phase=((t+(p.left+p.top)*.007)%period+period)%period;
    if(phase<gust)return Math.min(windFrames-1,Math.floor(phase/gust*windFrames));
    return Math.min(windFrames-1,Math.floor(((phase-gust)%2)/2*windFrames));
  }

  function edgePieces(edge,upper,lamps,start,end) {
    const random=rng(upper?33617:53321),placed=[],last=new Map();
    const offset=()=>Math.floor(random()*6)-3;
    function place(group,x,dy) {
      const pieces=art[group],first=Math.floor(random()*pieces.length);
      for(let i=0;i<pieces.length;i++) {
        const kind=(first+i)%pieces.length,piece=pieces[kind], [w,h,sx,sy]=piece;
        const left=Math.round(x-w/2),right=left+w;
        if(x-(last.get(piece)??-Infinity)<80||left<start||right>end)continue;
        const stone=group==='long'||group==='round'||group==='small';
        if(stone&&group!=='small'&&lamps.some(lamp=>left<lamp+9&&right>lamp-9))continue;
        const height=upper?h:Math.max(3,Math.round(h*.78));
        const top=upper?edge+Math.min(0,dy)-height:edge+Math.max(group==='grass'?-2:0,dy);
        last.set(piece,x);
        placed.push({left,top,w,h,height,sx,sy,stone,flip:random()<.5,flowers:group==='flowers',
          grass:group==='grass',kind:group==='grass'?kind:-1});
        return w;
      }
      return 0;
    }
    let cursor=start,flowers=start+38,leaves=start+69;
    while(cursor<end) {
      const round=random()<.47,majorX=cursor+(round?13:18);
      const large=place(round?'round':'long',majorX,offset());
      if(!large)place('grass',cursor+12,offset());
      const rim=majorX+large/2,small=place('small',rim+6,offset());
      if(random()<.24)place('small',rim+small+8,offset());
      const grassX=rim+small+7;
      if(random()<(upper?.90:.57))place('grass',grassX,offset());
      if(cursor>=flowers){place('flowers',rim+5,offset());flowers=cursor+60+Math.floor(random()*61)}
      if(cursor>=leaves){place('leaves',rim+2,0);leaves=cursor+60+Math.floor(random()*61)}
      cursor=Math.max(cursor+34,grassX+Math.floor(6+random()*12));
    }
    if(placed.length&&end-Math.max(...placed.map(p=>p.left+p.w))>18) {
      place('small',end-8,0);
      place('grass',end-12,0);
    }
    return placed.sort((a,b)=>a.top+a.height-b.top-b.height);
  }

  function paint(base,x,y,road,props,start,end) {
    const {width,height}=base;
    if(!sheet||x>=end||x+width<=start)return base;
    const north=road.y-road.half,south=road.y+road.half;
    const hitsNorth=y<north+3&&y+height>north-20;
    const hitsSouth=y<south+21&&y+height>south-2;
    if(!hitsNorth&&!hitsSouth)return base;
    if(!layouts.has(road)) {
      const lamps=props.filter(p=>p.type==='lamp'&&p.y===north-11).map(p=>p.x);
      layouts.set(road,[edgePieces(north,true,lamps,start,end),edgePieces(south,false,[],start,end)]);
    }
    const [upper,lower]=layouts.get(road);
    const tile=surface(width*2,height*2);
    tile.scale(2,2);
    tile.drawImage(base,0,0);
    tile.translate(-x,-y);
    function draw(pieces,shade) {
      const visible=pieces.filter(p=>p.left<x+width&&p.left+p.w>x);
      if(shade) {
        tile.fillStyle='#251b1755';
        for(const p of visible)if(p.stone)tile.fillRect(p.left+1,p.top+p.height-1,p.w-2,3);
      }
      for(const {left,top,w,h,height,sx,sy,flip,flowers,grass} of visible) {
        if(wind&&grass)continue;
        tile.save();
        if(!flowers)tile.filter='brightness(.88) saturate(.86)';
        if(flip){tile.translate(2*left+w,0);tile.scale(-1,1)}
        tile.drawImage(sheet,sx,sy,w*2,h*2,left,top,w,height);
        tile.restore();
      }
    }
    if(hitsNorth)draw(upper,true);
    if(hitsSouth)draw(lower,false);
    return tile.canvas;
  }

  // Ground pieces are cached, so the tufts are drawn live or they would freeze.
  function draw(g,place,cx,cy,W,H,t) {
    if(!wind||!sheet)return;
    const road=place.siege?.roads?.find(r=>r.id==='middle')||place.siege?.roads?.[0];
    if(!road||!layouts.has(road))return;
    const [upper,lower]=layouts.get(road);
    g.save();
    g.filter='brightness(.88) saturate(.86)';
    for(const pieces of [upper,lower])for(const p of pieces) {
      if(!p.grass||p.left>cx+W+20||p.left+p.w<cx-20||p.top>cy+H+20||p.top+p.height<cy-20)continue;
      const sy=p.height/p.h,[ox,oy]=pad[p.kind];
      g.drawImage(wind,windFrame(p,t)*windCell,p.kind*windCell,windCell,windCell,
        p.left-ox/2,p.top-oy/2*sy,windCell/2,windCell/2*sy);
    }
    g.restore();
  }

  VK.roadCurbs={load,loadWind,paint,draw,get revision(){return revision}};
})();
