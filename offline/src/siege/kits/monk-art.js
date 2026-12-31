// The pictures of the three new battle skills of Thiếu Lâm. Dev mode only. The bell is pixel art made
// in code, in the gold of the discipline. The roar is PixelLab art in assets/monkroar.png, the palm
// PixelLab art in assets/monkpalm.png (without it, the palm made in code). Timing comes from `arcane`.
(() => {
  const {art,pen,surface,arcane}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n));
  // Ground circles are seen at a slant.
  const SLANT=.7,DARK='#5a3208',GOLD='#ffd45a',PALE='#fff3b8';
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const age=(t,e)=>Math.max(0,t-e.start);
  const glow=(g,x,y,r,c)=>pen(g).glow(x,y,Math.max(1,r),c);
  // A radius below nothing is an error to a canvas.
  function oval(g,x,y,r,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r*SLANT),0,from,to);g.stroke();
  }
  // Cells of assets/monkfx.png, as in sects/monk.js: a spark and a ginkgo leaf.
  function cell(g,sx,sy,size,x,y) {
    if(art.has('monkfx'))art.stamp(g,'monkfx',sx,sy,size,size,size/2,size/2,x,y);
  }
  // A small four-pointed twinkle; the sheet's sparks are too large to stand on anyone.
  function spark(g,x,y,arm=5) {
    g.fillStyle=GOLD;g.fillRect(x-arm,y-1,arm*2,2);g.fillRect(x-1,y-arm,2,arm*2);
    g.fillStyle='#fffdf0';g.fillRect(x-1,y-1,2,2);
  }
  const leaf=(g,x,y)=>cell(g,179,1433,24,x,y);

  // A picture of `w` by `h` pixels of two units each, painted once from `colour(x, y)`.
  function pixels(w,h,colour) {
    const g=surface(w*2,h*2);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
      const c=colour(x,y);
      if(c){g.fillStyle=c;g.fillRect(x*2,y*2,2,2)}
    }
    return g.canvas;
  }

  // The four neighbours of a pixel.
  const around=[[1,0],[-1,0],[0,1],[0,-1]];

  // ---- The palm ----
  // Its many names stay inside it, clear of those of the roar and the bell.
  const palmArt=(()=>{
    // An open right hand, palm towards us, fingers up, drawn on a plan 86 wide and 112 long and then
    // laid on the ground. Fingers: [root x,y, joint x,y, tip x,y, radius at the root, at the tip].
    const digits=[
      [22,60,14,44,10,29,7.2,4.3],[29,55,24,36,23,16,7.7,4.6],[39,53,39,31,40,8,8.1,4.9],
      [49,56,54,37,54,17,8,4.9],[49,83,65,73,73,54,10.5,5.2]
    ];
    // The palm and its cushions: [from x,y, to x,y, radius].
    const cushions=[[37,70,37,70,20],[49,69,43,89,12.5],[24,63,28,88,11],[23,59,51,58,8.5],[37,85,37,112,14]];
    // Sprite pixels for one step of the plan, and how much shorter the hand looks lying down.
    const SIZE=1.14,FLAT=.72,WIDE=90,TALL=94,LEFT_EDGE=2,TOP=1;
    const buddha=arcane[92],SHOWS=.2,HIGH=200,LEFT=1.35,HOLD=.18,GONE=.46;
    // Cheap noise from two whole numbers, always the same.
    const noise=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
    // Numbers only and plain loops: all this is asked many thousand times when the hand is painted.
    function along(x,y,ax,ay,bx,by) {
      const u=bx-ax,v=by-ay,long=u*u+v*v;
      let q=long?((x-ax)*u+(y-ay)*v)/long:0;
      q=q<0?0:q>1?1:q;
      const dx=x-ax-u*q,dy=y-ay-v*q;
      return {d:Math.sqrt(dx*dx+dy*dy),q};
    }
    // The nearest finger at (x, y): which, how far outside it, how far along it, and how high it stands.
    function digit(x,y,fat) {
      let n=0,out=1e9,at=0,high=0;
      for(let i=0;i<digits.length;i++) {
        const [ax,ay,bx,by,cx,cy,r0,r1]=digits[i];
        // Too far off to matter.
        if(out<1e9&&Math.abs(x-bx)+Math.abs(y-by)>70)continue;
        const low=along(x,y,ax,ay,bx,by),up=along(x,y,bx,by,cx,cy),near=low.d<up.d;
        const d=near?low.d:up.d,q=near?low.q/2:.5+up.q/2,r=(r0+(r1-r0)*q)*fat,o=d-r;
        if(o<out){out=o;n=i;at=q}
        if(d<r)high=Math.max(high,Math.sqrt(r*r-d*d));
      }
      return {n,out,q:at,high};
    }
    function palm(x,y) {
      let out=1e9;
      for(const [ax,ay,bx,by,r] of cushions) {
        const o=along(x,y,ax,ay,bx,by).d-r,h=Math.max(0,4-Math.abs(out-o))/4;
        out=Math.min(out,o)-h*h;
      }
      return out;
    }
    const bump=(x,y,cx,cy,r)=>Math.exp(-((x-cx)**2+(y-cy)**2)/(r*r));
    // How high the hand stands at (x, y): round fingers, a full palm with its cushions and hollow.
    function height(x,y,fat) {
      const deep=Math.min(10,Math.max(0,-palm(x,y)));
      let flat=Math.sqrt(deep*(20-deep))*.7;
      if(deep>0)flat+=Math.min(1,deep/6)*(5*bump(x,y,49,79,10)+3.5*bump(x,y,25,76,10)+2.5*bump(x,y,36,57,14)-3*bump(x,y,38,69,11));
      return Math.max(flat,digit(x,y,fat).high);
    }
    const inside=(x,y,fat)=>digit(x,y,fat).out<0||palm(x,y)<0;
    // Gold from the deepest shade to the glint on metal.
    const METAL=['#6b3606','#94540a','#bd7a10','#e19d1c','#f6bd32','#ffd95e','#ffee9c','#fffbe0'];
    const INK='#3a1c04';
    // Creases of the joints, short and bowed, and the lines of the palm.
    const folds=[[18,65,29,56,47,56],[56,65,48,73,48,92],[21,78,25,81,27,87]].flatMap(([ax,ay,bx,by,cx,cy])=>
      Array.from({length:25},(_,k)=>{
        const q=k/24,u=(1-q)**2,v=2*q*(1-q),w=q*q;
        return [u*ax+v*bx+w*cx,u*ay+v*by+w*cy];
      }));
    function lines(x,y,d) {
      if(d.out<0&&d.q>.12&&(palm(x,y)>-2||d.n===4&&d.q>.45)) {
        const [,,bx,by,cx,cy,r0,r1]=digits[d.n],[ax,ay]=digits[d.n];
        const [px,py,qx,qy]=d.q<.5?[ax,ay,bx,by]:[bx,by,cx,cy],long=Math.hypot(qx-px,qy-py);
        // How far to the side of the finger's middle, of its half width.
        const side=((x-px)*-(qy-py)+(y-py)*(qx-px))/long/(r0+(r1-r0)*d.q);
        return Math.abs(side)<.62&&(d.n===4?[.57]:[.29,.66]).some(at=>Math.abs(d.q-at+.035*side*side)<.014);
      }
      for(const [px,py] of folds)if((x-px)*(x-px)+(y-py)*(y-py)<.3)return true;
      return false;
    }
    // The wheel of the law: a ring, eight spokes and a hub.
    const WHEEL=[37.5,70];
    function wheel(x,y) {
      const dx=x-WHEEL[0],dy=y-WHEEL[1],d=Math.hypot(dx,dy);
      if(d>12)return null;
      if(d>10.7)return INK;
      if(d>8.2)return d>9.3?'#fff3b8':'#fffdf0';
      if(d>7)return '#8a4a08';
      if(d<2)return '#fffdf0';
      if(d<3.2)return '#8a4a08';
      const b=Math.atan2(dy,dx),off=Math.abs(b-Math.round(b*4/Math.PI)*Math.PI/4)*d;
      return off<.85?'#fff3b8':off<1.9?'#8a4a08':'#d8901a';
    }
    // The bracelet of light round the wrist: how far (x, y) is below its middle line.
    const band=(x,y)=>y-95.5-3.5*(1-((x-37)/15)**2);
    function jewels(x,y) {
      for(const jx of [27,37,47]) {
        const d=Math.hypot(x-jx,band(x,y));
        if(d<2.9)return d>2?INK:x<jx&&band(x,y)<0?'#fff6d0':jx===37?'#e8501e':'#2fae9a';
      }
      return null;
    }
    // The colour of one sprite pixel of the hand, seen lying at `flat` of its length.
    function metal(i,j,{size,flat,left,top,fat,trim}) {
      const x=(i+.5)/size+left,y=(j+.5)/(size*flat)+top,sx=1/size,sy=1/(size*flat);
      const worn=trim&&Math.abs(band(x,y))<3.6&&Math.abs(x-37)<15.5;
      // Below the bracelet the arm turns to light and breaks up.
      const fade=trim?(band(x,y)-3.6)/9:0;
      if(fade>0&&(noise(i,j)<fade||Math.abs(x-37)>14-fade*7))return null;
      if(!inside(x,y,fat))return inside(x-sx,y,fat)||inside(x+sx,y,fat)||inside(x,y-sy,fat)||inside(x,y+sy,fat)||worn?INK:null;
      if(fade>0)return fade>.4?'#fffbe0':'#ffee9c';
      if(worn) {
        const b=band(x,y),gem=jewels(x,y);
        return gem||(Math.abs(b)>2.5?INK:b<-1?'#fffbe0':b<.8?'#ffd95e':'#bd7a10');
      }
      const d=digit(x,y,fat),lone=d.out<0&&palm(x,y)>-2.5;
      // The dark between two fingers, and round the thumb.
      for(const [u,v] of [[x+sx,y],[x,y+sy]]) {
        const o=digit(u,v,fat);
        if(o.n!==d.n&&d.out<0&&o.out<0&&(lone||d.n===4&&d.q>.3))return INK;
      }
      const own=wheel(x,y);
      if(own)return own;
      const gx=(height(x+1,y,fat)-height(x-1,y,fat))/2,gy=(height(x,y+1,fat)-height(x,y-1,fat))/2;
      const long=Math.hypot(gx,gy,1),lit=(gx*.56+gy*.62+.55)/long;
      let tone=lit>.97?7:lit>.88?6:lit>.74?5:lit>.56?4:lit>.36?3:lit>.14?2:1;
      // Light thrown back from the ground along the far edge, as on polished metal.
      const edge=!inside(x+sx*2,y,fat)||!inside(x,y+sy*2,fat);
      if(edge&&tone<3)tone=4;
      if(lines(x,y,d))tone=Math.max(0,tone-2);
      else if(lines(x,y-sy,digit(x,y-sy,fat)))tone=Math.min(6,tone+1);
      return METAL[tone];
    }
    const plan={size:SIZE,flat:FLAT,left:LEFT_EDGE,top:TOP,fat:1};
    // Where the middle of the hand is on the plan: this point goes on the middle of the struck circle.
    const HEART=[40,61],anchor=[(HEART[0]-LEFT_EDGE)*SIZE,(HEART[1]-TOP)*SIZE*FLAT];
    const spot=(x,y)=>[(x-HEART[0])*SIZE*2,(y-HEART[1])*SIZE*FLAT*2];

    // Whether a pixel of the plan is on the hand above the bracelet.
    const marked=(x,y)=>y<93&&inside(x,y,1);
    function printed(line,fill,deep) {
      return pixels(WIDE,TALL,(i,j)=>{
        const x=(i+.5)/SIZE+LEFT_EDGE,y=(j+.5)/(SIZE*FLAT)+TOP,sx=1/SIZE,sy=1/(SIZE*FLAT);
        if(!marked(x,y))return null;
        if(!marked(x-sx,y)||!marked(x+sx,y)||!marked(x,y-sy)||!marked(x,y+sy))return line;
        const d=digit(x,y,1),own=wheel(x,y);
        if(own)return own===INK||own==='#8a4a08'?deep:line;
        return lines(x,y,d)?line:fill;
      });
    }
    // A cloud of good fortune, in a sprite of 46 by 22.
    const puffs=[[8,14,6],[15,10,7.5],[25,8,7],[33,12,7],[39,15,5.5],[21,15,6.5],[29,15,6]];
    function cloud() {
      const depth=(x,y)=>Math.max(...puffs.map(([a,b,r])=>r-Math.hypot(x-a,(y-b)*1.15)));
      return pixels(46,22,(x,y)=>{
        const d=depth(x,y);
        if(d<=0)return depth(x+1,y)>0||depth(x-1,y)>0||depth(x,y+1)>0||depth(x,y-1)>0?'#a8661a':null;
        // Curls inside, as on temple paintings.
        for(const [a,b] of [[15,11],[31,13]]) {
          const r=Math.hypot(x-a,y-b),turn=(Math.atan2(y-b,x-a)/tau+1)%1;
          if(r<5&&Math.abs(r-1.2-turn*3.2)<.55)return '#d89428';
        }
        return depth(x,y-2)<=0?'#fffdf0':depth(x,y+3)<=0?'#f0bc58':'#ffe6a4';
      });
    }
    let hands=null;
    // The hand and all that goes with it, painted once.
    function hand() {
      if(hands)return hands;
      const gold=pixels(WIDE,TALL,(i,j)=>metal(i,j,{...plan,trim:true}));
      // The same shape all of light, for the flash and the trail.
      const light=pixels(WIDE,TALL,(i,j)=>{
        const x=(i+.5)/SIZE+LEFT_EDGE,y=(j+.5)/(SIZE*FLAT)+TOP;
        return y<99&&inside(x,y,1)?'#fff3b8':null;
      });
      const shadow=pixels(WIDE,TALL,(i,j)=>{
        const x=(i+.5)/SIZE+LEFT_EDGE,y=(j+.5)/(SIZE*FLAT)+TOP;
        return y<104&&inside(x,y,1.06)?'#2c1802':null;
      });
      // As it goes to flakes: the same hand with more and more bits gone.
      const crumbs=[.22,.45,.7].map(gone=>{
        const g=surface(WIDE*2,TALL*2);
        g.drawImage(gold,0,0);
        for(let j=0;j<TALL;j+=3)for(let i=0;i<WIDE;i+=3) {
          const n=noise(i,j);
          if(n<gone)g.clearRect(i*2,j*2,6,6);
          else if(n<gone+.1){g.fillStyle='#fffbe0';g.fillRect(i*2+2,j*2+2,2,2)}
        }
        return g.canvas;
      });
      // Where its flakes come from.
      const flakes=[];
      for(let n=1;flakes.length<64&&n<900;n++) {
        const x=4+noise(n,1)*76,y=5+noise(n,2)*94;
        if(inside(x,y,1))flakes.push([...spot(x,y),noise(n,3),noise(n,4)]);
      }
      return hands={gold,light,shadow,crumbs,flakes,cloud:cloud(),
        hot:printed('#fff3b8','#ffc23a78','#d8901ac0'),cool:printed('#5c2e06','#3a200848','#3a200830')};
    }
    // A sprite of the hand with its heart at (x, y).
    function place(g,sprite,x,y,sx=1,sy=sx) {
      g.save();g.translate(x,y);g.scale(sx,sy);
      g.drawImage(sprite,-Math.round(anchor[0])*2,-Math.round(anchor[1])*2);
      g.restore();
    }
    function puff(g,x,y,size=1,flip=1) {
      g.save();g.translate(x,y);g.scale(size*flip,size);
      g.drawImage(hand().cloud,-46,-22);
      g.restore();
    }
    // The hand with the cloud its arm comes out of.
    function whole(g,sprite,x,y,sx=1,sy=sx) {
      place(g,sprite,x,y,sx,sy);
      const [u,v]=spot(37,112);
      puff(g,x+(u-19)*sx,y+v*sy,sx*.55,-1);puff(g,x+(u+19)*sx,y+(v+1)*sy,sx*.55);
      puff(g,x+u*sx,y+(v+7)*sy,sx*.62);
    }
    // The hero, if he stands where a hand over (x, y) would hide him.
    function hidden(view,e,x,y) {
      const p=view.pos?.get('me')||(e.type==='cast'?e:null);
      return p&&((p.x-x)/100)**2+((p.y-24-y)/104)**2<1?p:null;
    }
    // The hand at (x, y). Over the hero it is painted aside first and opened round him, so that he
    // and his bar stay clear.
    const ASIDE=340;
    let aside=null;
    function show(g,p,x,y,paint) {
      if(!p){paint(g,x,y);return}
      aside??=surface(ASIDE,ASIDE);
      const mid=ASIDE/2;
      aside.clearRect(0,0,ASIDE,ASIDE);
      paint(aside,mid,mid);
      aside.save();aside.globalCompositeOperation='destination-out';aside.fillStyle='#000';
      for(const [wide,cut] of [[1.4,.5],[1,.8]]) {
        aside.globalAlpha=cut;aside.beginPath();
        aside.ellipse(mid+p.x-x,mid+p.y-24-y,22*wide,36*wide,0,0,tau);aside.fill();
      }
      aside.restore();
      g.drawImage(aside.canvas,x-mid,y-mid);
    }

    // The ground: everything is laid out as wide as the struck circle, in pixels of two units.
    const REACH=Math.ceil(buddha.area/2),ACROSS=REACH*2+4,DOWN=Math.ceil(REACH*SLANT)*2+4;
    function flat(colour) {
      return pixels(ACROSS,DOWN,(i,j)=>{
        const x=i+.5-ACROSS/2,y=(j+.5-DOWN/2)/SLANT;
        return colour(x,y,Math.hypot(x,y),Math.atan2(y,x),i,j);
      });
    }
    const lay=(g,sprite,x,y,size=1)=>g.drawImage(sprite,x-ACROSS*size,y-DOWN*size,ACROSS*2*size,DOWN*2*size);
    // The seal: two ranks of lotus petals between rings, and beads round the rim.
    function lotus(d,b) {
      const petal=(from,to,count,turn)=>{
        if(d<from||d>to+1.5)return null;
        const u=Math.abs(((b/tau*count+turn)%1+1)%1*2-1),edge=from+(to-from)*(1-u**2.2);
        return d>edge+.9?null:d>edge-1.1?'line':d>edge-3?'pale':'fill';
      };
      if(d>REACH)return null;
      if(d>REACH-2)return 'line';
      if(d>REACH-4)return ((b/tau*40+40)%1)<.45?'pale':'fill';
      if(d>REACH-5.5)return 'line';
      const outer=petal(30,REACH-7,16,0);
      if(outer)return outer;
      if(d>28&&d<30.5)return 'line';
      const inner=petal(12,27,8,.5);
      if(inner)return inner;
      if(d>9&&d<11.5)return 'pale';
      return d<9?'fill':null;
    }
    // Cracks running out from under the hand, as a set of pixels.
    function fissures() {
      const set=new Set(),dot=(x,y)=>set.add(Math.round(x)+','+Math.round(y));
      for(let n=0;n<11;n++) {
        let b=n*tau/11+noise(n,7)*.3,r=20+noise(n,8)*8,x=Math.cos(b)*r,y=Math.sin(b)*r;
        const far=REACH*(.78+.22*noise(n,9));
        for(let k=0;r<far;k++) {
          const c=b+(noise(n,k+11)-.5)*1.5,u=Math.cos(c),v=Math.sin(c);
          for(let s=0;s<6;s++){x+=u;y+=v;dot(x,y);if(r<REACH*.55)dot(x+1,y)}
          r=Math.hypot(x,y);
          // A short branch now and then.
          if(k%3===1) {
            const side=c+(n%2?.9:-.9);
            for(let s=1;s<8;s++)dot(x+Math.cos(side)*s,y+Math.sin(side)*s);
          }
        }
      }
      return set;
    }
    let floor=null;
    function grounds() {
      if(floor)return floor;
      const paint={line:'#ffd45ae0',pale:'#fff3b8c0',fill:'#ffb82426'};
      const seal=flat((x,y,d,b)=>{
        const own=lotus(d,b);
        if(own)return paint[own];
        // A dark edge under each gold line, so that it reads on pale ground.
        const up=lotus(Math.hypot(x,y-1.6),Math.atan2(y-1.6,x));
        return up==='line'?'#5a3208a0':null;
      });
      const set=fissures(),at=(i,j)=>set.has(Math.round(i+.5-ACROSS/2)+','+Math.round((j+.5-DOWN/2)/SLANT));
      const cracks=pixels(ACROSS,DOWN,(i,j)=>at(i,j)?'#2a1606':at(i-1,j)||at(i,j-1)?'#e8c88080':null);
      const ember=pixels(ACROSS,DOWN,(i,j)=>at(i,j)?(noise(i,j)<.3?'#fff3b8':'#ffb824'):null);
      const rings=[.42,.58,.74,.88,1].map(share=>flat((x,y,d,b,i,j)=>{
        const off=d-(REACH*share-3);
        if(off>3||off<-5)return null;
        if(off>2||off<-3.6&&(i+j)%2)return '#7a4408';
        return off>.4?'#ffd45a':off>-1.8?'#fffbe0':off>-3.6?'#ffd45a':null;
      }));
      return floor={seal,cracks,ember,rings};
    }
    // A thrown stone and a puff of dust.
    let bits=null;
    function rubble() {
      return bits??={
        stone:pixels(6,5,(x,y)=>{
          const d=Math.hypot((x-2.5)/3,(y-2)/2.6);
          return d>1?null:d>.68?'#2e241a':x+y<4?'#c9b48c':'#7d6a50';
        }),
        dust:pixels(14,10,(x,y)=>{
          const d=Math.max(5-Math.hypot(x-4,y-5.5),4.5-Math.hypot(x-9,y-4.5),3.5-Math.hypot(x-11,y-6.5));
          return d<=0?null:d<1?'#a8895a':y<4?'#efdcae':'#d3b67e';
        })
      };
    }

    // Under everyone: the seal opens where the hand will fall and the shadow closes in under it; after
    // the blow the cracks, the ring and the print that cools.
    function markGround(view,g,t,e) {
      const a=age(t,e),still=calm(),r=e.radius,size=r/buddha.area,{seal,cracks,ember,rings}=grounds();
      if(e.type==='cast') {
        const q=clamp((a-SHOWS*.5)/(buddha.delay-SHOWS*.5)),open=still?1:clamp(a/.25),x=e.tx,y=e.ty;
        g.globalAlpha=clamp(a*9);
        glow(g,x,y,r*open*1.05,'#ffc44048');
        g.globalAlpha*=.85;
        lay(g,seal,x,y,size*(.35+.65*open*(2-open)));
        g.globalAlpha=clamp(a*9);
        // Beads of light run round the rim.
        g.fillStyle='#fffdf0';
        for(let i=0;i<8;i++) {
          const b=i*tau/8+(still?0:a*2.4);
          g.fillRect(Math.round(x+Math.cos(b)*r*open)-2,Math.round(y+Math.sin(b)*r*open*SLANT)-2,4,4);
        }
        g.globalAlpha=still?.3:clamp((a-.1)*5)*(.14+.36*q*q);
        place(g,hand().shadow,x,y,still?1:1.45-.45*q*q);
        return;
      }
      const {x,y}=e,cooled=clamp((a-.25)/.6),left=clamp((LEFT-a)/.35);
      g.globalAlpha=left*(1-cooled*.7);
      glow(g,x,y,r*.85,'#ffb82a60');
      if(!still&&a<.16){g.globalAlpha=1-a/.16;lay(g,seal,x,y,size)}
      g.save();
      // The cracks run outward.
      if(!still&&a<.16) {
        const out=r*(.3+a*5);
        g.beginPath();g.ellipse(x,y,out,out*SLANT,0,0,tau);g.clip();
      }
      g.globalAlpha=left;lay(g,cracks,x,y,size);
      g.globalAlpha=left*(1-cooled);lay(g,ember,x,y,size);
      g.restore();
      g.globalAlpha=left;place(g,hand().cool,x,y);
      g.globalAlpha=left*(1-cooled);place(g,hand().hot,x,y);
      // A thick ring of force runs out to the rim.
      if(a<.55) {
        g.globalAlpha=clamp((.55-a)/.3);
        const n=still?rings.length-1:Math.min(rings.length-1,Math.floor(a/.05));
        lay(g,rings[n],x,y,size*(still?1:1+Math.max(0,a-.25)*.25));
      }
    }
    // Stones, dust and leaves thrown up at the rim, among the characters.
    function dust(view,g,t,e) {
      const a=age(t,e),list=[];
      if(e.type!=='blow'||calm()||a>=.75)return list;
      const out=1-(1-clamp(a/.4))**2,{stone,dust:cloudy}=rubble();
      for(let i=0;i<14;i++) {
        const b=i*tau/14+.2+noise(i,21)*.3,far=e.radius*(.55+.45*out)*(.9+.2*noise(i,22));
        const x=e.x+Math.cos(b)*far,y=e.y+Math.sin(b)*far*SLANT;
        list.push({y,draw() {
          g.save();
          const grow=.8+out*.7+noise(i,23)*.4;
          g.globalAlpha=clamp((.6-a)/.35)*.85;
          g.drawImage(cloudy,x-14*grow,y-14*grow-a*12,28*grow,20*grow);
          // Each stone flies up, out and down again.
          const fly=clamp(a/(.4+.25*noise(i,24))),up=4*fly*(1-fly)*(24+34*noise(i,25));
          const u=e.x+(x-e.x)*(.6+.55*fly),v=e.y+(y-e.y)*(.6+.55*fly);
          g.globalAlpha=clamp((.75-a)/.2);
          const big=i%3?1:1.5;
          g.drawImage(stone,u-6*big,v-up-10*big,12*big,10*big);
          if(i%2)leaf(g,x,y-8-Math.sin(Math.PI*clamp(a/.75))*(26+i%5*6));
          g.restore();
        }});
      }
      return list;
    }
    // The clouds part over the place and light comes down between them.
    function sky(g,x,y,a,still) {
      const open=still?1:clamp(a/.35),show=clamp(a*7)*clamp((.62-a)/.2),top=y-168;
      g.globalAlpha=still?.5:show;
      g.fillStyle='#fff0b020';
      for(const half of [62,42,20]) {
        const w=Math.round(half*(.2+.8*open));
        g.fillRect(x-w,top,w*2,168);
      }
      const apart=18+46*open*(2-open);
      for(const s of [-1,1]) {
        puff(g,x+s*apart,top,1.15,s);puff(g,x+s*(apart+34),top+12,.8,-s);
      }
    }
    // Over everything: the hand comes down out of the sky, lands at the blow, holds, and goes to flakes.
    function fall(view,g,t,e) {
      const a=age(t,e),still=calm(),{gold,light,crumbs,flakes}=hand();
      if(e.type==='cast') {
        const x=e.tx,y=e.ty;
        if(still||a<.62)sky(g,x,y,a,still);
        // Once the blow is told, its own picture takes over.
        if(a<SHOWS||view.effects?.some(o=>o.spell===e.spell&&o.type==='blow'&&o.id===e.id&&o.start>=e.start))return;
        const q=clamp((a-SHOWS)/(buddha.delay-SHOWS));
        if(still){const p=hidden(view,e,x,y);g.globalAlpha=p?.45:.6;show(g,p,x,y,(to,u,v)=>whole(to,gold,u,v));return}
        // Faint and large high above, then ever faster.
        const high=HIGH*(1-q**2.4),size=1+.4*high/HIGH;
        // See-through if he is under it now or will be.
        const under=hidden(view,e,x,y-high)||hidden(view,e,x,y),thin=under?.55:1,solid=(.2+.8*clamp(q*1.3))*thin;
        // Trails of light behind it.
        const long=26+120*q;
        g.fillStyle='#fff3b8';
        for(let i=0;i<9;i++) {
          const u=(i-4)*19+(noise(i,31)-.5)*10,v=y-high-78*size+Math.abs(i-4)*9+noise(i,32)*18;
          for(let k=0;k<3;k++) {
            g.globalAlpha=solid*(.5-k*.15)*clamp(q*3);
            g.fillRect(Math.round(x+u*size),Math.round(v-long*(k+1)/3),i%2?2:4,Math.round(long/3));
          }
        }
        if(!under&&q>.35&&q<.97)for(let k=2;k>0;k--) {
          g.globalAlpha=(.3-k*.09)*thin*clamp((q-.35)*4);
          place(g,light,x,y-high-k*26*q,size);
        }
        g.globalAlpha=solid*.8;
        glow(g,x,y-high,100*size,'#ffd25a58');
        g.globalAlpha=solid;
        show(g,under,x,y-high,(to,u,v)=>whole(to,gold,u,v,size));
        return;
      }
      const {x,y}=e,under=hidden(view,e,x,y),thin=under?.55:1;
      // The blow shakes the picture, by the means the stage already has.
      if(!still&&a<.08&&!view.quake)view.quake={x,y,start:e.start,duration:.34};
      if(a<.16) {
        g.globalAlpha=(1-a/.16)*(under?.35:1);
        glow(g,x,y,e.radius*1.2,'#fff4c4a0');
      }
      if(still) {
        if(a<.34){g.globalAlpha=clamp((.34-a)/.12)*.6*thin;show(g,under,x,y,(to,u,v)=>whole(to,gold,u,v))}
        return;
      }
      // Pressed hard into the ground for a moment.
      const press=a<.07?1-a/.07:0,sx=1+.07*press,sy=1-.08*press;
      if(a<HOLD) {
        g.globalAlpha=thin;show(g,under,x,y,(to,u,v)=>whole(to,gold,u,v,sx,sy));
        if(!under&&a<.11){g.globalAlpha=(1-a/.11)*.85;place(g,light,x,y,sx,sy)}
      } else if(a<GONE) {
        // It crumbles, and lifts a little as it goes.
        const q=(a-HOLD)/(GONE-HOLD),n=Math.min(crumbs.length-1,Math.floor(q*crumbs.length));
        g.globalAlpha=thin*(1-q*q*.8);
        show(g,under,x,y-q*8,(to,u,v)=>place(to,crumbs[n],u,v));
      }
      for(const [u,v,m,n] of flakes) {
        const own=(a-HOLD-m*.2)/(.34+n*.28);
        if(own<=0||own>=1)continue;
        const size=n>.55&&own<.6?6:n>.2?4:2;
        g.globalAlpha=clamp((1-own)*2)*thin;
        const at=x+u*(1+own*.3)+Math.sin(own*7+m*9)*5,up=y+v-own*(30+m*70);
        // None across the hero.
        if(under&&Math.abs(at-under.x)<24&&up>under.y-60&&up<under.y+8)continue;
        g.fillStyle=n>.7?'#fffbe0':n>.3?'#ffd45a':'#e19d1c';
        g.fillRect(Math.round(at/2)*2,Math.round(up/2)*2,size,Math.max(2,size-(own>.5?2:0)));
      }
    }

    return {
      hidden,show,grounds,lay,LEFT,
      spell:{
        duration:e=>e.type==='cast'?buddha.delay+.05:e.type==='blow'?LEFT:0,
        ground:markGround,pieces:dust,draw:fall
      },
      // The same hand, stout and upright, with a halo behind it. The skill bar asks for it before
      // any battle, so the large pictures are painted then and not at the first cast.
      icon(g) {
        hand();grounds();rubble();
        g.strokeStyle='#fff3b890';g.lineWidth=3;g.beginPath();g.arc(32,28,26,0,tau);g.stroke();
        g.drawImage(pixels(29,32,(i,j)=>metal(i,j,{size:.34,flat:.93,left:1,top:0,fat:1.12,trim:true})),3,1);
      }
    };
  })();

  // ---- The roar ----
  const roar=arcane[91],ROAR=.85,LION=48;
  // A guardian lion's head: a mane of flame, heavy brows, a broad nose and a mouth wide open.
  let head=null;
  function lion() {
    return head??=pixels(LION,LION,(x,y)=>{
      const dx=Math.abs(x+.5-LION/2),dy=y+.5-LION/2,d=Math.hypot(dx,dy),b=Math.atan2(dy,dx);
      const mane=19+4.5*Math.abs(Math.sin(b*6.5));
      if(d>mane)return null;
      if(d>mane-1.2)return DARK;
      // Two ears.
      const ear=Math.hypot(dx-12,dy+13);
      if(ear<5)return ear>3.6?DARK:ear<2?'#94580c':GOLD;
      const face=Math.hypot(dx/14,(dy-1)/15);
      if(face>1)return Math.floor((b+4)*9+d*.4)%2?'#c07c14':'#e59a1c';
      if(face>.92)return DARK;
      // Brows that rise outwards, and round eyes under them.
      if(dx>1&&dx<12&&Math.abs(dy+8.5+(dx-6)*.5)<1.6)return DARK;
      const eye=Math.hypot(dx-6,dy+4);
      if(eye<3.2)return eye<1.4?DARK:eye<2.4?'#fff8d8':DARK;
      if(Math.hypot(dx/4.2,(dy-1.5)/2.8)<1)return dy<1&&dx<2?'#ffe488':'#94580c';
      // The open mouth with two fangs above and two below.
      const mouth=Math.hypot(dx/8.5,(dy-9)/6);
      if(mouth<1) {
        if(Math.abs(dx-5)<1.6-(dy-5)*.3&&dy<8.5)return '#fff8e0';
        if(Math.abs(dx-4)<1.4+(dy-13)*.35&&dy>10.5)return '#fff8e0';
        return dy>11&&dx<3?'#c8502a':'#4a1406';
      }
      if(mouth<1.18)return DARK;
      return dy<-10&&dx<2?PALE:dx>10||dy>12?'#eeb02c':GOLD;
    });
  }
  // Rings of golden sound race out from where he stood, once.
  function soundGround(view,g,t,e) {
    const a=age(t,e),still=calm();
    g.globalAlpha=clamp((ROAR-a)/.4);
    glow(g,e.cx,e.cy,e.radius*(still?1:clamp(a/.3)),'#ffc84038');
    for(let n=0;n<3;n++) {
      const own=a-n*.09;
      if(!still&&(own<0||own>.55))continue;
      const q=still?1-n*.22:clamp(own/.4),out=still?q:q*(2-q),r=20+(e.radius-20)*out;
      g.globalAlpha=still?clamp((ROAR-a)/.4):clamp((.55-own)/.25);
      oval(g,e.cx,e.cy,r,'#c98a1c',5);oval(g,e.cx,e.cy,r,n?GOLD:PALE,2);
    }
    // A thinner one goes on as far as the soldiers hear him.
    if(e.roused.length) {
      const q=still?1:clamp(a/.55);
      g.globalAlpha=clamp((ROAR-a)/.35)*.55;
      oval(g,e.cx,e.cy,e.far*q*(2-q),PALE,1.5);
    }
  }
  // The roar as it is seen now: a dome of golden crescent waves bursts out round him over cracked
  // ground. All of it is cut from assets/monkroar.png (dev mode only); without that sheet the older
  // rings, stars and lion are drawn. The layout of the sheet is told in
  // ../reference/monk-roar/tools/pack.py.
  art.sheet('monkroar',{monkroar:[0,0,1024,944]});
  const sheeted=()=>art.has('monkroar');
  const BURST=1.15;
  // Rectangles of the sheet: [left, top, width, height].
  const RING=[768,576,256,176],CRACKS=[0,768,256,176],FLASH=[256,768,64,64];
  const ROCKS=[[320,768,32,32],[352,768,32,32]];
  const dome=n=>[n%4*256,Math.floor(n/4)*192,256,192];
  const cloud=n=>[384+n*64,768,64,48];
  const crescent=n=>[256+n*40,848,40,40];
  const noise=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
  const ease=q=>q*(2-q);
  // One of them with its point (u, v) on (x, y), `sx` by `sy` world units to the pixel.
  function cut(g,[left,top,w,h],x,y,sx=1,sy=sx,alpha=1,u=w/2,v=h/2,sheet='monkroar') {
    if(alpha<=0)return;
    g.save();g.globalAlpha*=Math.min(1,alpha);g.translate(x,y);g.scale(sx,sy);
    g.drawImage(art.image(sheet),left,top,w,h,-u,-v,w,h);g.restore();
  }
  // The ring on the ground, its outer tips `r` across and as far down as a circle looks there.
  const ring=(g,x,y,r,alpha)=>cut(g,RING,x,y,r/124,r*SLANT/75,alpha);
  // The dome: eight frames of bursting, a moment whole, seven of breaking into sparks. Its foot in
  // a cell is at (128, 160), and its 248 pixels are as wide as the stun reaches.
  function crown(g,e,a,alpha) {
    const n=a<.2?Math.floor(a/.025):a<.44?7:Math.min(14,8+Math.floor((a-.44)/.07));
    const s=e.radius/124*(1+.05*clamp((a-.2)/.24));
    cut(g,dome(n),e.cx,e.cy,s,s*.9,alpha,128,160);
  }
  // Under everyone, so the hero, the raiders and their stun signs are never behind it.
  function burstGround(view,g,t,e) {
    const a=age(t,e),still=calm(),r=e.radius,x=e.cx,y=e.cy,left=clamp((BURST-a)/.35);
    g.globalAlpha=left;
    glow(g,x,y,r*(still?1:clamp(a/.18)),'#ffc84040');
    g.globalAlpha=1;
    const open=still?1:.45+.55*ease(clamp(a/.1));
    cut(g,CRACKS,x,y,r*open/122,r*open/122,clamp((BURST-a)/.55)*(still?.75:1));
    // The ring is as wide as the stun reaches within a seventh of a second, and stays so.
    ring(g,x,y,still?r:r*(.25+.75*ease(clamp(a/.14))),clamp((.85-a)/.3)*(still?.7:1));
    if(still) {
      const s2=r/124;
      cut(g,dome(7),x,y,s2,s2*.9,clamp((.8-a)/.3)*.55,128,160);
    } else crown(g,e,a,clamp((1-a)/.2));
    // A dark air round him, so that his yellow robe stands out of the light.
    g.save();g.globalAlpha=clamp((.75-a)/.25)*.8;glow(g,e.x,e.y-20,30,'#5a2604b0');g.restore();
    // The flash at his feet.
    if(!still)cut(g,FLASH,x,y+3,1+ease(clamp(a/.16)),.6+.4*ease(clamp(a/.16)),clamp((.24-a)/.12));
    // Where soldiers heard him, small waves go on as far as his voice carries.
    if(e.roused.length) {
      const q=still?1:ease(clamp(a/.55)),far=r+(e.far-r)*q;
      // A wave and its echo, each arc bulging away from him.
      for(const [back,strong] of [[0,.85],[20,.45]])for(let i=0;i<16;i++) {
        const b=i*tau/16;
        cut(g,crescent(i),x+Math.cos(b)*(far-back),y+Math.sin(b)*(far-back)*SLANT,.55,.48,
          clamp((.8-a)/.25)*(still?.7:1)*strong*clamp(a*8));
      }
    }
    // The blow of his voice shakes the picture, by the means the stage already has.
    if(!still&&a<.08&&!view.quake)view.quake={x,y,start:e.start,duration:.3};
  }
  // Dust driven outward and stones flung up, among the characters, and a flash on each foe that it
  // struck dumb. So many of each and no more, however many foes there are.
  function burstPieces(view,g,t,e) {
    const a=age(t,e),list=[];
    if(a<.18)for(const f of e.stunned.slice(0,30))list.push({y:f.y+1,draw() {
      cut(g,FLASH,f.x,f.y-20,calm()?.35:.3+a,undefined,clamp((.18-a)/.08));
    }});
    if(!calm())debris(list,g,a,e.cx,e.cy,e.radius);
    return list;
  }
  // The dust and stones of a blow at (cx, cy) whose ring is `r` across, `a` seconds after it. The
  // palm throws them up too.
  function debris(list,g,a,cx,cy,r) {
    if(a>=.95)return;
    // Dust rolls out past the rim, to the sides and the front; none behind the dome.
    if(a>=.08&&a<.72)for(let i=0;i<8;i++) {
      const b=[-.2,.3,.85,1.4,1.9,2.5,3,3.45][i]+noise(i)*.15;
      const out=r*(.75+.38*ease(clamp((a-.08)/.5))+noise(i+20)*.1);
      const x=cx+Math.cos(b)*out,y=cy+Math.sin(b)*out*SLANT,s=.6+.3*noise(i+40);
      const n=Math.min(7,Math.floor((a-.08)/.08));
      // Its tail trails back towards him.
      list.push({y,draw() {cut(g,cloud(n),x,y-6,Math.cos(b)>0?-s:s,s,.85)}});
    }
    for(let i=0;i<12;i++) {
      const long=.55+.3*noise(i+60),q=a/long;
      if(q>=1)continue;
      const b=i*tau/12+.55+noise(i+70)*.3,out=r*(.3+(.5+.35*noise(i+80))*ease(q));
      const x=cx+Math.cos(b)*out,y=cy+Math.sin(b)*out*SLANT;
      const up=4*q*(1-q)*(28+40*noise(i+90)),s=.22+.2*noise(i+100);
      list.push({y,draw() {cut(g,ROCKS[i%2],x,y-up-4,i%4<2?s:-s,s,clamp((1-q)*4))}});
    }
  }
  // Over everyone, faint and brief: the wave washes across a crowd that would else hide it, and
  // its front sweeps outward. Hero, raiders and stun signs show through.
  function wash(view,g,t,e) {
    const a=age(t,e);
    if(calm()||a>=.55)return;
    crown(g,e,a,.18*clamp((.55-a)/.2));
    if(a<.22)ring(g,e.cx,e.cy,e.radius*(.45+.55*ease(a/.22)),(1-a/.22)*.4);
  }

  // A star over each foe that it struck dumb; there may be hundreds, so only so many.
  function starred(view,g,t,e) {
    const a=age(t,e);
    if(a>=.45)return [];
    return e.stunned.slice(0,30).map(f=>({y:f.y+1,draw() {
      g.save();g.globalAlpha=clamp((.45-a)/.2);spark(g,f.x,f.y-36);g.restore();
    }}));
  }
  // The lion of light, above him for a moment.
  function lionHead(view,g,t,e) {
    const a=age(t,e),still=calm();
    if(a>=.6)return;
    const size=still?.9:.6+.35*clamp(a/.18)+.12*clamp((a-.18)/.42),x=e.x,y=e.y-92;
    g.globalAlpha=clamp(a*14)*clamp((.6-a)/.3)*.75;
    glow(g,x,y,58*size,'#ffd25a80');
    g.translate(x,y);g.scale(size,size);
    g.drawImage(lion(),-LION,-LION);
    // Two arcs of sound leave its mouth.
    g.strokeStyle=PALE;g.lineWidth=2;
    for(let n=0;n<2;n++) {
      const r=34+n*12+(still?0:a*50);
      for(const mid of [0,Math.PI]) {g.beginPath();g.arc(0,16,r,mid-.4,mid+.4);g.stroke()}
    }
  }

  // ---- The palm, from its sheet ----
  // A great golden palm leaves the monk's hand, grows as it flies and slams down on the place at the
  // blow, while the Buddha rises faded behind it. Cut from assets/monkpalm.png (layout in
  // ../reference/nhu-lai/tools/pack.py); the dust, stones and cracked ground are the roar's.
  art.sheet('monkpalm',{monkpalm:[0,0,768,384]});
  const palmSheeted=()=>art.has('monkpalm')&&sheeted();
  const sheetPalm=(()=>{
    const skill=arcane[92];
    const BUDDHA=[0,0,256,256],HAND=[256,0,192,240],burst=n=>[n*192,256,192,128];
    // World units to the pixel, of the hand and of the Buddha; how far below the middle of the
    // struck circle the wrist stands; when the hand leaves him; how long it stands and lingers.
    const PIX=.75,GREAT=1.15,BASE=44,FROM=.12,HOLD=.2,GONE=.5;
    // The wrist is at (96, 232) of the hand's cell; its middle lies this far above it in the world.
    const MID=84;
    // The point of a picture kept on the screen, if the place is on it or just off: `up` is how much of
    // the picture stands above that point, `side` to each side. It moves no further than `most`.
    function kept(view,tx,ty,x,y,side,up,most) {
      const c=view.camera,W=view.g.canvas.width/2,H=view.g.canvas.height/2;
      if(!c||tx<c.x-60||tx>c.x+W+60||ty<c.y-60||ty>c.y+H+60)return {x,y};
      return {x:Math.max(c.x+side,Math.min(c.x+W-side,x)),y:Math.min(y+most,Math.max(c.y+up,y))};
    }
    const base=(view,x,y)=>kept(view,x,y,x,y+BASE,58,192,110);
    function hand(g,x,y,size,flip,alpha,sy=1) {
      cut(g,HAND,x,y,flip*size*PIX,size*PIX*sy,alpha,96,232,'monkpalm');
    }
    // The hand with its wrist at (x, y), opened round the hero where it lies over him.
    function solid(view,g,e,x,y,size,flip,alpha,sy=1) {
      const mid=y-MID*size,under=palmArt.hidden(view,e,x,mid);
      g.save();g.globalAlpha=under?.6:1;
      palmArt.show(g,under,x,mid,(to,u,v)=>{to.imageSmoothingEnabled=false;hand(to,u,v+MID*size,size,flip,alpha,sy)});
      g.restore();
    }
    // Where the flying hand is, `q` of its way: off the monk's hand, up in an arc and down on the place.
    function flight(view,e,q) {
      const dx=e.tx-e.x,dy=e.ty-e.y,far=Math.hypot(dx,dy)||1,end=base(view,e.tx,e.ty);
      const sx=e.x+dx/far*34,sy=e.y-6+dy/far*14,p=Math.max(0,q)**1.45,size=.24+.76*p;
      return {x:sx+(end.x-sx)*p,y:sy+(end.y-sy)*p-Math.sin(Math.PI*p)*52,size};
    }
    // The Buddha, faded, behind the place. `over` paints him again very faintly above the crowd.
    function buddhaAt(view,g,x,y,alpha,rise) {
      const at=kept(view,x,y,x,y-4,124,272,200);
      cut(g,BUDDHA,at.x,at.y+rise,GREAT,GREAT,alpha,128,240,'monkpalm');
    }
    function buddha(view,g,e,a,strength) {
      const still=calm();
      if(e.type==='cast') {
        const show=clamp((a-.06)/.36);
        buddhaAt(view,g,e.tx,e.ty,show*strength,still?0:22*(1-ease(clamp(a/.55))));
      } else buddhaAt(view,g,e.x,e.y,clamp((1.15-a)/.6)*strength,0);
    }
    const landed=(view,e)=>view.effects?.some(o=>o.spell===e.spell&&o.type==='blow'&&o.id===e.id&&o.start>=e.start);

    // Under everyone: the Buddha, the seal that warns where the palm will fall, then the cracked
    // ground and the ring of force.
    function ground(view,g,t,e) {
      const a=age(t,e),still=calm(),r=e.radius,size=r/skill.area,{seal,rings}=palmArt.grounds();
      if(e.type==='cast') {
        if(landed(view,e))return;
        const x=e.tx,y=e.ty,open=still?1:ease(clamp(a/.25));
        buddha(view,g,e,a,.55);
        g.globalAlpha=clamp(a*9);
        glow(g,x,y,r*open*1.05,'#ffc44048');
        g.globalAlpha*=.8;
        palmArt.lay(g,seal,x,y,size*(.35+.65*open));
        g.globalAlpha=clamp(a*9);
        g.fillStyle='#fffdf0';
        for(let i=0;i<8;i++) {
          const b=i*tau/8+(still?0:a*2.4);
          g.fillRect(Math.round(x+Math.cos(b)*r*open)-2,Math.round(y+Math.sin(b)*r*open*SLANT)-2,4,4);
        }
        return;
      }
      const {x,y}=e,left=clamp((palmArt.LEFT-a)/.45);
      buddha(view,g,e,a,.55);
      g.globalAlpha=left*(1-clamp((a-.25)/.6)*.7);
      glow(g,x,y,r*.85,'#ffb82a60');
      if(!still&&a<.16){g.globalAlpha=1-a/.16;palmArt.lay(g,seal,x,y,size)}
      g.globalAlpha=1;
      const open=still?1:.45+.55*ease(clamp(a/.1));
      cut(g,CRACKS,x,y,r*open/122,r*open/122,left);
      if(a<.55) {
        g.globalAlpha=clamp((.55-a)/.3);
        const n=still?rings.length-1:Math.min(rings.length-1,Math.floor(a/.05));
        palmArt.lay(g,rings[n],x,y,size*(still?1:1+Math.max(0,a-.25)*.25));
      }
    }
    // Dust and stones among the characters.
    function pieces(view,g,t,e) {
      const a=age(t,e),list=[];
      if(e.type==='blow'&&!calm())debris(list,g,a,e.x,e.y,e.radius);
      return list;
    }
    // Streaks of light drawn out behind the flying hand.
    function streaks(g,from,to,alpha) {
      const dx=to.x-from.x,dy=to.y-from.y,far=Math.hypot(dx,dy);
      if(far<8)return;
      g.save();g.translate(from.x,from.y-MID*from.size);g.rotate(Math.atan2(dy-MID*(to.size-from.size),dx));
      const long=Math.round(far);
      for(let i=0;i<7;i++) {
        const off=Math.round((i-3)*17*to.size+(noise(i+200)-.5)*8),end=Math.round(long*(.55+.35*noise(i+210)));
        g.fillStyle=i%3?'#ffd45a':'#fff6b0';
        g.globalAlpha=alpha*.3;g.fillRect(0,off,end,2);
        g.globalAlpha=alpha*.75;g.fillRect(Math.round(end*.55),off,Math.round(end*.45),i%2?2:3);
      }
      g.restore();
    }
    // Over everyone: the hand on its way, and at the blow the burst, the hand standing and its fading.
    function draw(view,g,t,e) {
      const a=age(t,e),still=calm();
      if(e.type==='cast') {
        if(landed(view,e))return;
        // A breath of the Buddha over the crowd, so that a packed road does not hide him.
        buddha(view,g,e,a,.18);
        // Turned the way it flies. The blow tells no side, so the view keeps it for that.
        const flip=(view.palmSides??=new Map()).set(e.id,e.tx<e.x?-1:1).get(e.id);
        if(still) {
          const end=base(view,e.tx,e.ty);
          solid(view,g,e,end.x,end.y,1,flip,.55*clamp(a*6));
          return;
        }
        // The flash at his palm.
        const start=flight(view,e,0);
        if(a<.3)cut(g,FLASH,start.x,start.y-18,.5+a*2,undefined,clamp((.3-a)/.12));
        if(a<FROM)return;
        const q=clamp((a-FROM)/(skill.delay-FROM)),now=flight(view,e,q);
        streaks(g,flight(view,e,q*.35),now,clamp(q*3));
        // Fainter copies of itself trail behind.
        for(let k=3;k>0;k--) {
          const old=q-k*.18;
          if(old<=0)continue;
          const was=flight(view,e,old);
          solid(view,g,e,was.x,was.y,was.size,flip,.52-k*.11);
        }
        solid(view,g,e,now.x,now.y,now.size,flip,.75+.2*q);
        return;
      }
      const {x,y}=e,at=base(view,x,y),flip=view.palmSides?.get(e.id)??1,under=palmArt.hidden(view,e,x,at.y-MID);
      if(!still&&a<.08&&!view.quake)view.quake={x,y,start:e.start,duration:.34};
      if(a<.45)buddha(view,g,e,a,.18*clamp((.45-a)/.15));
      if(a<.16) {
        g.globalAlpha=(1-a/.16)*(under?.35:1);
        glow(g,x,y,e.radius*1.2,'#fff4c4a0');
        g.globalAlpha=1;
      }
      if(still) {
        if(a<.34)solid(view,g,e,at.x,at.y,1,flip,clamp((.34-a)/.12)*.6);
        return;
      }
      // The burst behind the hand, in four frames.
      // It is thin where the hero stands in it.
      const near=view.pos?.get('me'),over=near&&((near.x-x)/(e.radius*1.3))**2+((near.y-24-y)/e.radius)**2<1;
      if(a<.3)cut(g,burst(a<.06?0:a<.12?1:a<.2?2:3),x,y+14,e.radius/110,e.radius/110,(over?.4:.85)*clamp((.3-a)/.08),96,100,'monkpalm');
      // Pressed hard into the ground, then it stands a moment, lifts and fades.
      const press=a<.07?1-a/.07:0;
      if(a<HOLD)solid(view,g,e,at.x,at.y,1+.08*press,flip,.95,1-.12*press);
      else if(a<GONE) {
        const q=(a-HOLD)/(GONE-HOLD);
        solid(view,g,e,at.x,at.y-18*q,1,flip,.95*(1-q)**1.4);
      }
      // Flakes of light go up from it; none across the hero.
      for(let i=0;i<36;i++) {
        const own=(a-HOLD-noise(i+300)*.22)/(.35+.3*noise(i+310));
        if(own<=0||own>=1)continue;
        const u=at.x+(noise(i+320)-.5)*96+Math.sin(own*7+i)*5,v=at.y-10-noise(i+330)*140-own*(30+noise(i+340)*60);
        if(under&&Math.abs(u-under.x)<24&&v>under.y-60&&v<under.y+8)continue;
        g.globalAlpha=clamp((1-own)*2);
        g.fillStyle=i%5===0?'#fffdf0':i%2?'#ffd45a':'#ee8a10';
        const s=noise(i+350)>.6&&own<.6?4:2;
        g.fillRect(Math.round(u/2)*2,Math.round(v/2)*2,s,s);
      }
    }
    return {ground,pieces,draw};
  })();
  // ---- The bell ----
  // A temple bell of gold, painted once in pixels of two units: solid as it drops, then glass around him.
  const bell=arcane[90],DROP=.2,TURNS=.36,OPEN=.62;
  // In pixels: the sprite, where the middle of the lip's ring lies in it, the height of the body and
  // how much of a ring shows from above.
  const BW=34,BH=44,MID=17,FOOT=38,CROWN=29,TIP=.3;
  // Its radius at `h` above the lip: flared below, a little waisted, domed on top.
  const girth=h=>h<2?16:h<8?13+3*((8-h)/6)**2:h<21?13-(h-8)/13:12*Math.sqrt(1-clamp((h-21)/(CROWN-21))**2.4);
  // The point of the near side that shows at (dx, sy) from the middle of the lip.
  function near(dx,sy) {
    const a=Math.abs(dx);
    if(a>=16||sy>TIP*Math.sqrt(256-a*a))return null;
    const at=h=>-h+TIP*Math.sqrt(Math.max(0,girth(h)**2-a*a));
    let low=0,high=CROWN;
    for(let i=0;i<20;i++) {const h=(low+high)/2;if(girth(h)>a&&at(h)>sy)low=h;else high=h}
    return Math.abs(at(low)-sy)<.6?{h:low,r:girth(low)}:null;
  }
  const TONES=['#734006','#94580c','#b47612','#d8961e','#f2b830','#ffd45a'];
  // Metal lit from the upper left: a bright streak there, a dark flank and a thin light back off the far edge.
  function lit(u,h) {
    const slope=(girth(h-.4)-girth(h+.4))/.8,flat=1/Math.hypot(1,slope);
    const light=flat*(-.6*u+.6*Math.sqrt(1-u*u))+.5*slope*flat;
    if(Math.abs(u+.5)<.08)return PALE;
    if(Math.abs(u+.5)<.17)return '#ffe488';
    if(u>.74&&u<.88)return TONES[2];
    return TONES[light<.1?0:light<.34?1:light<.57?2:light<.76?3:light<.93?4:5];
  }
  // What the near side shows there, and how strong it stays once the bell is glass:
  // [colour, in the middle, at the edge].
  function skin(h,r,u) {
    const turn=Math.asin(u),s=turn*r,shade=lit(u,h),dim=u>.45?TONES[0]:TONES[1];
    // The scalloped lip and the thick rim over it.
    if(h<1.7*Math.abs(Math.sin(turn*4)))return null;
    if(h<3.4)return [u>.6?TONES[2]:u>.2?TONES[3]:h>2.3?'#ffe488':TONES[4],.8,.95];
    if(h<4.6)return [DARK,.6,.9];
    // Two ornamental bands: a fret of gold on dark, and a row of beads.
    if(h>=5.6&&h<9) {
      if(h<6.4||h>=8.3)return [shade,.34,.9];
      const step=((Math.floor(s/1.25)%4)+4)%4,gold=step<2?h>=7.4===(step===0):step===2;
      return [gold?shade:dim,.2,.75];
    }
    if(h>=22.4&&h<25.2) {
      if(h<23.2||h>=24.4)return [shade,.34,.9];
      return [((Math.floor(s/1.3)%2)+2)%2?'#ffe488':dim,.13,.75];
    }
    // Lotus petals hang over the dome.
    if(h>=25.2) {
      const petal=Math.abs(Math.sin(turn*5));
      return [Math.abs(h-25.6-2.2*petal)<.55?DARK:shade,.34,.85];
    }
    if(h>=9&&h<17.4) {
      // The boss that is struck, a lotus, in the panel that faces us.
      const d=Math.hypot(s,(h-13.2)*1.05);
      if(d<1.3)return [PALE,.2,.2];
      if(d<2.4)return [TONES[1],.14,.14];
      if(d<3.9)return [Math.floor((Math.atan2(h-13.2,s)+4)*8/tau)%2?PALE:TONES[4],.18,.18];
      if(d<4.8)return [DARK,.16,.16];
    }
    // Raised ribs part the panels, each framed by a groove.
    const rib=Math.abs(Math.abs(turn)-(Math.abs(turn)<.78?.42:1.12))*r;
    if(h>=9&&h<22.4) {
      if(rib<.8)return [u<0?TONES[5]:TONES[3],.2,.8];
      if(rib<1.7&&h<17.4||Math.abs(h-17.8)<.5)return [dim,.14,.65];
    }
    return [shade,.045,.6];
  }
  // The loop it hangs by, its left half from the far side to the middle: two dragon heads with horns
  // and open jaws, their arched necks and the pearl between them. H lit, G gold, D dark.
  const LOOP=['.......HH','.......HG','..H.....G','...H..HHH','...GHHGGG','.HHGGGG..','HGDGGG...',
    'GGGGGG...','DD.GGG...','GG.GGGHHH','..GGGGGGG'];
  function hanger(dx,sy) {
    const c=LOOP[Math.floor(sy)+39]?.[8-Math.floor(Math.abs(dx))];
    return c==='H'?PALE:c==='D'?DARK:c==='G'?dx<0?TONES[5]:TONES[3]:null;
  }
  let sprites=null;
  function bellArt() {
    if(sprites)return sprites;
    const cells=Array.from({length:BH},()=>Array(BW).fill(null));
    const put=(x,y,c,alpha,kind)=>{if(x>=0&&x<BW&&y>=0&&y<BH)cells[y][x]={c,alpha,kind}};
    for(let y=0;y<BH;y++)for(let x=0;x<BW;x++) {
      const dx=x+.5-MID,sy=y+.5-FOOT,p=near(dx,sy);
      if(p) {
        const u=Math.max(-1,Math.min(1,dx/p.r)),own=skin(p.h,p.r,u);
        if(own)put(x,y,own[0],own[1]+(own[2]-own[1])*Math.abs(u)**3,own[2]>.86?'trim':'body');
      }
      const loop=hanger(dx,sy);
      if(loop)put(x,y,loop,.95,'trim');
    }
    // Two rows of raised bosses, lit above and shadowed below.
    for(const [h,shift] of [[19.2,0],[21,.5]])for(let n=-4;n<=4;n++) {
      const turn=(n+shift)*.3;
      if(Math.abs(turn)>1.25)continue;
      const r=girth(h),x=Math.round(MID+r*Math.sin(turn)-1),y=Math.round(FOOT-h+TIP*r*Math.cos(turn)-1);
      const strong=.26+.6*Math.abs(Math.sin(turn))**3;
      put(x,y,PALE,strong,'body');put(x+1,y,TONES[5],strong,'body');
      put(x,y+1,TONES[3],strong,'body');put(x+1,y+1,DARK,strong,'body');
    }
    // The dark outline, and inside it at the flanks a rim of gold that keeps the glass its shape.
    const full=(x,y)=>!!cells[y]?.[x],edge=(x,y)=>full(x,y)&&around.some(([i,j])=>!full(x+i,y+j));
    const lines=[],rims=[];
    for(let y=0;y<BH;y++)for(let x=0;x<BW;x++)if(full(x,y)) {
      if(edge(x,y))lines.push([x,y]);
      else if(around.some(([i,j])=>edge(x+i,y+j)))rims.push([x,y]);
    }
    for(const [x,y] of lines)cells[y][x]={c:DARK,alpha:.95,kind:'line'};
    for(const [x,y] of rims)cells[y][x]={c:x<MID?PALE:GOLD,alpha:.8,kind:'trim'};
    const hex=n=>Math.round(clamp(n)*255).toString(16).padStart(2,'0');
    const sprite=colour=>pixels(BW,BH,(x,y)=>cells[y][x]&&colour(cells[y][x]));
    // Behind him: the far wall as a golden air, the far edge of the lip and of the two bands.
    const far=(dx,h)=>{
      const r=girth(h);
      return Math.abs(dx)<r?Math.round(FOOT-h-TIP*Math.sqrt(r*r-dx*dx)):-9;
    };
    const back=pixels(BW,BH,(x,y)=>{
      const dx=x+.5-MID,lip=far(dx,0);
      if(y===lip)return '#ffd45ac0';
      if(y===lip+1||y===lip-1)return '#8a520890';
      if(y===far(dx,7)||y===far(dx,23.8))return '#eeb02c50';
      return cells[y][x]&&y<FOOT?'#ffb82014':null;
    });
    return sprites={
      back,
      gold:sprite(o=>o.c),
      glass:sprite(o=>o.c+hex(o.alpha)),
      // Only its outline, lip and bands, for the gleam as it rings.
      ring:sprite(o=>o.kind==='line'?GOLD:o.kind==='trim'?PALE:null),
      light:sprite(()=>PALE)
    };
  }
  // Six small seals that circle the lip, each a character of thin strokes in a dark edge.
  const SEALS=['#####|..#..|.###.|..#..|#####','..#..|#####|#.#.#|#####|..#..','..#..|#.#.#|#.#.#|#.#.#|#####',
    '#####|..#..|#####|.#.#.|#...#','#####|#...#|#.#.#|#...#|#####','.#...|..#..|#...#|#.#.#|#.###'].map(s=>s.split('|'));
  let seals=null;
  const seal=n=>(seals??=SEALS.map(rows=>pixels(7,7,(x,y)=>{
    const on=(i,j)=>rows[j-1]?.[i-1]==='#';
    if(on(x,y))return y<3?PALE:y<5?GOLD:'#eeb02c';
    return around.some(([i,j])=>on(x+i,y+j))?DARK+'e0':null;
  })))[n%SEALS.length];
  // Those of one half of their circle: `side` -1 behind him, 1 before him.
  function circle(g,x,y,t,side,show) {
    for(let n=0;n<8;n++) {
      const b=n*tau/8+(calm()?.35:t*.5),depth=Math.sin(b);
      if((depth<0?-1:1)!==side)continue;
      g.save();g.globalAlpha*=show*(side<0?.55:.95);
      g.drawImage(seal(n),Math.round(x+Math.cos(b)*42)-7,Math.round(y-2+depth*14)-7);
      g.restore();
    }
  }
  // The picture `name` standing on (x, y); `wide` and `tall` press it against its lip.
  function stand(g,name,x,y,wide=1,tall=1) {
    const low=y+10,w=BW*2*wide,h=BH*2*tall;
    g.drawImage(bellArt()[name],Math.round(x-MID*2*wide),Math.round(low-(FOOT*2+10)*tall),w,h);
  }
  // A ring of chunky pixels on the ground, or the part of it from `from` to `to`.
  function beads(g,x,y,r,c,size,from=0,to=tau,slant=SLANT) {
    const n=Math.ceil((to-from)*Math.max(1,r)/4);
    g.fillStyle=c;
    for(let i=0;i<n;i++) {
      const b=from+(to-from)*(i+.5)/n;
      g.fillRect(Math.round((x+Math.cos(b)*r)/2)*2-size/2,Math.round((y+Math.sin(b)*r*slant)/2)*2-size/2,size,size);
    }
  }
  function bellBack(g,x,y,show,t) {
    g.save();g.globalAlpha*=show;
    circle(g,x,y,t,-1,1);
    stand(g,'back',x,y);
    g.restore();
  }
  // Before him: the glass, a band of light that crosses it now and then, and the seals.
  // `struck` from 0 to 1 makes it gleam and sound.
  function bellFront(g,x,y,show,t,struck) {
    const s=clamp(struck),still=calm();
    g.save();g.globalAlpha*=show;
    stand(g,'glass',x,y);
    const sweep=(t%2.6)/1.1;
    if(!still&&sweep<1) {
      g.save();g.globalAlpha*=.5*Math.sin(Math.PI*sweep);
      // Strips of the pale silhouette, each a step to the left of the one above, so the band slants.
      for(let row=0;row<BH;row+=4) {
        const col=Math.round(sweep*(BW+14))-Math.floor(row/4);
        const a=Math.max(0,col),b=Math.min(BW,col+4),tall=Math.min(4,BH-row);
        if(b>a)g.drawImage(bellArt().light,a*2,row*2,(b-a)*2,tall*2,
          Math.round(x-MID*2)+a*2,Math.round(y-FOOT*2)+row*2,(b-a)*2,tall*2);
      }
      g.restore();
    }
    if(s>0) {
      g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=.28*s;stand(g,'glass',x,y);g.restore();
      g.save();g.globalAlpha*=.75*s;stand(g,'ring',x,y);g.restore();
      // Its voice leaves both flanks.
      g.save();g.globalAlpha*=still?.7:clamp(s*1.6);
      const reach=still?42:36+18*(1-s);
      for(const mid of [0,Math.PI]) {
        beads(g,x,y-24,reach,DARK+'c0',8,mid-.5,mid+.5,1);
        beads(g,x,y-24,reach,PALE,4,mid-.5,mid+.5,1);
      }
      g.restore();
    }
    circle(g,x,y,t,1,1);
    g.restore();
  }
  // Flakes of gold break off and rise through its last second.
  function flakes(g,x,y,left) {
    const gone=1-left;
    if(calm()||gone<=0)return;
    for(let i=0;i<18;i++) {
      const q=(gone-i*7%18/30)/.45;
      if(q<=0||q>=1)continue;
      const u=Math.sin(i*2.4),fx=Math.round((x+u*(26+10*q))/2)*2,fy=Math.round((y-6-i*19%46-34*q)/2)*2;
      // A thin shard of two steps, leaning one way or the other.
      const lean=i%2?2:-2,long=i%3?4:6;
      g.save();g.globalAlpha*=1-q*q;
      g.fillStyle=DARK;g.fillRect(fx-2,fy-2,6,long+4);g.fillRect(fx+lean-2,fy+long-2,6,6);
      g.fillStyle=i%3?GOLD:PALE;g.fillRect(fx,fy,2,long);g.fillRect(fx+lean,fy+long,2,2);
      g.restore();
    }
  }
  let puff=null;
  const dustPuff=()=>puff??=pixels(8,6,(x,y)=>{
    const d=Math.min(Math.hypot(x-2,y-3.5),Math.hypot(x-4,y-2)*.8,Math.hypot(x-5.5,y-3.5)*1.1);
    return d<.9?'#ead29a':d<1.6?'#c8a668':d<2.1?'#7a5a28b0':null;
  });
  // Under everyone: its shadow, then the dust it throws out and two rings of its voice.
  function lands(view,g,t,e) {
    const a=age(t,e),still=calm(),q=still?1:clamp(a/DROP);
    if(a>=OPEN)return;
    g.save();g.globalAlpha=(.2+.35*q)*clamp((OPEN-a)/.2);g.fillStyle='#1a0c00';
    g.beginPath();g.ellipse(e.x,e.y+1,34*(.45+.55*q),34*(.45+.55*q)*TIP+1,0,0,tau);g.fill();
    g.restore();
    if(a<DROP&&!still)return;
    const after=still?.1:a-DROP;
    glow(g,e.x,e.y,70,'#ffc84040');
    for(let n=0;n<2;n++) {
      const own=after-n*.09;
      if(own<0||still&&n)continue;
      const go=still?.45:clamp(own/.33),r=34+64*go*(2-go);
      g.save();g.globalAlpha=still?.6*clamp((OPEN-a)/.2):clamp((.36-own)/.2);
      beads(g,e.x,e.y+4,r,DARK,6);beads(g,e.x,e.y+2,r,n?GOLD:PALE,4);
      g.restore();
    }
    if(still||after>=.36)return;
    const out=1-(1-after/.36)**2;
    g.save();g.globalAlpha=clamp((.36-after)/.2);
    for(let i=0;i<14;i++) {
      const b=i*tau/14+.2+i*5%3*.09,far=34+(16+i*7%4*9)*out,w=i%3?16:10;
      g.drawImage(dustPuff(),Math.round(e.x+Math.cos(b)*far)-w/2,Math.round(e.y+Math.sin(b)*far*.5-4-out*(4+i%4*3)),w,w*3/4);
    }
    g.restore();
  }
  // The bell drops into place at the cast, rings, and turns to glass; after that `worn` draws it.
  function drops(view,g,t,e) {
    const a=age(t,e);
    if(a>=OPEN)return;
    const still=calm(),q=clamp(a/DROP),high=still?0:150*(1-q*q),y=e.y-high;
    const glass=clamp((a-TURNS)/(OPEN-TURNS)),landed=still?0:a-DROP;
    const press=landed>0&&landed<.12?Math.sin(Math.PI*landed/.12):0;
    const flash=still||landed<0?0:clamp(1-landed/.16);
    if(flash>0) {
      g.save();g.globalAlpha=flash;glow(g,e.x,e.y-28,68,'#ffc84090');g.restore();
    }
    if(glass>0)bellBack(g,e.x,e.y,glass,t);
    // Lines of speed above it as it falls.
    if(!still&&q<1) {
      g.save();g.globalAlpha=.25+.5*q;g.fillStyle=PALE;
      for(const [dx,up,long] of [[-26,62,22],[-14,78,34],[2,88,28],[16,76,38],[26,60,18]])
        g.fillRect(e.x+dx,Math.round(y-up-long*q),2,Math.round(long*q));
      g.restore();
    }
    g.save();g.globalAlpha=(still?.85:clamp(.35+a*9))*(1-glass*glass);
    stand(g,'gold',e.x,y,1+.13*press,1-.1*press);
    if(flash>0) {
      g.globalCompositeOperation='lighter';g.globalAlpha*=.3*flash;
      stand(g,'gold',e.x,y,1+.13*press,1-.1*press);
    }
    g.restore();
    if(glass>0)bellFront(g,e.x,e.y,glass,t,0);
    if(flash>0) {
      g.save();g.globalAlpha=flash;
      spark(g,e.x-34,e.y-34,9);spark(g,e.x+31,e.y-52,7);spark(g,e.x+38,e.y-8,6);
      g.restore();
    }
  }
  const since=p=>bell.time-p.aegis;
  // It fades out over its last second.
  const lasting=p=>clamp(p.aegis);
  // How hard it rings from a blow, and the small shiver that goes with it.
  const rung=p=>clamp((p.hit||0)/.2);
  const shiver=(t,p)=>!calm()&&rung(p)>.35?Math.floor(t*28)%2*4-2:0;
  (VK.worn??=[]).push({
    on:p=>p.school===6&&p.aegis>0&&p.hp>0,
    back:(g,t,x,y,p)=>{if(since(p)>=OPEN-.02)bellBack(g,x+shiver(t,p),y,lasting(p),t)},
    front:(g,t,x,y,p)=>{
      if(since(p)<OPEN-.02)return;
      // It grows thin as it ends, while the flakes that leave it stay bright.
      bellFront(g,x+shiver(t,p),y,lasting(p),t,rung(p));
      flakes(g,x,y,p.aegis);
    }
  });

  // ---- The roused soldiers ----
  // A small golden mark at the feet of each, for as long as he is roused: one path for all of them.
  VK.worn.push({
    on:p=>p.school===6,
    floor(view,g) {
      const men=view.siege?.defense?.allies;
      if(!men?.some(a=>a.rally>0))return;
      g.save();g.beginPath();
      for(const a of men)if(a.rally>0&&a.hp>0&&!(a.down>0)) {
        const x=Math.round(a.x),y=Math.round(a.y);
        g.moveTo(x+11,y);g.ellipse(x,y,11,5,0,0,tau);
        // An arrow head pointing up on either side.
        for(const at of [x-14,x+14]){g.moveTo(at-3,y-2);g.lineTo(at,y-6);g.lineTo(at+3,y-2)}
      }
      g.strokeStyle='#5a3208b0';g.lineWidth=3;g.stroke();
      g.strokeStyle='#ffd45a';g.lineWidth=1.5;g.stroke();
      g.restore();
    }
  });

  (VK.spellArt??={})[90]={
    duration:e=>e.type==='cast'?OPEN:0,
    ground:lands,draw:drops
  };
  VK.spellArt[91]={
    duration:e=>e.type!=='cast'?0:sheeted()?BURST:ROAR,
    ground:(...a)=>(sheeted()?burstGround:soundGround)(...a),
    pieces:(...a)=>(sheeted()?burstPieces:starred)(...a),
    draw:(...a)=>(sheeted()?wash:lionHead)(...a)
  };
  VK.spellArt[92]={
    duration:palmArt.spell.duration,
    ground:(...a)=>(palmSheeted()?sheetPalm.ground:palmArt.spell.ground)(...a),
    pieces:(...a)=>(palmSheeted()?sheetPalm.pieces:palmArt.spell.pieces)(...a),
    draw:(...a)=>(palmSheeted()?sheetPalm.draw:palmArt.spell.draw)(...a)
  };

  // ---- Icons ----
  // A square of light behind what the skill shows.
  function card(back,light,paint) {
    const g=surface(64,64);
    g.fillStyle=back;g.fillRect(0,0,64,64);
    glow(g,32,34,36,light);
    paint(g);
    return g.canvas;
  }
  Object.assign(VK.arcaneIcons,{90:'goldbell',91:'lionroar',92:'buddhapalm'});
  VK.spellIcons??={};
  // The same bell, filling the square from its pearl to its lip.
  VK.spellIcons.goldbell=()=>card('#3a1c04','#ffb820b0',g=>{
    g.drawImage(bellArt().gold,0,2,BW*2,BH*2-2,7,1,50,63);
  });
  // The monk roaring, from the sheet; without it, the lion.
  VK.spellIcons.lionroar=()=>card('#3a0e06','#ff9a20a0',g=>sheeted()?g.drawImage(art.image('monkroar'),896,768,64,64,0,0,64,64)
    :g.drawImage(lion(),0,0,LION*2,LION*2,4,4,56,56));
  // The palm from the sheet; without it, the hand made in code.
  VK.spellIcons.buddhapalm=()=>card('#2a1204','#ffd860b0',g=>{
    if(!palmSheeted()){palmArt.icon(g);return}
    g.drawImage(art.image('monkpalm'),448,0,64,64,0,0,64,64);
  });
})();
