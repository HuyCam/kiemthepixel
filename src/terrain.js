(() => {
  const {rng,pen,surface,shore,road,props,river}=VK;
  const left=-960,top=-720, width=2600,height=1440;
  const mix=(a,b,t)=>a+(b-a)*Math.min(1,Math.max(0,t));
  function ground() {
    const g=surface(width,height);
    const rnd=rng(2816),buf=g.createImageData(width,height),pixels=buf.data;
    // Coherent noise at three scales keeps the forest floor from looking tiled.
    const noise=Float32Array.from({length:65536},()=>rnd()-.5);
    function sample(x,y) {
      const i=Math.floor(x),j=Math.floor(y),a=i&255,b=(i+1)&255,c=(j&255)*256,d=((j+1)&255)*256;
      return mix(mix(noise[c+a],noise[c+b],x-i),mix(noise[d+a],noise[d+b],x-i),y-j);
    }
    // Avoid costly distance fields in pixels beyond the last blend band.
    // The three shorelines and five areas of paving have fixed extents.
    const centerline=Float32Array.from({length:width},(_,i)=>VK.trail(left+i));
    let n=0;
    for(let y=top;y<top+height;y++) {
      const row=Math.floor((y+5)/9), v=(y+725)%9;
      const riverX=river(y),townX=-36*Math.sin(y/72),templeX=920+28*Math.sin(y/46);
      for(let x=left;x<left+width;x++) {
        let r,b,k;
        const nearShore=Math.abs(x-riverX)<76 || (Math.abs(x+142)<110&&Math.abs(y-166)<80)
          || (Math.abs(x-680)<110&&Math.abs(y+246)<80);
        const water=nearShore?shore(x,y):100;
        const nearPlaza=(Math.abs(x+50)<152 && Math.abs(y)<156) ||
          (Math.abs(x-925)<120 && Math.abs(y+166)<120);
        const path=nearPlaza?road(x,y):Math.min(Math.abs(y-centerline[x-left])-(x<270?30:21),
          Math.abs(x-townX)-29,Math.abs(x-templeX)-23);
        const rough=rnd();
        const shade=sample(x/72,y/66)*.7+sample(x/22,y/18)*.52+sample(x/7,y/5)*.32+(rough-.5)*.15;
        if(water<0) {
          const f=1+water/40+shade*.33;
          r=mix(16,44,f);k=mix(79,175,f);b=mix(108,168,f);
          if(water>-5-shade*3){r=14;k=55;b=64}
          if(water> -2){r=63;k=64;b=61}
          if(rough<.006&&water<-5){r+=24;k+=30;b+=29}
        } else {
          let f=.55+shade - Math.max(0, .4*(1-water/13));
          r=mix(13,100,f);k=mix(53,152,f);b=mix(53,78,f);
          if(water<3+shade*2){
            r=78+shade*45;k=88+shade*54;b=69+shade*32;
          }
          const px=x+1400+(row%2)*8,u=(px+16)%16,col=Math.floor(px/16);
          const variation=noise[(row&255)*256+(col&255)];
          const tile=path+shade*9;
          if(tile < 5 && x>288 && !(x>789 && y< -75)){
            const t=1-tile/6;
            r=mix(r,151+shade*50,t);k=mix(k,121+shade*47,t);b=mix(b,79+shade*32,t);
            if(rough<.018){r-=22;k-=22;b-=20}
          } else if(tile < 4 && (tile< -6 || variation<.38-tile/8)) {
            const corner=(u===1||u===15)&&(v===0||v===7);
            let edge=(u===0||v===8||corner)?-36:(v===0||u===1?22:(v===7?-18:u===15?-13:0));
            if(tile>-10)edge-=Math.max(0,(tile+10)*1.5);
            const tint=variation*27+shade*26+edge+rough*8;
            r=126+tint;k=137+tint;b=132+tint;
            if(tile>-5 && edge<=-25){r*=.63;k*=.85;b*=.61}
          }
        }
        pixels[n++]=r;pixels[n++]=k;pixels[n++]=b;pixels[n++]=255;
      }
    }
    g.putImageData(buf,0,0);
    g.translate(-left,-top);
    const {box,line,oval,dot,poly,glow}=pen(g);
    function pad(x,y) {
      const size=2+rnd()*4;
      oval(x+1,y+2,size+1,size*.52,'#133f4e');
      oval(x,y,size,size*.55,'#265c4b');oval(x,y-1,size-1,size*.5,'#53904c');
      line(x-2,y-3,x+1,y-3,'#99c96a');line(x,y,x+size,y+1,'#255354');
      if(rnd()<.21) {
        oval(x,y-3,3,2,'#c34370');oval(x,y-5,1,2,'#ffb7b2');
        box(x-3,y-5,2,2,'#ff8f9f');box(x+2,y-6,2,3,'#ff7698');box(x-1,y-4,3,1,'#ffe0a3');
      }
    }
    const tufts=Array.from({length:16},(_,j)=>{
      const sprite=surface(7,7),brush=pen(sprite),bright=j<4;
      const h=rnd()*3+1;
      brush.box(1,6,5,1,'#153d3c91');
      for(let k=0;k<3;k++){
        brush.line(2+k,5,1+2*k,5-rnd()*h,bright?'#8cb959':'#286144');
      }
      brush.dot(3,6-h,bright?'#d2db6b':'#73a757');
      return sprite.canvas;
    });
    for(let i=0;i<59000;i++){
      const x=Math.round(left+rnd()*width),y=Math.round(top+rnd()*height);
      const w=shore(x,y),d=road(x,y);
      if(w<-6){
        box(x,y,2+Math.floor(rnd()*10),1,rnd()>.5?'#90fff238':'#09375144');
        if(w>-24&&rnd()<.12)pad(x,y);
      }else if(w>0 && (d>4 || (d>-8&&rnd()>.76))) {
        g.drawImage(tufts[Math.floor(rnd()*tufts.length)],x-3,y-6);
        if(rnd()<.061) {
          const c=['#ffc85d','#ffacaa','#c9bfff','#fff2c3'][i%4];
          for(let j=0;j<4;j++){
            const u=x+rnd()*8,v=y-rnd()*5;
            box(u,v,2,2,'#824467');box(u,v-1,2,1,c);dot(u+1,v,c);
          }
        }
      }else if(w>0&&rnd()<.12)box(x,y,1+rnd()*2,1,'#2d323c48');
    }
    // Cool cast shadows and fallen blossom clusters.
    for(const p of props) {
      const {x,y,type,w}=p;
      if(type==='bloom'||type==='pine'||type==='hall'||type==='bamboo'){
        const radius=type==='hall'?95:type==='bamboo'?29:55;
        glow(x+6,y+4,radius,'#0c142d99');
        for(let i=0;i<40;i++)oval(x+rnd()*radius*.8,y+(rnd()-.5)*radius*.6,rnd()*9,2+rnd()*4,'#1017341c');
      }
      if(w)oval(x+2,y,w+6,3+w*.12,'#08172769');
      if(type==='bloom')for(let j=0;j<175;j++) {
        const u=x+(rnd()-rnd())*94,v=y+4+(rnd()-rnd())*49;
        box(u,v,1+rnd(),1,rnd()>.33?'#ff9798bd':'#ffdfbdbd');
      }
    }
    // Carved lotus in the village courtyard.
    function ring(r,c) {
      for(let a=0;a<6.29;a+=.012)dot(Math.cos(a)*r,Math.sin(a)*r*.72,c);
    }
    oval(0,0,34,24,'#36425366');
    for(const r of [21,23,30,33]){ring(r,'#454450');ring(r-1,'#c1b189')}
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      const pt=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r*.72];
      const [x,y]=pt(a,27);oval(x,y,1,1,'#e2c688');
      for(const s of [-1,1]){
        line(...pt(a,5),...pt(a+.23*s,13),'#665353');
        line(...pt(a+.23*s,13),...pt(a,20),'#d1ba86');
      }
    }
    // The bridge deck and far rail lie below the actors.
    box(135,-27,135,61,'#142b3a');box(136,-26,133,53,'#5e3030');
    for(let x=136;x<=265;x+=6){
      const t=rnd()>.5;
      box(x,-26,5,53,t?'#ac6141':'#b57449');box(x,-26,1,52,t?'#e59b5d':'#d48d50');
      for(let i=0;i<9;i++)box(x+1+rnd()*3,-23+rnd()*43,1,rnd()*6,'#6f382f74');
      for(const y of [-22,22])dot(x+3,y,'#47252a');
    }
    rail(g,-27);
    return g.canvas;
  }
  function rail(g,y) {
    const {box,oval}=pen(g);
    for(let x=136;x<=268;x+=6) {
      box(x,y-9,3,10,'#421e33');box(x,y-9,1,9,'#d35935');
    }
    for(const v of [y-11,y-3]){
      box(134,v,137,5,'#381e2b');box(135,v,135,3,'#94362b');box(135,v,135,1,'#f68c46');
    }
    for(let x=136;x<=268;x+=22){
      box(x-3,y-16,7,19,'#341f32');box(x-2,y-15,5,16,'#9d372d');box(x-2,y-14,1,15,'#ea6442');
      box(x-3,y-15,7,2,'#efad52');box(x-4,y-17,9,2,'#4d3640');
      oval(x,y-18,2,2,'#bd7d3b');box(x-1,y-20,2,2,'#ffe08d');
    }
  }
  Object.assign(VK,{ground,rail,left,top});
})();
