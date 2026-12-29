// The divine aura of Thương Thiên Nhẫn: a halo, a wall of fire and crackling
// lightning. Fire, halo and lotus circle are PixelLab art in assets/aura.png,
// the lightning is in assets/flamefx.png. Only the tiny embers are drawn by code.
(() => {
  const {pen,rng,art}=VK;
  const size=.75,rate=12;
  // Lightning pieces in assets/flamefx.png: [left, width, height, pivot x], root at the
  // bottom. A tall bolt, two arcs that lean out to the right, a short one, one lying down.
  const sparks=[[0,60,108,31],[60,44,68,11],[104,44,52,20],[148,40,44,17],[188,52,44,3]];
  function spark(g,i,x,y,flip) {
    const [sx,w,h,u]=sparks[i];
    art.stamp(g,'flamefx',sx,296,w,h,u,i===4?22:h-3,x,y,flip);
  }
  // Which pieces flash, and where, changes eleven times a second.
  function storm(g,t,x,y,seed,front) {
    const step=Math.floor(t*11),pick=rng(1+step*7+seed*131+(front?50021:0));
    for(let i=0;i<3;i++) {
      const side=pick()<.5?-1:1,go=pick();
      if(front) {
        // Short arcs beside the body and along the ground.
        if(go<.3)spark(g,3,x+side*(12+pick()*9),y-3-pick()*22,side<0);
        else if(go<.42)spark(g,4,x+side*5,y+pick()*4,side<0);
      } else if(go<.55)spark(g,pick()<.5?1:2,x+side*(11+pick()*9),y-10-pick()*12,side<0);
    }
    // Now and then heaven answers with one long bolt.
    if(!front&&(step+seed*5)%31<2)spark(g,0,x+(pick()-.5)*8,y-38,pick()<.5);
  }
  // `power` runs from 0 to 1 while the aura flares up or dies down.
  function back(g,t,x,y,seed,power) {
    const {glow}=pen(g),beat=1+.07*Math.sin(t*4);
    g.save();g.globalAlpha=power;g.globalCompositeOperation='lighter';
    glow(x,y-26,66*beat,'#ff8a2a70');
    g.translate(x,y);g.scale(1,.42);glow(0,0,50*beat,'#ffb03a90');
    g.restore();
    g.save();g.globalAlpha=power;
    // Three fires side by side, each at its own point of the loop.
    for(const [dx,dy,shift] of [[-17,0,3],[17,0,6],[0,-8,0]])
      art.stamp(g,'aura',(Math.floor(t*rate+seed)+shift)%8*96,0,96,112,48,101,x+dx,y+dy,dx>0);
    const halo=()=>art.stamp(g,'aura',768,0,80,80,40,40,x,y-39);
    halo();
    // The gold shines brighter and dimmer.
    g.globalCompositeOperation='lighter';g.globalAlpha=power*(.22+.2*Math.sin(t*4));halo();
    g.restore();
    g.save();g.globalAlpha=power;storm(g,t,x,y,seed,false);g.restore();
  }
  function front(g,t,x,y,seed,power) {
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.scale(size,size);g.globalAlpha=power;
    const {box}=pen(g);
    // Low flames lick over the feet, embers climb past the body.
    for(let i=0;i<14;i++) {
      const k=(t*(.5+(i%5)*.09)+i*.373+seed*.17)%1,big=k<.45&&i%3===0?2:1;
      box(Math.sin(i*2.4)*27*(1-k*.45)+Math.sin(t*5+i)*2,3-k*92,big,big,
        k<.3?'#fff2a8':k<.65?'#ffb52e':'#f0561c');
    }
    g.restore();
    g.save();g.globalAlpha=power;storm(g,t,x,y,seed,true);g.restore();
  }
  // The lotus circle on the ground: blooms in .45 s, breathes, then fades out.
  function circle(g,t,x,y,age,life) {
    const bloom=Math.floor(age/.45*7),frame=bloom<6?bloom:6-Math.floor(t*3)%2;
    const show=Math.min(1,age*8,(life-age)*2),draw=()=>art.stamp(g,'aura',frame*216,112,216,156,108,78,x,y+2);
    g.save();g.globalAlpha=Math.max(0,.92*show);draw();
    g.globalCompositeOperation='lighter';
    g.globalAlpha=Math.max(0,show*(.12+.1*Math.sin(t*5)+.6*Math.max(0,1-age*2)));draw();
    g.restore();
  }
  // Only king.js still calls this; drop it once it does not.
  VK.aura={back,front,circle};
})();
