// The pictures of the two new battle skills of Nga Mi. Dev mode only. No new art: pieces of
// assets/lotusfx.png, its lotus, ring of light and petals also turned to gold once; the soft glows,
// the rising light and the edge of a circle are drawn in code. Timing comes from `arcane`.
(() => {
  const {art,pen,surface,arcane}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n));
  // Ground circles are seen at a slant, as the discipline's other skills draw them.
  const SLANT=.72,GOLD='#ffd978';
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const age=(t,e)=>Math.max(0,t-e.start);
  const fade=(t,e,out)=>clamp((e.duration-age(t,e))/out);
  const glow=(g,x,y,r,c)=>pen(g).glow(x,y,Math.max(1,r),c);
  // A radius below nothing is an error to a canvas.
  function ring(g,x,y,r,c,w) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r*SLANT),0,0,tau);g.stroke();
  }

  // Cells of lotusfx.png: [left, top, width, height, pivot x, pivot y, frames].
  const parts={
    lotus:[0,292,168,116,84,58,4],circle:[0,408,256,176,128,88,6],petal:[672,292,24,24,12,12,8],
    bud:[880,292,48,48,24,24,1],seat:[1360,292,64,40,32,20,4]
  };
  // The rows of the lotus, the petals and the ring of light, turned to gold the first time they are
  // needed: each pixel takes the gold of its own brightness, so the drawing keeps its shading.
  const TOP=292,TALL=292,WIDE=1536;
  const ramp=[[0,[92,48,8]],[.35,[190,126,16]],[.55,[240,180,44]],[.75,[255,220,108]],[1,[255,248,208]]];
  let gilt=null;
  function golden() {
    if(gilt)return gilt;
    const sheet=art.image('lotusfx');
    if(!sheet)return null;
    const g=surface(WIDE,TALL);
    g.drawImage(sheet,0,TOP,WIDE,TALL,0,0,WIDE,TALL);
    const pixels=g.getImageData(0,0,WIDE,TALL),d=pixels.data;
    for(let i=0;i<d.length;i+=4) {
      if(!d[i+3])continue;
      const light=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255;
      let k=1;
      while(k<ramp.length-1&&light>ramp[k][0])k++;
      const [a,from]=ramp[k-1],[b,to]=ramp[k],q=clamp((light-a)/(b-a));
      for(let c=0;c<3;c++)d[i+c]=from[c]+(to[c]-from[c])*q;
    }
    g.putImageData(pixels,0,0);
    return gilt=g.canvas;
  }
  // One cell with its pivot on (x, y), `size` times as large as it was drawn; `gold` takes the gilt one.
  function piece(g,name,frame,x,y,size=1,gold=false,flip=false) {
    const [left,top,w,h,u,v,n]=parts[name],k=Math.max(0,Math.min(n-1,Math.floor(frame)));
    const sheet=gold&&golden();
    g.save();g.translate(x,y);g.scale(flip?-size:size,size);
    if(sheet)g.drawImage(sheet,left+k*w,top-TOP,w,h,-u,-v,w,h);
    else art.stamp(g,'lotusfx',left+k*w,top,w,h,u,v,0,0);
    g.restore();
  }

  // ---- Kim Đỉnh Phật Quang ----
  // The great lotus is about this many pixels from its heart to its tips.
  const PETALS=83;
  const summit=arcane[28],ENDS=summit.delay+summit.every*(summit.hits-1)+.45,FLASH=.4;
  // Under everyone: the lotus opens at once and stays; each blow lights it from below.
  function lotusGround(g,t,e) {
    const still=calm(),a=age(t,e),r=e.radius;
    if(e.type==='cast') {
      const open=still?1:clamp(a/summit.delay),show=clamp(a*8)*fade(t,e,.4);
      g.globalAlpha=show;
      glow(g,e.tx,e.ty,r*1.1,'#ffc4403c');
      g.globalAlpha=show*.5;piece(g,'circle',still?2:(a*10)%6,e.tx,e.ty,r/120*(.6+.4*open),true);
      g.globalAlpha=show*.7;piece(g,'lotus',still?3:a/summit.delay*3.99,e.tx,e.ty,r/PETALS*(.7+.3*open),true);
      // Where the blows end.
      g.globalAlpha=show*.75;ring(g,e.tx,e.ty,r*open,GOLD,1.5);
    } else {
      const own=clamp(a/FLASH),last=e.n===summit.hits-1;
      g.globalAlpha=1-own;
      glow(g,e.x,e.y,r*(last?.85:.6),last?'#fff2c0b0':'#ffe69a80');
      if(still)ring(g,e.x,e.y,r,'#fff3c4',2);
      else ring(g,e.x,e.y,r*(.45+.55*clamp(a/.25)),'#fff3c4',last?3:2);
    }
  }
  // At each blow light rises from the petals. It stands among the characters, thin and pale, so it
  // hides nobody.
  function lotusLight(view,g,t,e) {
    if(e.type!=='blow')return [];
    const still=calm(),a=age(t,e),own=clamp(a/FLASH),last=e.n===summit.hits-1,n=still?4:last?9:6;
    return Array.from({length:n},(_,i)=>{
      // Turned on from blow to blow, so that no two rise from the same places.
      const turn=i*tau/n+(still?.5:e.n*.7),far=e.radius*(i%2?.78:.5);
      const x=e.x+Math.cos(turn)*far,y=e.y+Math.sin(turn)*far*SLANT;
      const high=still?30:(last?64:46)*(.35+.65*own),up=still?0:own*14;
      return {y,draw() {
        g.save();g.globalCompositeOperation='lighter';
        g.globalAlpha=(1-own)*.45;g.fillStyle='#ffb830';g.fillRect(x-2.5,y-up-high,5,high);
        g.globalAlpha=(1-own)*.8;g.fillStyle='#fff0b0';g.fillRect(x-.5,y-up-high-4,1,high);
        g.restore();
      }};
    });
  }
  // A few petals, pink and gold, thrown up by each blow, more by the last.
  function lotusPetals(g,t,e) {
    if(e.type!=='blow'||calm())return;
    const a=age(t,e),own=clamp(a/FLASH),n=e.n===summit.hits-1?12:5;
    g.globalAlpha=1-own*own;
    for(let i=0;i<n;i++) {
      const b=i*tau/n+e.n*1.9,far=e.radius*(.35+.5*((i*3+e.n)%5)/4+.15*own);
      const high=8+(34+(i*7)%18)*own*(2-own);
      piece(g,'petal',(i+e.n)%4,e.x+Math.cos(b)*far,e.y+Math.sin(b)*far*SLANT-high,.9,i%2>0,i%3>0);
    }
  }

  // ---- Phổ Độ Chúng Sinh ----
  // The wave is at the edge after `SPREAD` seconds. Of those healed only so many gleam.
  const SPREAD=.55,GLEAM=.7,LAG=.3,MOST=40;
  // Spread over the whole list, the hero, who comes first, among them.
  const some=list=>list.length<=MOST?list:Array.from({length:MOST},(_,i)=>list[Math.floor(i*list.length/MOST)]);
  function waveGround(g,t,e) {
    const still=calm(),a=age(t,e),q=still?1:clamp(a/SPREAD),out=q*(2-q),r=e.radius*out;
    const show=clamp(a*(still?5:12))*fade(t,e,.45);
    g.globalAlpha=show;
    glow(g,e.cx,e.cy,Math.max(30,r),'#ffd8603c');
    g.globalAlpha=show*.3;piece(g,'circle',still?2:(a*10)%6,e.cx,e.cy,Math.max(.2,r/120),true);
    g.globalAlpha=show*(1-.5*out);
    ring(g,e.cx,e.cy,r,'#fff0b8',3);ring(g,e.cx,e.cy,r*.9,'#ffc850',1.5);
    // Petals ride on its edge.
    g.globalAlpha=show;
    for(let i=0;i<14;i++) {
      const b=i*tau/14;
      piece(g,'petal',i%4,e.cx+Math.cos(b)*r,e.cy+Math.sin(b)*r*SLANT,1,i%3===0,i%2>0);
    }
  }
  // A small four-pointed twinkle.
  function spark(g,x,y,arm) {
    g.fillStyle='#ffe38a';g.fillRect(x-arm,y-1,arm*2,2);g.fillRect(x-1,y-arm,2,arm*2);
    g.fillStyle='#fffdf0';g.fillRect(x-1,y-1,2,2);
  }
  // On each one healed: a soft light, a faint ring underfoot and two twinkles rising. Gentle, for
  // there can be a whole company of them.
  function gleams(view,g,t,e) {
    const still=calm(),a=age(t,e),list=[];
    for(const f of some(e.healed)) {
      const x=f.self?e.x:f.x,y=f.self?e.y:f.y;
      // It begins as the wave comes by.
      const own=a-(still?0:Math.min(LAG,Math.hypot(x-e.cx,y-e.cy)/e.radius*LAG));
      if(own<0||own>=GLEAM)continue;
      const q=own/GLEAM,show=Math.sin(Math.PI*q),up=still?0:q*18;
      list.push({y:y+1,draw() {
        g.save();
        g.globalAlpha=show*.6;ring(g,x,y,13,'#ffe9a0',1.5);
        g.globalAlpha=show*.45;g.globalCompositeOperation='lighter';glow(g,x,y-18,19,'#ffd86a90');
        g.globalCompositeOperation='source-over';
        g.globalAlpha=show*.9;spark(g,x-10,y-18-up,3);spark(g,x+10,y-28-up,4);
        g.restore();
      }});
    }
    return list;
  }
  // The bud she holds up as she calls.
  function calling(g,t,e) {
    const a=age(t,e);
    if(a>=.4)return;
    g.globalAlpha=1-a/.4;
    glow(g,e.x,e.y-26,24,'#ffe89ac0');
    piece(g,'bud',0,e.x,e.y-48-(calm()?0:a*18),.6,true);
  }

  (VK.spellArt??={})[27]={
    duration:e=>e.type==='cast'?LAG+GLEAM+.05:0,
    ground:(view,g,t,e)=>waveGround(g,t,e),
    pieces:gleams,
    draw:(view,g,t,e)=>calling(g,t,e)
  };
  VK.spellArt[28]={
    duration:e=>e.type==='cast'?ENDS:e.type==='blow'?FLASH:0,
    ground:(view,g,t,e)=>lotusGround(g,t,e),
    pieces:lotusLight,
    draw:(view,g,t,e)=>lotusPetals(g,t,e)
  };

  // ---- Icons ----
  // A square of light behind what the skill shows.
  function card(back,light,paint) {
    const g=surface(64,64);
    g.fillStyle=back;g.fillRect(0,0,64,64);
    glow(g,32,34,36,light);
    if(art.has('lotusfx'))paint(g);
    return g.canvas;
  }
  Object.assign(VK.arcaneIcons,{27:'salvation',28:'summit'});
  VK.spellIcons??={};
  // An upright pink lotus on golden rings of water, twinkles of healing rising from it.
  VK.spellIcons.salvation=()=>card('#10302a','#ffd860a0',g=>{
    ring(g,32,48,29,'#ffe9a0',2);ring(g,32,48,20,'#ffc850',1);
    piece(g,'bud',0,32,37,1.4);
    for(const [x,y,arm] of [[12,26,5],[52,26,5],[22,11,4],[44,13,3],[32,7,4]])spark(g,x,y,arm);
  });
  // The golden lotus seen from above, light standing up out of it.
  VK.spellIcons.summit=()=>card('#3a1206','#ffb020c0',g=>{
    piece(g,'lotus',3,32,39,.38,true);
    for(const [x,high] of [[14,22],[24,30],[32,36],[40,30],[50,22]]) {
      g.fillStyle='#ffb83090';g.fillRect(x-2,38-high,4,high);
      g.fillStyle='#fff6cc';g.fillRect(x,36-high,1,high);
    }
  });
})();
