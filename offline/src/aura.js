// The divine aura of Thương Thiên Nhẫn: a halo, a wall of fire and crackling
// lightning. Fire, halo and lotus circle are PixelLab art in assets/aura.png; the
// lightning and embers are drawn here, one sprite pixel (.75 world units) a mark.
(() => {
  const {pen,rng,art}=VK;
  const size=.75,rate=12;
  // The caller works in sprite pixels with the feet at (0, 0).
  function enter(g,x,y) {
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.scale(size,size);
  }
  // A forked bolt through the points of a jagged path; blue skin, white core.
  function bolt(g,pick,x,y,u,v,fork=true) {
    const {line}=pen(g),n=Math.max(3,Math.round(Math.hypot(u-x,v-y)/7)),path=[[x,y]];
    for(let i=1;i<n;i++)path.push([x+(u-x)*i/n+(pick()-.5)*11,y+(v-y)*i/n+(pick()-.5)*8]);
    path.push([u,v]);
    for(const [grow,c] of [[1,'#5b6cffb0'],[0,'#eaf6ff']])
      for(let i=1;i<path.length;i++) {
        const [a,b]=path[i-1],[p,q]=path[i];
        if(grow){line(a-1,b,p-1,q,c);line(a+1,b,p+1,q,c)}
        else line(a,b,p,q,c);
      }
    if(fork) {
      const [a,b]=path[Math.floor(n/2)];
      bolt(g,pick,a,b,a+(a<0?-1:1)*(8+pick()*9),b+(pick()-.3)*16,false);
    }
  }
  function storm(g,t,seed,front) {
    const step=Math.floor(t*11),pick=rng(1+step*7+seed*131+(front?50021:0));
    for(let i=0;i<3;i++) {
      const side=pick()<.5?-1:1,go=pick();
      if(front) {
        // Short arcs over the body and along the ground.
        if(go<.3)bolt(g,pick,side*(6+pick()*8),-12-pick()*30,side*(20+pick()*10),-4-pick()*40);
        else if(go<.42)bolt(g,pick,side*6,-1+pick()*4,side*(26+pick()*10),pick()*7-1,false);
      } else if(go<.55)bolt(g,pick,side*(10+pick()*10),-10-pick()*10,side*(20+pick()*18),-48-pick()*36);
    }
    // Now and then heaven answers with one long bolt.
    if(!front&&(step+seed*5)%31<2)bolt(g,pick,(pick()-.5)*36,-124,(pick()-.5)*8,-54);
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
    enter(g,x,y);g.globalAlpha=power;
    storm(g,t,seed,false);
    g.restore();
  }
  function front(g,t,x,y,seed,power) {
    enter(g,x,y);g.globalAlpha=power;
    const {box}=pen(g);
    // Low flames lick over the feet, embers climb past the body.
    for(let i=0;i<14;i++) {
      const k=(t*(.5+(i%5)*.09)+i*.373+seed*.17)%1,big=k<.45&&i%3===0?2:1;
      box(Math.sin(i*2.4)*27*(1-k*.45)+Math.sin(t*5+i)*2,3-k*92,big,big,
        k<.3?'#fff2a8':k<.65?'#ffb52e':'#f0561c');
    }
    storm(g,t,seed,true);
    g.restore();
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
  VK.aura={back,front,circle,bolt};
})();
