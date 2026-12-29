// The same signed distances drive the riverbank art, road edges and collision map.
(() => {
  const {pen,surface,rng,river,shore,road,props,trail}=VK;
  const left=-960,top=-720,width=2600,height=1440;
  const frac=t=>t-Math.floor(t);
  function ground() {
    const g=surface(width,height),seed=rng(884);
    const field=Float32Array.from({length:65536},()=>seed()-.5);
    const noise=(x,y)=>field[(x&255)+((y&255)<<8)];
    function soft(x,y) {
      const a=Math.floor(x),b=Math.floor(y);
      return (noise(a,b)*(1-frac(x))+noise(a+1,b)*frac(x))*(1-frac(y))
        +(noise(a,b+1)*(1-frac(x))+noise(a+1,b+1)*frac(x))*frac(y);
    }
    const base=g.createImageData(width,height),rgba=base.data;
    const pathCenter=Float32Array.from({length:width},(_,i)=>trail(i+left));
    let n=0;
    for(let y=top;y<top+height;y++){
      const riverX=river(y),side=-36*Math.sin(y/72),up=920+28*Math.sin(y/46);
      const v=(y+720+6)%12,ty=Math.floor((y+6)/12);
      for(let x=left;x<left+width;x++){
        const wet=Math.abs(x-riverX)<70 || Math.abs(x+142)<105&&Math.abs(y-166)<85 ||
          Math.abs(x-680)<110 && Math.abs(y+246)<85;
        const water=wet?shore(x,y):80;
        const rnd=seed(),fine=noise(x,y);
        const grain=soft(x/33,y/25)*.58+soft(x/7,y/5)*.32+fine*.1;
        let r,b,h;
        if(water<0){
          const d=-water;
          let l=grain*10+fine*3;
          if(d<1.5){r=47;h=33;b=27}
          else if(d<6+grain*3) {
            l+=noise(Math.floor(x/5),Math.floor(y/3))*14;
            const edge=d>4.8+grain*3?-20:d<2.8?14:1;
            r=96+l+edge;h=62+l+edge*.84;b=47+l+edge*.68;
          } else if(d<8.5){r=24;h=40;b=37}
          else {
            l+=Math.min(12,(d-8)*.85);
            r=9+l*.45;h=53+l;b=54+l;
          }
        } else {
          const px=x+960+5,u=px%13,tx=Math.floor(px/13);
          const local=Math.abs(x+48)<160&&Math.abs(y)<160 || Math.abs(x-925)<130&&Math.abs(y+166)<122;
          let path=local?road(x,y):Math.min(Math.abs(y-pathCenter[x-left])-(x<270?30:21),
              Math.abs(x-side)-29,Math.abs(x-up)-23);
          const grove=x>275&&!(x>800&&y<-70);
          const dirt=grove||x< -238||y>120||y<-179;
          const pebble=noise(tx,ty);
          if(!dirt){
            // Step paving in entire blocks and leave isolated worn stones on the edge.
            path=path+grain*11-pebble*10;
          }else path=path+soft(x/27,y/21)*19+soft(x/5,y/5)*4+fine*1.7;
          let f=grain*24+fine*5;
          if(rnd<.014)f+=fine<0?-18:25;
          if(water<1.5) {r=61+f;h=57+f;b=31+f}
          else if(path<0&&dirt){
            const edge=path>-2?-17:0;
            if(rnd<.052)f+=fine<0?-22:28;
            r=157+f+edge;h=125+f+edge;b=80+f*.87+edge;
          }else if(path<0) {
            const corner=(u<2||u>11)&&(v<2||v>10);
            const edge=corner||!u||!v;
            if(edge){
              r=58+f;h=60+f;b=37+f;
              if(rnd<.27){r+=16;h+=19;b+=4}
            } else {
              f+=pebble*13+(u===1||v===1?7:u===12||v===11?-11:0);
              if(rnd<.02)f-=15;
              r=106+f;h=108+f;b=98+f;
            }
          }else{
            const bank=water<4?-8:0;
            const dry=grove?8:0;
            const shade=(path<1.5?-9:0)+bank;
            r=77+f+dry+shade;h=84+f+shade;b=48+f*.84+shade;
          }
        }
        rgba[n++]=r;rgba[n++]=h;rgba[n++]=b;rgba[n++]=255;
      }
    }
    g.putImageData(base,0,0);
    g.translate(-left,-top);
    const {box,line,dot,oval,glow}=pen(g);
    const rnd=rng(712);
    // Broken ripples, tiny grass blades and road gravel in small clusters.
    for(let j=0;j<42000;j++){
      const x=Math.floor(left+rnd()*width),y=Math.floor(top+rnd()*height),w=shore(x,y);
      if(w<-10){
        const l=2+Math.floor(rnd()*4);
        box(x,y,l,1,'#63b2a42b');dot(x-1,y-1,'#65a28f29');dot(x+l,y-1,'#7cbaae21');
        if(j%5===2)box(x+1,y+1,l,1,'#081e244e');
      } else if(w>1) {
        const d=road(x,y);
        if(d>0&&rnd()<.74){
          const a=rnd()<.5;
          for(let q=0;q<3;q++){
            const u=x+q*2;
            const h=Math.floor(rnd()*3);
            line(u,y,u+q-1,y-h,a?'#30361f97':'#44482998');
            dot(u+q-1,y-h-1,a?'#818557bc':'#96956262');
          }
        }else if(d<0){
          const s=1+rnd()*1.5;
          box(x,y,s,1,'#332a214d');box(x,y-1,s,1,'#ead7a436');
        }
      }
    }
    for(const {x,y,w,type} of props){
      const canopy=['bloom','pine','hall','bamboo','forge','willow','cedar'].includes(type);
      if(canopy){
        const radius=type==='hall'?74:type==='bamboo'?19:40;
        glow(x+7,y+1,radius,'#20162065');
        for(let i=0;i<17;i++)oval(x+rnd()*radius*.8,y+(rnd()-.5)*radius*.5,rnd()*7,2+rnd()*3,'#15110f14');
      }
      if(w)oval(x+1,y,w+3,1+w*.1,'#1a16154f');
      if(type==='bloom')for(let j=0;j<60;j++) {
        const u=x+(rnd()-rnd())*55,v=y+4+(rnd()-rnd())*27;
        box(u,v,1+rnd(),1,rnd()>.33?'#cf7145a8':'#f7af5a8c');
      }
    }
    // Weathered timber span with hammered brass pins.
    box(135,-27,135,61,'#151a16');box(136,-26,133,53,'#382824');
    for(let x=136;x<=265;x+=7){
      box(x,-26,6,53,rnd()>.5?'#725640':'#80664b');box(x,-26,1,52,'#a98868');
      for(let i=0;i<12;i++)box(x+1+rnd()*3,-23+rnd()*43,1,rnd()*6,'#4e322985');
      for(const y of [-22,22]){box(x+2,y,2,2,'#412623');dot(x+2,y,'#d69e66')}
    }
    rail(g,-27);
    return g.canvas;
  }
  function rail(g,y) {
    const {box,oval}=pen(g);
    for(let x=136;x<=268;x+=6){
      box(x,y-9,3,10,'#25181b');box(x,y-9,1,9,'#89604b');
    }
    for(const v of [y-11,y-3]){
      box(134,v,137,5,'#2f1814');box(135,v,135,3,'#60432b');box(135,v,135,1,'#a57c5b');
    }
    for(let x=136;x<=268;x+=22) {
      box(x-3,y-16,7,19,'#29181c');box(x-2,y-15,5,16,'#60402c');box(x-2,y-14,1,15,'#936749');
      box(x-3,y-15,7,2,'#c09655');box(x-4,y-17,9,2,'#332327');
      oval(x,y-18,2,2,'#805229');box(x-1,y-20,2,2,'#ebc273');
    }
  }
  Object.assign(VK,{ground,rail,left,top});
  Object.assign(VK.maps.ferry,{ground,left,top});
})();
