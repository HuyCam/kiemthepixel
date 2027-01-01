// Ba Cửa, the three roads: raiders enter on the right and march left to the Clan Hall. The upper
// and lower roads turn toward it inside the courtyard. Which entries are open is up to the siege.
(() => {
  const {makeMap,rng,clamp}=VK;
  const bounds={left:0,right:4800,top:0,bottom:1500};
  const court={left:105,right:620,top:90,bottom:1410},half=80,end=4720;
  // The Hall's ground: raiders strike its edge, nobody walks through it.
  const hall={x:355,y:750,rx:116,ry:29,hp:5000};
  const across=y=>y<=500?Math.abs(y-250)<=half:y<1000?Math.abs(y-750)<=half:Math.abs(y-1250)<=half;
  const land=(x,y)=>x>=court.left&&(x<=court.right&&y>=court.top&&y<=court.bottom||x<=end&&across(y));
  // Eight tracks, 20 apart. Each is a line of points from the entry to a place at the Hall's edge,
  // drawn so that tracks of one road never cross: the upper road ends at the Hall's west side, the
  // middle one at its east side and the lower one at its front, where nobody is hidden by the roof.
  // The places stay close enough to the edge for a blow of 32 to reach it.
  const offset=k=>(k-3.5)*half/4;
  const east=4650;
  // Where the defender may build, from the Hall outward.
  const posts=[1000,1700,2400];
  const roads=[
    {id:'upper',name:['Đường trên','Upper road'],y:250,entry:{x:east,y:250},posts,half,
      track(k){const o=offset(k),x=172+o*.3,y=750-o*.34;return [[east,250+o],[x,250+o],[x,y],[hall.x-hall.rx-14,y]]}},
    {id:'middle',name:['Đường giữa','Middle road'],y:750,entry:{x:east,y:750},posts,half,
      track(k){const o=offset(k);return [[east,750+o],[610,750+o],[hall.x+hall.rx+14,750+o*.34]]}},
    {id:'lower',name:['Đường dưới','Lower road'],y:1250,entry:{x:east,y:1250},posts,half,
      track(k){const o=offset(k),x=355-o*.7;return [[east,1250+o],[x,1250+o],[x,hall.y+hall.ry+16]]}}
  ];
  const zones={hall:['Đại Đường','Clan Hall'],court:['Sân Trước','Courtyard'],
    upper:roads[0].name,middle:roads[1].name,lower:roads[2].name};
  const nearHall=(x,y)=>Math.hypot(x-hall.x,y-hall.y)<=230;
  const zone=(x,y)=>nearHall(x,y)?'hall':x<=court.right?'court':['upper','middle','lower'][y<500?0:y<1000?1:2];
  // Noise from the place alone: the same spot looks the same in whatever piece it is painted.
  let field;
  const lattice=()=>{const seed=rng(917);return field=Float32Array.from({length:65536},()=>seed()-.5)};
  function soft(x,y) {
    const f=field||lattice(),a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    const i=a&255,j=a+1&255,m=(b&255)<<8,n=(b+1&255)<<8;
    return (f[i+m]*(1-u)+f[j+m]*u)*(1-v)+(f[i+n]*(1-u)+f[j+n]*u)*v;
  }
  // 0..1 for a whole-number place; `k` gives further numbers for the same one.
  const pick=(x,y,k=0)=>scatter(x,y,k)/4294967296;
  function scatter(x,y,k) {
    let h=Math.imul(x,0x27d4eb2d)^Math.imul(y+k*7919,0x165667b1);
    h=Math.imul(h^h>>>15,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35);
    return (h^h>>>16)>>>0;
  }
  const middle=y=>y<=500?250:y<1000?750:1250;
  // How far inside the ground in use a place lies; below zero is outside. Beyond the entries the
  // roads run on into the raiders' country.
  const inside=(x,y)=>Math.max(
    Math.min(half-Math.abs(y-middle(y)),x-court.left),
    Math.min(x-court.left,court.right-x,y-court.top,court.bottom-y));

  // `scale` enlarges the picture; w and h are the footprint, whose front edge is at y.
  const props=[{type:'hall',x:355,y:775,w:112,h:50,scale:1.8,variant:0,seed:4}];
  // Everything else stands on the strips and margins and blocks nothing. Its picture, [height,
  // half width] at its largest, stays clear of roads, kerbs and the wall.
  const tall={pine:[77,53],cedar:[70,23],bamboo:[63,26],willow:[99,44],bloom:[91,51],bush:[20,14],rock:[28,18],
    tent:[67,38],fire:[34,20],lamp:[50,14],stall:[60,37],forge:[65,40],well:[45,23],cart:[36,25],tea:[28,20]};
  const kept=[[84,68,642,1432],...[250,750,1250].map(y=>[court.right,y-half-9,1e4,y+half+9])];
  const clear=(type,x,y)=>{
    const [h,w]=tall[type];
    return !kept.some(([l,t,r,b])=>x+w>l&&x-w<r&&y>t&&y-h<b);
  };
  const seeds=rng(7741);
  const add=(type,x,y)=>{
    const seed=Math.floor(seeds()*65536);
    if(!clear(type,x,y))return false;
    props.push({type,x,y,w:0,h:0,variant:0,seed});
    return true;
  };
  const left=-480,top=-480,size={w:480,h:410,cols:12,rows:6};
  // The clan's quarters behind the wall.
  add('stall',30,640);add('forge',34,930);add('well',50,770);add('cart',44,1040);add('tea',48,520);
  // Lamps on the bank above each road, and at the ends of the strips.
  for(const y of [250,750,1250])for(let x=820;x<4600;x+=630)add('lamp',x+(y===750?315:0),y-half-11);
  for(const y of [505,1005])add('lamp',664,y);
  // The raiders' camps.
  for(const y of [500,1000]) {
    add('tent',4800,y+24);add('tent',4914,y+66);add('fire',4846,y+72);add('tent',5010,y+30);add('cart',4742,y+66);
  }
  for(const [x,y] of [[4790,64],[4930,40],[4800,1512],[4940,1536]])add('tent',x,y);
  add('fire',4862,60);add('fire',4866,1500);
  // Woods in groves with clearings between; what grows where also comes from the place.
  for(let i=0;i<3700;i++) {
    const x=Math.round(left+20+seeds()*(size.w*size.cols-40)),y=Math.round(-300+seeds()*2180);
    const far=x<-60||y<-60||y>1590,strip=y>410&&y<1090&&x>620;
    const wood=soft(x/150+20,y/110+20)+(far?.3:strip?.08:.04),kind=soft(x/260+70,y/200+70);
    const camp=x>4690&&x<5080&&y>-20&&y<1560;
    const low=i%4===3||wood<0;
    if(camp||wood<(low?-.22:0))continue;
    const type=low?['rock','bush','bush'][i%3]:kind>.12?'bamboo':kind<-.17?['willow','cedar'][i&1]:i%5===0?'cedar':'pine';
    const gap=type==='bamboo'?22:low?30:38;
    if(props.some(p=>Math.abs(p.x-x)<gap&&Math.abs(p.y-y)<gap*.5))continue;
    add(type,x,y);
  }
  for(const [x,y] of [[-20,420],[10,1180],[-30,250]])add('bloom',x,y);
  // Grand pines and willows replace the old ones. Other scenery stays where the loop put it.
  const windBox={
    pine:[{left:78,right:54,h:102},{left:67,right:65,h:91}],
    willow:[{left:88,right:46,h:102},{left:76,right:56,h:103}]
  };
  const oldTrees=props.filter(p=>p.type==='pine'||p.type==='willow');
  for(let i=props.length-1;i>=0;i--)if(props[i].type==='pine'||props[i].type==='willow')props.splice(i,1);
  const lamps=props.filter(p=>p.type==='lamp');
  const hits=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  const fits=(type,kind,x,y)=>{
    const e=windBox[type][kind],r=[x-e.left,y-e.h,x+e.right,y+2];
    if(hits(r,[84,68,642,1432]))return false;
    for(const cy of [250,750,1250])if(hits(r,[court.right,cy-half-9,1e4,cy+half+9]))return false;
    return !lamps.some(lamp=>hits(r,[lamp.x-16,lamp.y-52,lamp.x+16,lamp.y+4]));
  };
  const plant=(type,kind,x,y,gap=90)=>{
    x=Math.round(x);y=Math.round(y);
    if(!fits(type,kind,x,y))return false;
    if(props.some(p=>p.wind!=null&&Math.abs(p.x-x)<gap&&Math.abs(p.y-y)<gap*.55))return false;
    props.push({type,x,y,w:0,h:0,variant:0,seed:scatter(x,y,kind+3)&65535,wind:kind});
    return true;
  };
  for(const cy of [250,750,1250])for(const bank of [-1,1]) {
    let x=700+Math.floor(pick(cy,bank,11)*40);
    while(x<4580) {
      const type=pick(Math.round(x),cy,20+bank)<.46?'willow':'pine';
      const kind=pick(Math.round(x),cy,30+bank)<.5?0:1;
      const y=bank<0?cy-half-72:cy+half+16+windBox[type][kind].h;
      if(!plant(type,kind,x,y,120))plant(type,kind,x+24,y,120);
      x+=180+Math.floor(pick(Math.round(x),cy,40+bank)*81);
    }
  }
  for(const p of oldTrees) {
    if(p.x<640||[250,750,1250].some(cy=>Math.abs(p.y-cy)<230))continue;
    plant(p.type,p.seed%2,p.x,p.y,78);
  }
  for(const [type,kind,x,y] of [['pine',0,980,120],['pine',1,2100,980],['willow',0,1600,430],['willow',1,2800,1400]])
    plant(type,kind,x,y,80);
  props.sort((a,b)=>a.y-b.y);

  // Courtyard art is separate from the combat props and unit lists.
  const courtyard=[
    {type:'emblem',x:548,y:793.5},
    {type:'caped-guard',x:262,y:803},{type:'caped-guard',x:448,y:803},
    {type:'drum',x:141,y:869},{type:'weapon-rack',x:201,y:882},{type:'crates',x:254,y:871},
    {type:'twisted-pine',x:50,y:685},{type:'red-maple',x:52,y:845},{type:'red-maple',x:49,y:997}
  ];
  for(const y of [655,904])[
    ['banner',431],['guard',457],['guard',505],['lantern',531],
    ['guard',580],['banner',607]
  ].forEach(([type,x])=>courtyard.push({type,x,y}));

  // The ground is painted in pieces, only where the camera comes. Everything goes straight into
  // the pixels, and whatever crosses an edge is painted by both pieces.
  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const ink=Object.fromEntries(Object.entries({line:'#241f1a',stone:'#746c5c',stone2:'#665f52',light:'#a49a85',face:'#474034',
    maple:'#ad5c39',moss:'#555d34',moss2:'#3e4825',brick:'#81777e',brick2:'#6c646e',edge:'#a69899',tile:'#36565c',shine:'#668984',cap:'#242b3c',wall:'#3b2f3c',
    blade:'#30361f',blade2:'#444829',tip:'#818557',tip2:'#969562',grit:'#332a21',sand:'#ead7a4',leaf:'#8a6a3a',petal:'#d9cf9c',bloom:'#b9808c',
    seam:'#3a3c25',slab:'#c4c2aa',bronze:'#c29a5a',grey:'#a9a891',red:'#8a3a2c',chalk:'#e9e0bd',shade:'#201620'}).map(([k,c])=>[k,rgb(c)]));

  // One row of pixels without its details: paving, road or grass.
  function row(px,n,x0,y,w,winds) {
    const v=((y%12)+12)%12,ty=Math.floor(y/12),cy=middle(y);
    const lane=half-Math.abs(y-cy),wind=winds[cy>500?cy>1000?2:1:0];
    for(let x=x0;x<x0+w;x++) {
      const bits=scatter(x,y,0),fine=(bits>>>16)/65536-.5,rnd=(bits&65535)/65536;
      const grain=soft(x/33+80,y/25+80)*.58+soft(x/7+80,y/5+80)*.32+fine*.1;
      const e=x>court.right?lane:inside(x,y);
      let f=grain*24+fine*5,red,green,blue;
      if(rnd<.014)f+=fine<0?-18:25;
      // Paving: the courtyard, breaking up where the roads leave it, and a threshold at each entry.
      let pave=-99;
      const tx=Math.floor((x+960)/13);
      if(e>0&&(x<720||x>4560)) {
        const old=soft(x/62+30,y/48+30),d=Math.sqrt((x-hall.x)**2+(y-hall.y)**2);
        pave=(x<720?Math.min(640-x,40):Math.min(x-4612,4722-x))
          -Math.max(0,old-.2+fine*.03)*260*(x<720?clamp(d/200-1,0,1):0)
          +grain*9-(pick(tx,ty)-.5)*(x<720?30:14);
      }
      if(pave>0&&x<720) {
        const r=Math.floor(y/24),offset=r%2?12:0;
        const c=Math.floor((x+offset)/24),u=x+offset-c*24,v=y-r*24;
        const seam=u===0||v===0,fit=pick(c,r,42);
        const tone=f*.6+(fit-.5)*22;
        red=(seam?138:174)+tone;green=(seam?112:145)+tone;blue=(seam?103:128)+tone;
        if(seam&&pick(c,r,43)>.8&&rnd>.48){red-=23;green-=12;blue-=26}
        if((v===1||u===1)&&!seam){red+=9;green+=7;blue+=6}
      } else if(pave>0) {
        const u=(((x+960)%13)+13)%13;
        // Paler slabs: the terrace under the Hall and the ways that lead to it.
        const terrace=x>=212&&x<498&&y>=648&&y<816||Math.abs(x-354.5)<26&&y>120&&y<1380||x>498&&x<592&&y>=720&&y<780;
        if(!u||!v||(u<2||u>11)&&(v<2||v>10)) {
          red=58+f;green=60+f;blue=37+f;
          if(rnd<.27){red+=16;green+=19;blue+=4}
        } else {
          f+=(pick(tx,ty,2)-.5)*13+(u===1||v===1?7:u===12||v===11?-11:0)+(terrace?13:0);
          if(rnd<.02)f-=15;
          red=106+f+(terrace?5:0);green=108+f;blue=98+f-(terrace?4:0);
        }
      } else if(e>14||e>0&&e>soft(x/27+90,y/21+90)*17+soft(x/5+90,y/5+90)*6+1+fine*2) {
        if(rnd<.052)f+=fine<0?-22:28;
        let tone=soft(x/140+10,y/60+10)*13-Math.max(0,26-e)*.35;
        // Two pairs of wheel ruts, a dark groove with a pale lip, fading in the courtyard.
        if(x>560) {
          const d=y-cy-wind[x-x0];
          for(const o of [-37,-24,23,36]) {
            const k=Math.abs(d-o);
            if(k<3.5)tone-=k<2?15:8;
            else if(d-o>0&&k<5.5)tone+=6;
          }
        }
        if(e<9)tone-=5;
        // Bare earth where the paving is lost is older and duller than the roads.
        const worn=clamp((600-x)/60,0,1);
        red=157+f+tone-worn*34;green=125+f+tone-worn*18;blue=80+f*.87+tone-worn*5;
      } else {
        // Grass, darker under the kerb and in the woods, with bare earth here and there.
        const out=-e,deep=out>0?-Math.min(11,out/11)-Math.max(0,11-out*.6):4;
        const tread=soft(x/70+140,y/46+140)+soft(x/13,y/9)*.3;
        const camp=x>4700&&y>-60&&y<1600?clamp((x-4700)/50,0,1)*clamp((y+60)/70,0,1)*clamp((1600-y)/70,0,1)*clamp((5120-x)/90,0,1):0;
        if(tread>.31-camp*.42+rnd*.07) {
          red=112+f+deep;green=97+f+deep;blue=61+f*.85+deep;
        } else {
          const hue=soft(x/50+200,y/40+200)*12;
          red=77+f+deep+hue;green=84+f+deep;blue=48+f*.84+deep-hue*.4;
        }
      }
      px[n++]=red;px[n++]=green;px[n++]=blue;px[n++]=255;
    }
  }

  function paint(c,r) {
    const {w,h}=size,x0=left+c*w,y0=top+r*h;
    const curbs=VK.roadCurbs?.revision&&VK.roadCurbs;
    const g=VK.surface(w,h),base=g.createImageData(w,h),px=base.data;
    const winds=[1,2,3].map(k=>Float32Array.from({length:w},(_,i)=>Math.sin((i+x0)/(71+k*9)+k)*5+Math.sin((i+x0)/(29+k*3))*1.6));
    for(let j=0;j<h;j++)row(px,j*w*4,x0,y0+j,w,winds);

    function dot(x,y,c,a) {
      const i=((y-y0)*w+x-x0)*4;
      px[i]+=(c[0]-px[i])*a;px[i+1]+=(c[1]-px[i+1])*a;px[i+2]+=(c[2]-px[i+2])*a;
    }
    function box(x,y,u,v,c,a=1) {
      for(let j=Math.max(y,y0);j<Math.min(y+v,y0+h);j++)for(let i=Math.max(x,x0);i<Math.min(x+u,x0+w);i++)dot(i,j,c,a);
    }
    // Tufts and flowers off the road, gravel on it: at most one group in every square of 12.
    for(let j=Math.floor((y0-8)/12);j*12<y0+h+8;j++)for(let i=Math.floor((x0-8)/12);i*12<x0+w+8;i++) {
      const x=i*12+Math.floor(pick(i,j,3)*12),y=j*12+Math.floor(pick(i,j,4)*12),k=pick(i,j,5),e=inside(x,y);
      if(e>6) {
        if(x<650||k>.3)continue;
        const s=k<.1?2:1;
        box(x,y,s,1,ink.grit,.3);box(x,y-1,s,1,ink.sand,.21);
      } else if(k<.72&&(e<-9||e>0)) {
        const a=k<.36;
        for(let q=0;q<3;q++) {
          const u=x+q*2,t=Math.floor(pick(i,j,6+q)*3);
          box(u,y-t,1,t+1,a?ink.blade:ink.blade2,.6);box(u+q-1,y-t-1,1,1,a?ink.tip:ink.tip2,a?.74:.4);
        }
        if(e<-9&&k<.035)for(let q=0;q<4;q++)box(x+Math.floor(pick(i,j,9+q)*9),y-Math.floor(pick(i,j,13+q)*5),1,1,k<.02?ink.petal:ink.bloom,.9);
      } else if(e<-9&&k>.93)for(let q=0;q<4;q++)box(x+Math.floor(pick(i,j,9+q)*10),y+Math.floor(pick(i,j,13+q)*6),2,1,ink.leaf,.5);
    }
    // Shade under whatever stands here; the Hall's lies close along its front.
    for(const {type,x,y,scale} of props) {
      if(scale)continue;
      const rad=({pine:58,cedar:24,bamboo:22,willow:58,bloom:40,stall:36,forge:38,tent:36}[type]||12),v=rad*(rad<40?.6:.7);
      if(x+rad<x0||x-rad>x0+w||y+rad<y0||y-rad>y0+h)continue;
      for(let j=Math.max(y0,Math.ceil(y-v));j<Math.min(y0+h,y+v);j++)for(let i=Math.max(x0,x-rad);i<Math.min(x0+w,x+rad);i++) {
        const d=Math.sqrt(((i-x-3)/rad)**2+((j-y)/v)**2);
        if(d<1)dot(i,j,ink.shade,.5*(1-d));
      }
    }

    for(let j=0;j<16;j++)box(243+j,768+j,224-j*2,1,ink.shade,.5-j*.03);
    // Inlaid stones mark the healing area without competing with the Hall.
    for(let k=0;k<120;k++) {
      const a=k*Math.PI/60,x=Math.round(hall.x+Math.cos(a)*222),y=Math.round(hall.y+Math.sin(a)*222);
      box(x-3,y-2,6,4,ink.seam,.25);box(x-2,y-1,4,2,ink.slab,.65);
    }
    // Leaves drift in from the maples. World-coordinate seeds make the pieces agree.
    for(let j=0;j<28;j++){
      const x=104+Math.floor(pick(j,9,68)*110),y=770+Math.floor(pick(j,9,69)*235);
      box(x,y,2,1,ink.maple,.75);box(x+1,y-1,1,3,ink.maple,.63);
    }
    // Where raiders come in: a chalk line and faded red marks, then a sill at the end of the ground.
    if(x0+w>4500&&x0<4800)for(const cy of [250,750,1250]) {
      for(let y=cy-half+10;y<cy+half-10;y+=2)if(pick(4606,y)<.72)box(4606,y,2,2,ink.chalk,.5);
      for(let k=-2;k<=2;k++)for(let q=-10;q<=10;q++)box(4650+Math.abs(q)*2,cy+k*28+q,4,2,ink.red,.5);
      for(let y=cy-half;y<cy+half;y+=16){box(4720,y,7,16,ink.line);box(4721,y+1,5,14,pick(4720,y)<.5?ink.stone:ink.stone2);box(4721,y+1,1,14,ink.light)}
    }

    // Kerb stones exactly on the edge; one here and there is missing or overgrown. Those above a
    // road show their front, so the strips read as raised.
    const joint=i=>i*12+Math.floor(pick(i,77)*5);
    const from=Math.floor((x0-20)/12),to=Math.ceil((x0+w)/12);
    for(const cy of [250,750,1250])for(const [y,front] of [[cy-half-10,true],[cy+half,false]]) {
      if(curbs&&cy===roads[1].y)continue;
      if(y>y0+h||y+14<y0)continue;
      for(let i=from;i<=to;i++) {
        const x=joint(i),u=joint(i+1)-x-1,k=pick(i,y);
        if(x<634||x+u>4722)continue;
        if(front)box(x,y+10,u+1,3,ink.shade,.28);
        if(k<.07){box(x,y+2,u+1,7,ink.face,.6);box(x+2,y+4,3,2,ink.moss);continue}
        box(x,y,u+1,front?10:8,ink.line);
        box(x+1,y+1,u-1,front?5:5,k<.5?ink.stone:ink.stone2);box(x+1,y+1,u-1,1,ink.light);
        if(front)box(x+1,y+6,u-1,3,ink.face);
        if(k>.72){box(x+1,y+1,Math.floor(k*6),2,ink.moss);box(x+2,y+3,2,1,ink.moss2)}
      }
    }
    // The courtyard's wall, drawn as the wall prop is: one length of 17 with its front edge at y.
    const wall=(x,y)=>{
      if(x+9<x0||x-9>x0+w||y+3<y0||y-18>y0+h)return;
      box(x-9,y-13,17,14,ink.wall);
      for(let j=-3;j<=0;j++)for(let i=0;i<3;i++) {
        const u=x-9+i*6;
        box(u,y+j*3-2,5,2,pick(u,y+j)>.5?ink.brick:ink.brick2);box(u,y+j*3-2,4,1,ink.edge);
      }
      box(x-9,y-14,17,4,ink.cap);
      box(x-6,y-18,6,4,ink.brick);box(x-6,y-18,6,1,ink.edge);
      for(let i=-9;i<8;i+=3){box(x+i,y-14,2,3,ink.tile);box(x+i,y-14,2,1,ink.shine)}
      for(let j=0;j<8;j++)box(x-9+Math.floor(pick(x,y,20+j)*16),y-Math.floor(pick(x,y,30+j)*7),2,1,j%2?ink.moss:ink.moss2);
    };
    for(let x=95;x<=628;x+=17)wall(x,84);
    // Seen along its length it shows the tiled top alone, and its front only at the near end.
    const side=(x,t,b)=>{
      if(x+9<x0||x-9>x0+w)return;
      box(x+8,t,4,b-t,ink.shade,.3);
      box(x-9,t,17,b-t,ink.cap);
      for(let y=t;y<b;y+=5) {
        if(y+5<y0||y>y0+h)continue;
        const a=pick(x,y)>.5?ink.brick2:ink.tile;
        box(x-8,y,7,4,a);box(x-8,y,7,1,ink.shine);box(x+1,y,6,4,a);box(x+1,y,6,1,ink.edge);
        if(pick(x,y,1)<.16)box(x-7+Math.floor(pick(x,y,2)*9),y+1,3,2,ink.moss);
      }
      box(x-1,t,2,b-t,ink.wall);box(x-1,t,1,b-t,ink.edge,.5);
    };
    side(95,84,1418);
    for(const y of [396,896])side(630,y,y+194);
    for(const y of [593,1093])wall(630,y);
    for(let x=95;x<=628;x+=17)wall(x,1426);
    g.putImageData(base,0,0);
    return curbs?curbs.paint(g.canvas,x0,y0,roads[1],props,634,end):g.canvas;
  }

  // A small picture of the whole of `bounds`, for the mini-map and the overview: flat and clear,
  // since it is also shown only 300 points wide.
  function atlas() {
    const w=1200,h=375,g=VK.surface(w,h),base=g.createImageData(w,h),px=base.data;
    const green={pine:1,cedar:1,bamboo:1,willow:1,bloom:1};
    let n=0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
      const x=i*4+2,y=j*4+2,e=inside(x,y),f=(pick(i,j)-.5)*6+soft(i/9,j/9)*10;
      const stone=x<600&&e>0,c=Math.abs(e)<4?[52,46,34]:stone?[158,132,118]:e>0?x>4720?[122,100,68]:[172,139,91]:[62,72,42];
      px[n++]=c[0]+f;px[n++]=c[1]+f;px[n++]=c[2]+f;px[n++]=255;
    }
    for(const {type,x,y} of props) {
      if(!green[type])continue;
      const u=Math.round(x/4),v=Math.round(y/4)-5,r=type==='bamboo'||type==='cedar'?4:6;
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++) {
        const a=u+i,b=v+j;
        if(i*i+j*j>r*r||a<0||b<0||a>=w||b>=h||inside(a*4+2,b*4+2)>-5)continue;
        const k=(b*w+a)*4,l=i+j<-2?12:0;
        px[k]=34+l;px[k+1]=52+l;px[k+2]=34+l;
      }
    }
    g.putImageData(base,0,0);
    return g.canvas;
  }

  // The hero walks around these bases. Raiders, line of sight and building still use the main map.
  const baseSize={'guard':[2,5,6],'caped-guard':[2,5,6],lantern:[0,5,5],banner:[1,1,3]};
  const heroBases=courtyard.flatMap(({type,x,y})=>{
    const size=baseSize[type];
    if(!size)return [];
    const [offset,w,h]=size;
    return [{x:x+offset,y,w,h}];
  });
  const heroWalk=makeMap({bounds,land,props:[...props.filter(p=>p.w),...heroBases]});
  VK.maps.gates=makeMap({id:'gates',bounds,start:{x:540,y:780},props,courtyard,heroWalk,zones,zone,land,
    free:true,quests:false,wide:true,heals:nearHall,left,top,pieces:{...size,paint,get revision(){return VK.roadCurbs?.revision}},atlas,
    siege:{hall,roads,waves:10}});
})();
