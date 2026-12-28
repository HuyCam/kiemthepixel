// The divine aura of Thương Thiên Nhẫn: a halo, a column of fire and crackling
// lightning. Every mark is one sprite pixel (.75 world units), like the hero.
(() => {
  const {surface,pen,rng}=VK;
  const W=104,H=112,CX=52,FOOT=98,size=.75,frames=24,rate=12,tau=2*Math.PI;
  const head=52;
  // Smooth noise that repeats every `loop` cells upward, so the fire loops too.
  const random=rng(4107),grid=Array.from({length:16*48},()=>random());
  function noise(x,y,loop) {
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,ease=k=>k*k*(3-2*k);
    const at=(a,b)=>grid[((a%16)+16)%16+16*(((b%loop)+loop)%loop)];
    const top=at(i,j)*(1-ease(u))+at(i+1,j)*ease(u),low=at(i,j+1)*(1-ease(u))+at(i+1,j+1)*ease(u);
    return top*(1-ease(v))+low*ease(v);
  }
  const heat=[[.12,'#a81f12a0'],[.27,'#e2481ab8'],[.44,'#ff8a22c0'],[.63,'#ffc53ab8'],[.84,'#fff0a0a8']];
  let fire;
  function burn() {
    return Array.from({length:frames},(_,n)=>{
      const g=surface(W,H),k=n/frames;
      for(let py=0;py<H;py++)for(let px=0;px<W;px++) {
        const up=FOOT-py,dx=px-CX;
        if(up<-5)continue;
        // Wide at the hips, drawn out to licking points above the head.
        const wide=up<16?27+up*.38:35*Math.pow(Math.max(0,1-(up-16)/82),.42);
        const lick=noise(px*.17,up*.085-k*12+48,12)*.68+noise(px*.34+7,up*.17-k*24+48,24)*.32;
        const h=(1-(dx/(wide+.01))**2)*.92+(lick-.5)*(1.3+up*.014)-Math.max(0,up-34)*.0095-Math.max(0,-up)*.12;
        const band=heat.findLast(([edge])=>h>edge);
        if(band){g.fillStyle=band[1];g.fillRect(px,py,1,1)}
      }
      return g.canvas;
    });
  }
  // The caller works in sprite pixels with the feet at (0, 0).
  function enter(g,x,y) {
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.scale(size,size);
  }
  function halo(g,t) {
    const {dot}=pen(g);
    for(let i=0;i<16;i++) {
      const a=i*tau/16+t*.25,long=i%2?5:10+2*Math.sin(t*3+i);
      for(let r=25;r<25+long;r++)dot(Math.cos(a)*r,-head+Math.sin(a)*r,r<28?'#fff3b0':'#ffc23c');
    }
    for(let i=0;i<150;i++) {
      const a=i*tau/150,x=Math.cos(a),y=Math.sin(a);
      dot(x*23,-head+y*23,'#ff9d2b');dot(x*22,-head+y*22,'#fff6c4');
      dot(x*21,-head+y*21,'#ffcf4d');
    }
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
    fire||=burn();
    const {glow}=pen(g),beat=1+.07*Math.sin(t*4);
    g.save();g.globalAlpha=power;g.globalCompositeOperation='lighter';
    glow(x,y-26,66*beat,'#ff8a2a70');
    g.translate(x,y);g.scale(1,.42);glow(0,0,50*beat,'#ffb03a90');
    g.restore();
    enter(g,x,y);g.globalAlpha=power;
    g.drawImage(fire[Math.floor(t*rate+seed*7)%frames],-CX,-FOOT);
    halo(g,t);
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
  VK.aura={back,front};
})();
