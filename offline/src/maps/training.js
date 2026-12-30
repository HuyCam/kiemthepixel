// Sân Luyện, the dev-only training ground: a road across the top, an open yard below.
(() => {
  const {makeMap,rng,clamp}=VK;
  const bounds={left:0,right:1600,top:0,bottom:700};
  const road={top:60,bottom:380},hall={x:104,y:222,r:98},line=300;
  // The small Hall raiders strike at: its solid ground, and one road of eight tracks that end at its east side.
  const siege={hall:{x:hall.x,y:hall.y,rx:52,ry:15,hp:1500},waves:0,
    roads:[{id:'road',name:['Đường Tập','Training road'],y:220,entry:{x:1580,y:220},posts:[600,1100],
      track(k){const o=(k-3.5)*40;return [[1580,220+o],[330,220+o],[hall.x+66,hall.y+o*.25]]}}]};
  const left=-480,top=-480,width=2560,height=1660;
  const zones={hall:['Sảnh Nhỏ','Small Hall'],road:['Đường Tập','Training road'],yard:['Sân Trống','Open yard']};
  const zone=(x,y)=>Math.hypot(x-hall.x,y-hall.y)<=hall.r?'hall':y<road.bottom?'road':'yard';

  // Its own random stream, so the ferry's world is left exactly as it was.
  const seeds=rng(5519),props=[];
  function add(type,x,y,w=0,h=w) {
    props.push({type,x,y,w,h,variant:0,seed:Math.floor(seeds()*65536)});
  }
  // Apart from the small Hall, the only things that block stand on the upper verge, outside road and yard.
  props.push({type:'hall',x:hall.x,y:hall.y+11,w:48,h:23,scale:.85,variant:0,seed:4});
  for(const [x,y] of [[34,34],[206,30],[1394,32],[1566,30]])add('lamp',x,y,4,3);
  for(let i=0;i<6;i++){add('wall',56+i*17,30,8,5);add('wall',1420+i*17,26,8,5)}
  for(const [x,y] of [[520,28],[905,34],[1250,26]])add('rock',x,y,11,6);
  // Beyond the edge: a gate and tents where raiders come in, a stall behind the Hall, and woods.
  add('gate',1648,236);add('tent',1676,96);add('tent',1684,352);add('fire',1650,150);add('fire',1652,330);
  add('stall',-84,206);add('sign',-22,300);add('light',-14,150);add('light',-14,292);
  for(let i=0;i<300;i++) {
    const x=Math.round(left+40+seeds()*(width-80)),y=Math.round(top+60+seeds()*(height-80));
    // Kept well clear of the edge, so canopies never hang over the ground in use.
    if(x>-60&&x<1660&&y>-30&&y<790||x>1590&&x<1760&&y>40&&y<420||x>-160&&x<20&&y>100&&y<320)continue;
    add(['pine','pine','cedar','bamboo','willow','bush','rock'][i%7],x,y);
  }
  // A closer row of trees and stones marks the boundary.
  for(let x=20;x<1600;x+=58) {
    add(['pine','cedar','bamboo'][(x/58|0)%3],x+Math.round(seeds()*16),-34-Math.round(seeds()*18));
    add(x%116<58?'rock':'bush',x+Math.round(seeds()*20),718+Math.round(seeds()*10));
  }
  props.sort((a,b)=>a.y-b.y);

  const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001',
    '111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
  const frac=t=>t-Math.floor(t);
  function ground() {
    const g=VK.surface(width,height),seed=rng(917);
    const field=Float32Array.from({length:65536},()=>seed()-.5);
    const noise=(x,y)=>field[(x&255)+((y&255)<<8)];
    function soft(x,y) {
      const a=Math.floor(x),b=Math.floor(y),u=frac(x),v=frac(y);
      return (noise(a,b)*(1-u)+noise(a+1,b)*u)*(1-v)+(noise(a,b+1)*(1-u)+noise(a+1,b+1)*u)*v;
    }
    const base=g.createImageData(width,height),rgba=base.data;
    // Paved pads: the small Hall's court, the supply pad and the raiders' threshold.
    const paved=(x,y)=>Math.max(
      hall.r-Math.hypot(x-hall.x,y-hall.y),
      Math.min(x-36,176-x,y-72,140-y),
      Math.min(x-1516,1600-x,y-road.top-6,road.bottom-6-y));
    let n=0;
    for(let y=top;y<top+height;y++) {
      const v=((y%12)+12)%12,ty=Math.floor(y/12);
      for(let x=left;x<left+width;x++) {
        const fine=noise(x,y),rnd=seed();
        const grain=soft(x/33+80,y/25+80)*.58+soft(x/7+80,y/5+80)*.32+fine*.1;
        const wear=soft(x/27+90,y/21+90)*13+soft(x/5+90,y/5+90)*4+fine*1.7;
        const out=Math.max(bounds.left-x,x-bounds.right,bounds.top-y,y-bounds.bottom);
        // The road runs on past the entry, into the raiders' country.
        const lane=Math.max(road.top-y,y-road.bottom,6-x)+wear;
        let f=grain*24+fine*5,r,h,b;
        if(rnd<.014)f+=fine<0?-18:25;
        const stone=paved(x,y)+grain*9-noise(Math.floor((x+960)/13),ty)*8;
        if(stone>0) {
          const u=(((x+960)%13)+13)%13;
          if(!u||!v||(u<2||u>11)&&(v<2||v>10)) {
            r=58+f;h=60+f;b=37+f;
            if(rnd<.27){r+=16;h+=19;b+=4}
          } else {
            f+=noise(Math.floor((x+960)/13),ty)*13+(u===1||v===1?7:u===12||v===11?-11:0);
            if(rnd<.02)f-=15;
            r=106+f;h=108+f;b=98+f;
          }
        } else if(lane<0) {
          const edge=lane>-2?-17:0;
          if(rnd<.052)f+=fine<0?-22:28;
          // Wheel ruts keep the long road from reading as one flat field.
          const rut=Math.abs(y-160+soft(x/90,3)*9)<9||Math.abs(y-280+soft(x/90,9)*9)<9?-7:0;
          r=157+f+edge+rut;h=125+f+edge+rut;b=80+f*.87+edge+rut;
        } else {
          // The yard is trodden bare in patches, fading to grass before the kerb.
          const room=Math.min(y-road.bottom+40,bounds.bottom-y,x,bounds.right-x);
          const tread=soft(x/96+40,y/70+40)+soft(x/17,y/13)*.35+fine*.12-Math.max(0,70-room)/140;
          const bare=y>road.bottom&&tread>.1+rnd*.09;
          const shade=(lane<1.5?-9:0)+(out>0?-16-Math.min(14,out/12):0);
          if(bare){r=117+f+shade;h=102+f+shade;b=64+f*.85+shade}
          else{r=77+f+shade+(y>road.bottom?6:0);h=84+f+shade+(y>road.bottom?5:0);b=48+f*.84+shade}
        }
        rgba[n++]=r;rgba[n++]=h;rgba[n++]=b;rgba[n++]=255;
      }
    }
    g.putImageData(base,0,0);
    g.translate(-left,-top);
    const {box,line:stroke,dot,oval,glow}=VK.pen(g);
    const rnd=rng(713);
    // Grass tufts off the road and gravel on it.
    for(let j=0;j<26000;j++) {
      const x=Math.floor(left+rnd()*width),y=Math.floor(top+rnd()*height);
      if(paved(x,y)>-3)continue;
      if(y>road.top-6&&y<road.bottom+6&&x>0) {
        if(j%3)continue;
        const s=1+rnd()*1.5;
        box(x,y,s,1,'#332a214d');box(x,y-1,s,1,'#ead7a436');
      } else if(rnd()<.6) {
        const a=rnd()<.5;
        for(let q=0;q<3;q++) {
          const u=x+q*2,h=Math.floor(rnd()*3);
          stroke(u,y,u+q-1,y-h,a?'#30361f97':'#44482998');
          dot(u+q-1,y-h-1,a?'#818557bc':'#96956262');
        }
      }
    }
    for(const {x,y,w,type} of props) {
      if(['pine','cedar','bamboo','willow','hall'].includes(type))glow(x+7,y+1,type==='hall'?46:type==='bamboo'?19:40,'#20162065');
      if(type==='hall')oval(x,y-1,w+3,5,'#1a16154f');
      else if(w||type==='tent')oval(x+1,y,(w||30)+3,3,'#1a16154f');
    }
    // Faded chalk: broken strokes with gaps, never a clean line.
    const chalk=(x,y,w,h)=>{
      for(let i=0;i<w;i+=2)for(let j=0;j<h;j+=2)if(rnd()<.72)box(x+i,y+j,2,2,rnd()<.3?'#e9e0bd5c':'#e9e0bd8c');
    };
    const outline=(x,y,w,h)=>{
      for(const [u,v,a,b] of [[x,y,w,2],[x,y+h-2,w,2],[x,y,2,h],[x+w-2,y,2,h]])chalk(u,v,a,b);
      // Stones set in at the corners.
      for(const u of [x,x+w-6])for(const v of [y,y+h-6]){box(u,v,6,6,'#3a3c25');box(u+1,v+1,4,4,'#9a9c88');box(u+1,v+1,4,1,'#c2c2ad')}
    };
    const number=(value,x,y)=>{
      const text=String(value);
      let u=x-(text.length*8-2)/2;
      for(const c of text) {
        for(let k=0;k<15;k++)if(digits[c][k]==='1') {
          const a=u+k%3*2,b=y+Math.floor(k/3)*2;
          box(a+1,b+1,2,2,'#3b2a1a99');box(a,b,2,2,'#efe6c2c4');
        }
        u+=8;
      }
    };
    // The starting line, laid in stone, and a mark every 50 units from it.
    for(let y=road.top+4;y<road.bottom-4;y+=9){box(line-3,y,6,8,'#3a3c25');box(line-2,y+1,4,6,'#c4c2aa');box(line-2,y+1,4,1,'#e8e4ca')}
    number(0,line+14,road.top+28);
    for(let d=50;line+d<=1500;d+=50) {
      const x=line+d,long=d%150===0,size=long?30:12;
      chalk(x-1,road.top+8,2,size);chalk(x-1,road.bottom-8-size,2,size);
      if(long) {
        for(let y=road.top+52;y<road.bottom-44;y+=18)chalk(x-1,y,2,5);
        number(d,x,road.top+44);
      }
    }
    // Slots: a sill for the gate and a square where troops would stand.
    for(let y=road.top+66;y<road.bottom-24;y+=14){box(380,y,16,12,'#3a3c2599');box(382,y+2,12,8,'#8f8f7c99');box(382,y+2,12,1,'#c2c2ad99')}
    outline(416,162,88,120);
    // Items lie on the supply pad; a ring of inlaid stones shows where the small Hall heals.
    outline(46,80,120,52);
    for(let k=0;k<64;k++) {
      const a=k*Math.PI/32,x=hall.x+Math.cos(a)*(hall.r-9),y=hall.y+Math.sin(a)*(hall.r-9);
      box(x-2,y-2,5,4,'#3a3c25');box(x-1,y-2,3,2,k%2?'#c29a5a':'#a9a891');
    }
    // Where raiders come in: a chalk line and a faded red wash.
    chalk(1512,road.top+10,2,road.bottom-road.top-20);
    for(let k=0;k<5;k++){const y=road.top+56+k*52;stroke(1568,y,1548,y+10,'#8a3a2c99',3);stroke(1548,y+10,1568,y+20,'#8a3a2c99',3)}
    // A stone kerb exactly on the edge of the ground in use.
    const kerb=(x,y)=>{
      const w=9+Math.floor(rnd()*6),shade=rnd()<.5;
      box(x,y,w,8,'#241f1a');box(x+1,y+1,w-2,5,shade?'#746c5c':'#665f52');box(x+1,y+1,w-2,1,'#a49a85');
      return w+1;
    };
    for(const y of [-8,bounds.bottom])for(let x=-8;x<bounds.right;)x+=kerb(x,y);
    for(const x of [-10,bounds.right])for(let y=0;y<bounds.bottom;y+=10)
      // Open where the road leaves through the entry.
      if(!(x>0&&y>road.top&&y<road.bottom-6))kerb(x,clamp(y,0,bounds.bottom-8));
    return g.canvas;
  }

  VK.maps.training=makeMap({id:'training',bounds,start:{x:272,y:222},props,spawns:[],npcs:[],zones,zone,
    free:true,quests:false,peaceful:()=>false,heals:(x,y)=>Math.hypot(x-hall.x,y-hall.y)<=hall.r,siege,
    left,top,ground});
})();
