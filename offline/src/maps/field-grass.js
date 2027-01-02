// Field grass for Ba Cửa. Middle-road banks, full lane, about 30% cover.
(() => {
  const cell=48,windCell=64,windFrames=8,scale=.5,kinds=['short','medium','tall','windswept','shadow','sunlit'];
  // Packed 48×48 cells: width, height, and the clump's place inside the cell.
  const clumps=[
    [[30,15,9,33],[30,15,9,33],[36,20,6,28]],
    [[33,28,7,20],[37,32,5,16],[38,31,5,17]],
    [[36,43,6,5],[38,42,5,6],[41,48,3,0]],
    [[34,30,7,18],[39,24,4,24],[37,29,5,19]],
    [[38,28,5,20],[36,26,6,22],[34,30,7,18]],
    [[30,25,9,23],[30,22,9,26],[29,18,9,30]]
  ];
  // Padded 64×64 wind cells: width, height, left, top of the rest clump.
  const pads=[
    [30,15,32,49],[30,15,32,49],[36,20,26,44],
    [33,28,29,36],[37,32,25,32],[38,31,24,33],
    [36,43,26,21],[38,42,24,22],[41,48,21,16],
    [34,30,28,34],[39,24,23,40],[37,29,25,35],
    [38,28,24,36],[36,26,26,38],[34,30,28,34],
    [30,25,32,39],[30,22,32,42],[29,18,33,46]
  ];
  const banks=[{left:620,right:4720,top:400,bottom:670},{left:620,right:4720,top:830,bottom:1100}];
  let sheet,wind,placed,revision=0;
  const trees=new Set(['pine','cedar','bamboo','willow','bloom']);
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function load(url) {
    const image=new Image();
    image.onload=()=>{
      if(image.naturalWidth!==cell*3||image.naturalHeight!==cell*6)return;
      sheet=image;
      revision++;
    };
    image.src=url;
  }
  function loadWind(url) {
    const image=new Image();
    image.onload=()=>{
      if(image.naturalWidth!==windCell*windFrames||image.naturalHeight!==windCell*18)return;
      wind=image;
      revision++;
    };
    image.src=url;
  }
  function windFrame(p,t) {
    if(VK.heavenly?.bend?.(p.x))return windFrames-1;
    if(calm())return 0;
    const period=7.5,gust=1.85;
    const phase=((t+(p.x+p.y)*.007)%period+period)%period;
    if(phase<gust)return Math.min(windFrames-1,Math.floor(phase/gust*windFrames));
    return Math.min(windFrames-1,Math.floor(((phase-gust)%2)/2*windFrames));
  }
  function hash(x,y,k=0) {
    let h=Math.imul(x,0x27d4eb2d)^Math.imul(y+k*7919,0x165667b1);
    h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);
    return ((h^h>>>16)>>>0)/4294967296;
  }
  function onRoad(place,x,y) {
    if(x>=105&&x<=620&&y>=530&&y<=1010)return true;
    return (place.siege?.roads||[]).some(road=>x>=620&&x<=4720&&Math.abs(y-road.y)<=road.half);
  }
  function roadGap(place,x,y) {
    let gap=1e9;
    for(const road of place.siege?.roads||[]) {
      if(x<620||x>4720)continue;
      gap=Math.min(gap,Math.abs(y-road.y)-road.half);
    }
    return gap;
  }
  function near(props,x,y,test,range) {
    return props.some(p=>test(p)&&Math.hypot(p.x-x,p.y-y)<range);
  }
  function kindAt(place,x,y) {
    const props=place.props||[];
    const gap=roadGap(place,x,y);
    if(gap>=0&&gap<20)return 0;
    if(near(props,x,y,p=>trees.has(p.type),42)||near(props,x,y,p=>p.type==='rock',22))return 4;
    if(near(props,x,y,p=>p.type==='lamp',60))return 5;
    const woods=props.filter(p=>trees.has(p.type)&&Math.hypot(p.x-x,p.y-y)<80).length;
    if(woods>=2)return 2;
    if(!near(props,x,y,p=>trees.has(p.type),120))return hash(x,y,9)>.82?5:3;
    return 1;
  }
  function build(place) {
    const keep=.34,step=16;
    const out=[];
    for(const bank of banks) {
      let last=null;
      for(let gy=bank.top;gy<bank.bottom;gy+=step)for(let gx=bank.left;gx<bank.right;gx+=step) {
        const x=Math.round(gx+hash(gx,gy,1)*step),y=Math.round(gy+hash(gx,gy,2)*step);
        if(hash(gx,gy,3)>keep||onRoad(place,x,y))continue;
        let kind=kindAt(place,x,y);
        if(last&&Math.hypot(last.x-x,last.y-y)<28&&hash(gx,gy,4)<.45)kind=last.kind;
        let index=Math.floor(hash(gx,gy,5)*3);
        if(last&&last.kind===kind&&last.index===index&&Math.hypot(last.x-x,last.y-y)<26)index=(index+1)%3;
        const [pw,ph]=clumps[kind][index],w=pw*scale,h=ph*scale;
        if(onRoad(place,x-w/2,y)||onRoad(place,x+w/2,y)||onRoad(place,x,y-h))continue;
        if(x<bank.left||x>bank.right||y<bank.top||y>bank.bottom)continue;
        const clump={x,y,w,h,kind,index};
        out.push(clump);
        last=clump;
      }
    }
    return out.sort((a,b)=>a.y-b.y);
  }
  function draw(g,place,cx,cy,W,H,t=0) {
    if(!sheet||place.id!=='gates')return;
    placed??=build(place);
    for(const p of placed) {
      if(p.x+p.w/2<cx-8||p.x-p.w/2>cx+W+8||p.y<cy-8||p.y-p.h>cy+H+8)continue;
      if(wind) {
        const row=p.kind*3+p.index,[pw,,ox]=pads[row];
        g.drawImage(wind,windFrame(p,t)*windCell,row*windCell,windCell,windCell,
          p.x-(ox+pw/2)*scale,p.y-windCell*scale,windCell*scale,windCell*scale);
      } else g.drawImage(sheet,p.index*cell,p.kind*cell,cell,cell,p.x-cell*scale/2,p.y-cell*scale,cell*scale,cell*scale);
    }
  }
  VK.fieldGrass={load,loadWind,draw,get revision(){return revision}};
})();
