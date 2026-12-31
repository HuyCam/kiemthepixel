// What the player builds, seen: palisade gates, arrow towers, the marks of empty posts, the teal
// soldiers, General Triệu Phong, arrows, effects and map marks. Dev mode only. View calls these
// hooks while it has a `siege.defense`; nothing here changes the rules. No new images: the sheets
// the game has, tinted once with hard pixels, and code-drawn pieces.
//
// Cost: nothing outside the screen is smoothed or drawn, and the records that stand among the
// characters are kept from frame to frame, so a crowd of soldiers makes no garbage.
(() => {
  // Pictures of the other files of the defense, see game-context/architecture.md. `units[unit]`: {paint,down?,
  // body?}. `towers[item]`: paint. `gates[item]`: stakes. `shots[unit or item]`: paint. `events[type]`: (view,e).
  const looks={units:{},towers:{},gates:{},shots:{},events:{},fields:[]};
  const {art,surface,pen,clamp}=VK;
  const tau=2*Math.PI,round=Math.round;
  const teal='#3fc9b4',pale='#c8fff2',deep='#12403f',gold='#f0c35a',ink='#1b1627',red='#e2412f';

  // ---- The soldiers ----
  // army.png, the side view on foot: eight frames of 96 x 80 from (0, 112), the feet at (44, 74).
  // One sheet pixel is one canvas pixel (.5 units), so nothing is resampled and a man stands 35 high.
  const CW=96,CH=80,PX=44,PY=74;
  // Seven steps from outline to glint. Infantry is deep teal, the archers a paler blue-green.
  const dyes={
    infantry:['#061a1a','#0c3a35','#135a50','#1d8674','#2fae98','#7fdcc4','#d6fbef'],
    archer:['#0a2026','#1a4250','#2a6677','#438f9f','#66b4bc','#a9dedb','#e6fbf9']
  };
  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const trim=[[240,195,90],[190,134,48]],skins=[[244,198,156],[205,146,106]];
  const made=new Map();
  // A brush kept for the canvas, so that the men make none.
  let brush;
  const brushOf=g=>brush?.g===g?brush:brush=pen(g);
  // Both ways a unit faces, side by side: row 0 to the east, row 1 mirrored. An archer has eight
  // more frames, with the string let go.
  function troops(unit) {
    let out=made.get(unit);
    if(out)return out;
    const flat=surface(8*CW,CH);
    flat.drawImage(art.image('army'),0,112,8*CW,CH,0,0,8*CW,CH);
    const picture=flat.getImageData(0,0,8*CW,CH),d=picture.data,dye=dyes[unit].map(rgb);
    const scarlet=n=>d[n+3]>110&&d[n]>180&&d[n+1]<110;
    // The red tassel tells where the head of each frame is, and so where its face is.
    const heads=Array.from({length:8},(_,f)=>{
      let x=0,y=0,n=0;
      for(let j=0;j<22;j++)for(let i=0;i<CW;i++)if(scarlet((j*8*CW+f*CW+i)*4)){x+=i;y+=j;n++}
      return n?[round(x/n),round(y/n)]:[37,8];
    });
    for(let j=0;j<CH;j++)for(let i=0;i<8*CW;i++) {
      const n=(j*8*CW+i)*4;
      if(!d[n+3])continue;
      const [r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8,[hx,hy]=heads[Math.floor(i/CW)],x=i%CW-hx,y=j-hy;
      let c;
      if(r>180&&g<110)c=trim[light>110?0:1];
      // A face of skin colour: without it every man would be a teal statue.
      else if(x>=4&&x<=11&&y>=11&&y<=18&&light>145)c=skins[light>190?0:1];
      else c=dye[light<95?0:light<130?1:light<175?2:light<207?3:light<224?4:light<242?5:6];
      d[n]=c[0];d[n+1]=c[1];d[n+2]=c[2];
    }
    flat.putImageData(picture,0,0);
    const frames=unit==='archer'?16:8;
    // The spear is drawn long for a charge. In a squad it would cross two men, so it is cut short:
    // the head and tassel move back along the shaft.
    const HEAD=72,CUT=unit==='archer'?0:12;
    out=surface(frames*CW,2*CH);
    for(let i=0;i<frames;i++) {
      const f=i%8,one=surface(CW,CH);
      one.drawImage(flat.canvas,f*CW,0,CW,CH,0,0,CW,CH);
      if(CUT){one.clearRect(HEAD-CUT,24,CW,32);one.drawImage(flat.canvas,f*CW+HEAD,24,CW-HEAD,32,HEAD-CUT,24,CW-HEAD,32)}
      if(unit==='archer')bowman(one,heads[f],i>7);
      out.drawImage(one.canvas,i*CW,0);
      out.save();out.translate(i*CW+CW,CH);out.scale(-1,1);out.drawImage(one.canvas,0,0);out.restore();
    }
    made.set(unit,out.canvas);
    return out.canvas;
  }
  // The spear is cut away and its shaft becomes the arrow: a bow at the front hand, a quiver on the
  // back and a straw hat, so that an archer is never taken for a spearman.
  function bowman(g,[hx,hy],loose) {
    const {box,line,poly}=pen(g),bob=hy-8;
    g.clearRect(61,27+bob,CW-61,26);
    box(24,21+bob,9,21,ink);box(25,22+bob,7,19,'#8a5a30');box(25,28+bob,7,3,gold);
    for(const [i,up] of [[0,7],[3,10],[6,6]]){box(24+i,21+bob-up,3,up,ink);box(25+i,22+bob-up,1,up,'#f3ead0')}
    const bow=[[56,19],[64,27],[67,38],[64,49],[56,57]];
    for(const [c,w,off] of [[ink,5,-1],['#c58a45',3,0]])for(let i=1;i<bow.length;i++)
      line(bow[i-1][0]+off,bow[i-1][1]+bob+off,bow[i][0]+off,bow[i][1]+bob+off,c,w);
    const pull=loose?56:41;
    line(56,20+bob,pull,39+bob,'#f3ead0');line(pull,39+bob,56,57+bob,'#f3ead0');
    if(loose)g.clearRect(32,37+bob,24,4);
    else{box(64,37+bob,8,3,ink);box(65,38+bob,6,1,'#f3ead0')}
    // Nón lá.
    const x=hx+4,y=hy;
    poly([x,y-6,x+18,y+12,x-17,y+12],ink);
    poly([x,y-3,x+14,y+10,x-13,y+10],'#e8cd7c');
    poly([x,y-3,x+2,y+10,x-13,y+10],'#f8e6a6');
    for(const k of [3,7])line(x-k,y+k-2,x+k+1,y+k-2,'#b08c42');
  }
  // Triệu Phong is the spearman of the general sheet in a teal coat: only the side row is needed,
  // 20 frames of 86 x 83 from (0, 166), standing, running and striking.
  const GW=86,GH=83;
  function general() {
    let out=made.get('general');
    if(out)return out;
    const flat=surface(20*GW,GH);
    flat.drawImage(art.image('general'),0,2*GH,20*GW,GH,0,0,20*GW,GH);
    const picture=flat.getImageData(0,0,20*GW,GH),d=picture.data,ramp=['#0b3032','#14605a','#219082','#35bda6','#9af2df'].map(rgb);
    for(let n=0;n<d.length;n+=4) {
      if(!d[n+3])continue;
      const [r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8;
      let c=null;
      if(b>r+16&&b>=g-4)c=ramp[light<34?0:light<55?1:light<80?2:light<112?3:4];
      else if(r>120&&g<80&&b<80)c=trim[light>85?0:1];
      if(c){d[n]=c[0];d[n+1]=c[1];d[n+2]=c[2]}
    }
    flat.putImageData(picture,0,0);
    out=surface(20*GW,2*GH);
    out.drawImage(flat.canvas,0,0);
    for(let i=0;i<20;i++){out.save();out.translate(i*GW+GW,GH);out.scale(-1,1);out.drawImage(flat.canvas,i*GW,0,GW,GH,0,0,GW,GH);out.restore()}
    made.set('general',out.canvas);
    return out.canvas;
  }

  // ---- Wood ----
  // Code-drawn at one unit a pixel, like the stakes at the entries, each once.
  function sprite(key,w,h,x,y,paint) {
    let s=made.get(key);
    if(!s){const g=surface(w,h);paint(pen(g),g);s={image:g.canvas,x,y};made.set(key,s)}
    return s;
  }
  const stamp=(g,s,x,y)=>g.drawImage(s.image,round(x)-s.x,round(y)-s.y);
  const wood=['#c2945c','#96673a','#6b4529','#d8ba84'];
  // The wall is a stockade seen from above, one short length of it a picture, `STEP` of road each:
  // low posts on the inner side, a walk of planks on top of them, and pointed stakes that face the
  // raiders. Laid one over the next they make a body that lies across the whole road.
  const STEP=12;
  // A round stake, `w` wide and `h` high, its foot at (x, y). `top` is a point, or splinters.
  function timber({box},x,y,h,w,top='point') {
    const [light,mid,dim,heart]=wood,r=w/2,rows=top==='point'?r+3:0;
    for(let j=0;j<h;j++) {
      const tip=h-1-j,half=tip<rows?1+Math.floor(tip*(r-1)/rows):r,v=y-1-j;
      box(x-half-1,v,2*half+2,1,ink);box(x-half,v,2*half,1,mid);
      box(x-half,v,Math.min(3,half),1,light);box(x+half-Math.min(2,half),v,Math.min(2,half),1,dim);
      // The freshly cut point is pale.
      if(tip<rows-2)box(x-half,v,Math.min(half+1,2*half),1,heart);
    }
    if(top==='point')box(x-1,y-h-1,2,1,ink);
    else for(let i=0;i<w/2;i++) {
      // Splintered: pale wood where it broke.
      const up=[4,2,6,3,5,1][(i+x+h)%6],a=x-r+i*2;
      box(a,y-h-up,2,up,i<2?mid:dim);box(a,y-h-up,2,2,heart);box(a,y-h-up-1,2,1,ink);
    }
  }
  function lengthOfWall(p,{stake=36,top='point',walk='whole',inner=22,spike=false,crack=false}) {
    const {box,line}=p,[light,mid,dim,heart]=wood,x=24,y=50;
    if(spike){line(x+11,y-11,x+21,y-21,ink,5);line(x+12,y-10,x+20,y-19,light,3);box(x+19,y-23,3,3,'#f3e2bc')}
    timber(p,x-12,y,inner,8,inner<22?'break':'point');
    if(walk!=='none') {
      // One plank and the gap before the next; `holed` has lost half of it.
      // Darker than the stakes, so that the row of points is what the eye takes for the wall.
      const a=x-14,v=y-32,long=walk==='holed'?9:17;
      box(a-1,v,long+2,STEP+1,ink);box(a,v+1,long,STEP-1,dim);box(a,v+1,long,5,mid);
      box(a+2,v+3,2,2,'#2a1a14');
      if(walk==='holed'){box(a+long,v+3,3,2,heart);box(a+long,v+7,5,2,heart)}
    }
    timber(p,x+9,y,stake,12,top);
    if(stake>18) {
      // The lashing that holds the stakes together.
      box(x+2,y-15,14,4,'#2a1a14');box(x+2,y-15,14,2,'#d9c48a');
    }
    if(crack)for(let j=4;j<stake-8;j+=2)box(x+7+((j>>1)%3),y-stake+j,2,2,'#24140e');
  }
  const wall=(key,o)=>sprite(key,48,56,24,50,p=>lengthOfWall(p,o));
  const wooden={
    wall:()=>wall('wall',{}),spiked:()=>wall('spiked',{spike:true}),
    cracked:()=>wall('cracked',{crack:true}),holed:()=>wall('holed',{walk:'holed',stake:31,crack:true}),
    snapped:()=>wall('snapped',{stake:19,top:'break'}),
    smashed:()=>wall('smashed',{stake:9,top:'break',walk:'none',inner:10}),
    gap:()=>wall('gap',{stake:24,top:'break',walk:'none'}),
    stump:()=>wall('stump',{stake:5,top:'break',walk:'none',inner:4}),
    fallen:()=>sprite('fallen',42,16,20,11,({box})=>{
      box(1,3,38,11,ink);box(2,4,36,3,wood[0]);box(2,7,36,3,wood[1]);box(2,10,36,3,wood[2]);
      box(33,4,5,9,wood[3]);box(35,6,1,5,wood[2]);box(12,3,3,11,'#d9c48a');
      box(3,14,34,2,'#17101a50');
    }),
    // One that came down askew.
    askew:()=>sprite('askew',42,30,20,20,({box,line})=>{
      line(4,4,32,18,'#17101a50',7);line(3,2,31,16,ink,8);line(4,3,30,16,wood[1],6);line(4,3,30,16,wood[0],2);
      box(31,16,6,7,ink);box(32,17,4,5,wood[3]);box(3,1,2,2,'#d9c48a');
    }),
    // The tall posts at both edges of the road.
    post:()=>sprite('post',28,76,14,70,({box})=>{
      box(5,14,18,57,ink);box(6,15,16,55,wood[1]);box(6,15,4,55,wood[0]);box(17,15,5,55,wood[2]);
      for(const y of [24,58]){box(5,y,18,6,ink);box(6,y+1,16,4,'#279284');box(6,y+1,16,1,teal)}
      box(2,9,24,7,ink);box(3,10,22,5,'#4a5368');box(3,10,22,1,'#8b96ae');
      box(10,3,8,7,ink);box(11,4,6,5,gold);box(12,4,2,2,'#fff2c0');
    }),
    broken:()=>sprite('broken',28,76,14,70,({box})=>{
      box(5,44,18,27,ink);box(6,45,16,25,wood[1]);box(6,45,4,25,wood[0]);box(17,45,5,25,wood[2]);
      for(let i=0;i<8;i++){const up=[7,3,10,4,8,2,6,4][i];box(6+i*2,45-up,2,up,i<3?wood[0]:wood[2]);box(6+i*2,45-up,2,2,wood[3]);box(6+i*2,44-up,2,1,ink)}
    }),
    // The gatehouse over the middle of the road: a tiled roof along the wall, its gable toward the
    // eye, two posts and the clan's cloth between them. The way through stays open.
    house:()=>sprite('house',40,112,20,106,p=>gatehouse(p,false)),
    torn:()=>sprite('torn',40,112,20,106,p=>gatehouse(p,true))
  };
  function gatehouse({box,line,poly},torn) {
    const [light,mid,dim]=wood;
    for(const x of [4,28]) {
      box(x-1,56,10,51,ink);box(x,57,8,49,mid);box(x,57,3,49,light);box(x+5,57,3,49,dim);
      box(x-2,102,12,6,ink);box(x-1,103,10,4,'#8d9488');
    }
    box(3,62,34,9,ink);box(4,63,32,7,mid);box(4,63,32,2,light);
    // The cloth.
    box(12,69,16,torn?16:22,ink);box(13,70,14,torn?14:20,teal);box(23,70,4,torn?14:20,'#279284');box(13,70,14,2,gold);
    if(torn){box(13,80,5,5,ink);box(21,82,4,3,ink)}
    else{box(13,87,14,2,gold);box(17,74,5,10,deep);box(18,76,3,2,gold);box(18,80,3,2,gold)}
    // The roof, seen from above: two slopes and a ridge along the wall.
    box(2,11,36,49,ink);
    box(3,12,17,47,'#55627c');box(20,12,17,47,'#3a4357');
    for(let y=18;y<58;y+=7){box(3,y,17,2,'#3a4357');box(20,y,17,2,'#272d3d');box(3,y-1,17,1,'#8b96ae');box(20,y-1,17,1,'#55627c')}
    box(17,8,6,52,ink);box(18,9,4,50,teal);box(18,9,1,50,pale);box(18,4,4,5,gold);
    for(const x of [2,35]){box(x,11,3,49,'#279284');box(x,11,1,49,pale)}
    // The gable at the near end, with its eaves turned up.
    poly([0,67,20,52,40,67],ink);poly([4,65,20,54,36,65],mid);poly([4,65,20,54,20,65],light);
    box(18,58,4,7,gold);
    line(0,65,20,51,'#279284',3);line(20,51,37,64,'#279284',3);
    for(const x of [0,36]){box(x,62,4,6,ink);box(x+1,63,2,4,gold)}
    if(torn) {
      for(const [x,y,w,h] of [[22,16,13,12],[25,30,11,6],[4,34,10,13],[8,48,7,5],[23,44,8,10]])box(x,y,w,h,'#1a1210');
      line(7,18,33,46,'#6b4529',3);line(7,48,29,28,mid,3);
    }
  }
  // The arrow tower in two layers, with its archer between them.
  function towerPart(front) {
    return sprite(front?'tower-front':'tower-back',76,130,38,122,({box,line,poly})=>{
      const beam=(a,b,c,d,w=5)=>{line(a-1,b-1,c-1,d-1,ink,w+2);line(a,b,c,d,wood[1],w);line(a,b,c,d,wood[0],2)};
      if(!front) {
        // The far legs, the floor and what stands behind the archer.
        for(const [a,b] of [[20,24],[52,48]]){line(a-1,111,b-1,68,ink,6);line(a,111,b,68,wood[2],4)}
        box(12,62,52,8,ink);box(13,63,50,6,wood[2]);
        for(const x of [18,54]){box(x,24,5,40,ink);box(x+1,25,3,38,wood[2])}
        return;
      }
      line(16,112,56,76,ink,4);line(56,112,16,76,ink,4);line(16,112,56,76,wood[2],2);line(56,112,16,76,wood[2],2);
      beam(8,118,17,70);beam(64,118,55,70);
      box(16,92,42,5,ink);box(17,93,40,3,wood[1]);
      // Ladder rungs up to the floor.
      for(let y=82;y<116;y+=7){box(30,y,14,3,ink);box(31,y,12,1,wood[0])}
      box(6,68,64,9,ink);box(7,69,62,7,wood[1]);box(7,69,62,2,wood[3]);box(7,74,62,2,'#279284');
      // Railing with a teal cloth, then the posts and the roof.
      box(8,55,60,5,ink);box(9,56,58,3,wood[0]);
      for(let x=10;x<66;x+=9){box(x,59,4,10,ink);box(x+1,59,2,10,wood[1])}
      box(29,58,18,14,ink);box(30,59,16,12,teal);box(30,68,16,3,'#279284');box(35,62,6,5,gold);
      for(const x of [9,62]){box(x,24,6,46,ink);box(x+1,25,4,44,wood[1]);box(x+1,25,1,44,wood[0])}
      poly([0,31,30,6,46,6,76,31],ink);
      poly([3,29,31,8,45,8,73,29],'#3a4357');poly([3,29,31,8,38,8,34,29],'#55627c');
      for(let i=1;i<7;i++)line(31-i*4,8+i*3,45+i*4,8+i*3,'#272d3d');
      box(0,27,76,6,ink);box(1,28,74,3,'#279284');box(1,28,74,1,pale);
      for(const x of [0,73]){box(x,24,4,5,ink);box(x+1,25,2,3,gold)}
      box(29,3,18,7,ink);box(30,4,16,4,teal);box(36,0,4,4,gold);
    });
  }
  // A planted stake with a teal ribbon: here something can be built.
  const marker=()=>sprite('marker',24,32,9,28,({box,oval})=>{
    oval(10,28,8,3,'#17101a70');
    box(4,24,12,6,ink);box(5,24,10,4,'#8d9488');box(5,24,10,1,'#c3c9bb');
    box(7,4,6,21,ink);box(8,5,4,20,wood[1]);box(8,5,1,20,wood[0]);
    box(13,6,9,7,ink);box(13,7,8,5,teal);box(18,9,4,1,ink);box(7,2,6,3,gold);
  });
  const shadow=(key,w,h)=>sprite(key,2*w+1,2*h+1,w,h,({oval})=>oval(w,h,w,h,'#17101a84'));

  // A little teal pennant on a pole whose top is (x, y).
  function pennant(g,t,x,y,long=16) {
    const {box}=brushOf(g);
    box(x-1,y,3,14,ink);box(x,y,1,14,'#a9793f');box(x-1,y-2,3,3,gold);
    for(let i=0;i<long;i+=2) {
      const wave=round(Math.sin(t*5+i*.5+x)*i*.09),tall=9-Math.floor(i/4);
      box(x-3-i,y+wave,2,tall+2,ink);box(x-3-i,y+1+wave,2,tall,i%8<4?teal:'#279284');
    }
  }
  // Health, only when hurt: `w` wide, its middle at x.
  function bar(g,x,y,w,left,h=2) {
    const {box}=brushOf(g),a=round(x-w/2);
    box(a-1,y-1,w+2,h+2,ink);box(a,y,w,h,deep);
    box(a,y,Math.ceil(w*clamp(left,0,1)),h,left>=.3?'#55e8c2':'#ff9a2e');
  }

  // ---- What stands among the characters ----
  // One record a piece, kept by the view and filled anew each frame.
  class Piece {
    constructor(state){this.state=state;this.y=this.x=this.z=0;this.kind=null;this.u=this.s=null;this.long=0}
    draw(){this.kind(this.state,this)}
  }
  const states=new WeakMap();
  function stateOf(view) {
    let s=states.get(view);
    if(!s)states.set(view,s={view,g:null,hero:null,t:0,lang:0,last:0,n:0,pool:[],soft:new WeakMap(),loosed:new Set()});
    return s;
  }
  // A piece whose feet are at (x, y), sorted among the characters as if they were at `depth`.
  function add(s,layers,kind,x,y,depth=y) {
    const p=s.pool[s.n]||(s.pool[s.n]=new Piece(s));
    s.n++;p.kind=kind;p.x=x;p.z=y;p.y=depth;p.u=p.s=null;
    layers.push(p);
    return p;
  }
  const paintStake=({g},p)=>stamp(g,p.s,p.x,p.z);
  const paintFlag=({g,t},p)=>{stamp(g,p.s,p.x,p.z);pennant(g,t+p.z,p.x+1,p.z-84,p.long)};

  // A gate: a stockade from one edge of the road to the other, a gatehouse in its middle and a tall
  // post with a pennant at each end. Each place is [along the road, what stands there].
  const DOOR=34;
  const layout=(()=>{
    const out=[[-160,'end'],[160,'end']];
    for(let v=DOOR+6;v<=153;v+=STEP)out.push([v,'wall'],[-v,'wall']);
    // The walk goes on under the roof.
    for(let v=-DOOR+6;v<=DOOR-6;v+=STEP)out.push([v,'under']);
    return out.sort((a,b)=>a[0]-b[0]);
  })();
  const stageOf=o=>!(o.hp>0)?3:o.hp<o.max*.3?2:o.hp<o.max*.6?1:0;
  // What stands at place `i`. `h`, 0 to 9, scatters the damage; neighbours share it, as each
  // length hides most of the one behind and only a broken run of them shows.
  function pieceFor(part,stage,i,h) {
    if(part==='end')return stage<3?'post':'broken';
    const whole=part==='wall'&&i%3===0?'spiked':'wall';
    if(stage===0)return whole;
    if(stage===1)return h<3?'snapped':h<5?'holed':h<7?'cracked':whole;
    if(stage===2)return h<4?'smashed':h<6?'gap':h<8?'snapped':'holed';
    return h<3?'fallen':h<5?'askew':h<8?'stump':'smashed';
  }
  // The wall's shadow on the road, so that it lies across it and does not float.
  const paintFoot=({g},p)=>{
    const {box}=brushOf(g);
    box(p.x-20,p.z-p.u.half,38,2*p.u.half,'#17101a50');
  };
  // The gatehouse turns faint while the hero or the general is under its roof.
  const paintHouse=(s,p)=>{
    const {g,view}=s,o=p.u,under=u=>u&&Math.abs(u.x-o.x)<30&&u.y<o.y+DOOR&&u.y>o.y-DOOR-44;
    if(under(s.hero)||view.siege.defense.allies.some(a=>a.cls==='general'&&a.hp>0&&under(a)))g.globalAlpha=.4;
    stamp(g,p.s,p.x,p.z);
    g.globalAlpha=1;
  };
  function gate(s,o,layers,onscreen) {
    const stakes=looks.gates[o.item]||wooden,stage=stageOf(o),shake=o.hit>.08&&stage<3?(Math.floor(s.t*30)&1?1:-1):0;
    if(stage<3&&onscreen(o.x,o.y,200))add(s,layers,paintFoot,o.x,o.y,-1e9).u=o;
    for(let i=0;i<layout.length;i++) {
      const [dy,part]=layout[i],y=o.y+dy*o.half/160;
      if(!onscreen(o.x,y,100))continue;
      const run=stage<3?Math.floor((i+o.id)/3):i,h=(run*7+o.id*3+2)%10,kind=pieceFor(part,stage,i,h);
      // Broken stakes lie before a wall that is nearly through.
      if(stage===2&&kind==='smashed'&&i%2)add(s,layers,paintStake,o.x+17+i*5%9,y,y-20).s=stakes.askew();
      // Rubble lies scattered, under the feet of whoever walks over it.
      const spread=stage===3&&part!=='end'?(i*29+o.id*7)%31-15:i%3?0:shake;
      const p=add(s,layers,paintStake,o.x+spread,y,stage===3?y-26:y);
      p.s=stakes[kind]();
      if(part==='end'&&stage<3){p.kind=paintFlag;p.long=stage===2?8:18}
    }
    // Over the way through, and so in front of everyone who passes under it.
    if(stage<3&&onscreen(o.x,o.y-30,130)) {
      const p=add(s,layers,paintHouse,o.x+shake,o.y+DOOR);
      p.s=stakes[stage===2?'torn':'house']();p.u=o;
    }
  }
  // A tower is as tall as most of the road is wide: it turns faint while one of ours stands behind it.
  const hides=(o,u)=>!!u&&u.hp>0&&Math.abs(u.x-o.x)<36&&u.y<o.y-4&&u.y>o.y-122;
  const paintTower=(s,p)=>{
    const {g,t}=s,o=p.u,x=p.x+(o.hit>.08?(Math.floor(t*30)&1?1:-1):0),y=p.z;
    stamp(g,shadow('under-tower',34,9),x,y-4);
    if(hides(o,s.hero)||s.view.siege.defense.allies.some(u=>hides(o,u)))g.globalAlpha=.4;
    stamp(g,towerPart(false),x,y);
    g.drawImage(troops('archer'),(s.loosed.has(o.id)?9:1)*CW,0,CW,CH,x-PX/2,y-54-PY/2,CW/2,CH/2);
    stamp(g,towerPart(true),x,y);
    g.globalAlpha=1;
    pennant(g,t+o.id,x,y-134,14);
    if(o.hp<o.max)bar(g,x,y-142,40,o.hp/o.max,3);
  };

  // A soldier. Standing, he breathes; striking, he lunges at what he faces.
  const paintMan=({g,t},p)=>{
    const u=p.u,archer=u.unit==='archer',face=u.face<0?-1:1;
    const strike=u.attack>0?clamp(1-u.attack/.35,0,1):-1;
    let frame=u.moving?Math.floor(t*13+u.id)%8:1,x=p.x,y=p.z;
    if(strike>=0) {
      if(archer){frame=strike<.55?9:1;x-=face*round(2*Math.sin(strike*Math.PI))}
      else{frame=0;x+=face*round(7*Math.sin(strike*Math.PI))}
    } else if(!u.moving&&Math.sin(t*2.2+u.id*1.7)>.6)y-=.5;
    stamp(g,shadow('under-man',9,3),p.x,p.z);
    if(u.hit>.08)g.globalAlpha=.6;
    g.drawImage(troops(archer?'archer':'infantry'),frame*CW,face<0?CH:0,CW,CH,x-(face<0?CW-PX:PX)/2,y-PY/2,CW/2,CH/2);
    g.globalAlpha=1;
    if(!archer&&strike>.25&&strike<.75) {
      const {box}=brushOf(g),a=face<0?x-31:x+17;
      box(a,y-18,14,1,'#e8fff9');box(a+face*3+3,y-20,8,1,'#8ff0dd');box(a+face*3+3,y-16,8,1,'#8ff0dd');
    }
    if(u.hp<u.max)bar(g,p.x,y-41,18,u.hp/u.max);
    // Stunned by a stomp: the game's own mark.
    if(u.stun>0&&!u.iced)VK.dragon?.stunned(g,t,p.x,p.z,36);
  };
  // His banner stands at his back and flies away from where he faces.
  function banner(g,t,x,y,face) {
    const {box}=pen(g),a=x-face*17;
    box(a-1,y-68,3,68,ink);box(a,y-68,1,68,'#a9793f');box(a-2,y-72,5,5,ink);box(a-1,y-71,3,3,gold);
    for(let j=0;j<30;j+=2) {
      const sway=round(Math.sin(t*2.6-j*.2)*j/22),w=j>24?16-(j-24)*2:16,left=(face>0?a-w-1:a+2)+sway;
      box(left-1,y-66+j,w+2,2,ink);box(left,y-66+j,w,2,j<4||j>22?gold:teal);
    }
    const mid=face>0?a-9:a+10;
    box(mid-3,y-59,6,11,deep);box(mid-2,y-57,4,2,gold);box(mid-2,y-52,4,2,gold);
  }
  const paintGeneral=({view,g,t,lang},p)=>{
    const u=p.u,face=u.face<0?-1:1,x=p.x,y=p.z;
    const strike=u.attack>0?clamp(1-u.attack/.35,0,1):-1;
    const column=strike>=0?14+Math.min(5,Math.floor(strike*6)):u.moving?8+Math.floor(t*13)%6:Math.floor(t*6)%8;
    const {oval}=pen(g);
    stamp(g,shadow('under-general',13,4),x,y);
    oval(x,y,18,6,'#3fc9b438');
    banner(g,t,x,y,face);
    if(u.hit>.08)g.globalAlpha=.64;
    g.drawImage(general(),column*GW,face<0?GH:0,GW,GH,x-43*.75,y-73*.75,GW*.75,GH*.75);
    g.globalAlpha=1;
    if(u.hp<u.max)bar(g,x,y-58,34,u.hp/u.max,3);
    if(u.stun>0)VK.dragon?.stunned(g,t,x,y,48);
    view.label(x,y-(u.hp<u.max?62:58),VK.arsenal?.['trieu-phong']?.name[lang]||'Triệu Phong','#8ff0dd',view.w<600?12:13);
  };
  // Fallen: a faded figure at his post and the seconds until he rises.
  const paintDown=({view,g},p)=>{
    const u=p.u;
    g.save();g.globalAlpha=.45;g.translate(p.x+20,p.z+3);g.rotate(-Math.PI/2);
    g.drawImage(general(),0,0,GW,GH,-43*.75,-73*.75,GW*.75,GH*.75);
    g.restore();
    view.label(p.x,p.z-20,String(Math.ceil(u.down)),'#8ff0dd',20);
  };

  const paintMark=({g,t},p)=>{
    stamp(g,marker(),p.x,p.z);
    if((t+p.x*.01)%3<.25){const {box}=pen(g);box(p.x-2,p.z-27,3,1,'#fff6cf')}
  };
  // A faint dashed line across the road, and a stone at each of its edges.
  const paintLine=({g},p)=>{
    const {box}=pen(g);
    for(let v=-148;v<=146;v+=16)box(p.x-1,p.z+v,2,7,'#d9fff52c');
    for(const v of [-156,152]){box(p.x-4,p.z+v-1,9,6,'#17101a80');box(p.x-3,p.z+v-2,7,5,'#8d9488');box(p.x-3,p.z+v-2,7,1,'#c3c9bb')}
  };
  const takenAt=(list,road,post)=>{for(const o of list)if(o.road===road&&o.post===post)return true;return false};
  function marks(s,view,layers,onscreen) {
    const {roads,defense}=view.siege;
    for(let r=0;r<roads.length;r++) {
      const road=roads[r];
      if(!road.open||!road.posts)continue;
      for(let post=0;post<road.posts.length;post++) {
        const x=road.posts[post];
        if(!onscreen(x,road.y,200)||takenAt(defense.structures,r,post)||takenAt(defense.squads,r,post))continue;
        add(s,layers,paintLine,x,road.y,-1e9);
        add(s,layers,paintMark,x,road.y);
      }
    }
  }

  // Where soldier `u` is shown: it glides between the steps of the rules, as foes do.
  function glide(s,u,f) {
    let at=s.soft.get(u);
    if(!at)s.soft.set(u,at={x:u.x,y:u.y});
    else if(Math.abs(u.x-at.x)>65||Math.abs(u.y-at.y)>65){at.x=u.x;at.y=u.y}
    else{at.x+=(u.x-at.x)*f;at.y+=(u.y-at.y)*f}
    return at;
  }
  // Puts into `layers` all of the defense that the screen shows.
  function things(view,g,t,lang,onscreen,layers,hero) {
    const {defense}=view.siege,s=stateOf(view),f=1-Math.exp(-clamp(t-s.last,0,.1)*23);
    s.g=g;s.hero=hero;s.t=t;s.lang=lang;s.last=t;s.n=0;
    // Which towers have just let an arrow go: an arrow starts at its tower.
    s.loosed.clear();
    for(const a of defense.shots)if(a.unit==='tower'&&a.t<.2)for(const o of defense.structures)
      if(o.cls==='tower'&&Math.abs(o.x-a.x)<24&&Math.abs(o.y-a.y)<90)s.loosed.add(o.id);
    for(const o of defense.structures) {
      if(o.cls==='gate')gate(s,o,layers,onscreen);
      else if(onscreen(o.x,o.y-60,140))add(s,layers,looks.towers[o.item]||paintTower,o.x,o.y).u=o;
    }
    for(const u of defense.allies) {
      const boss=u.unit==='trieu-phong',look=looks.units[u.unit];
      if(u.down>0) {
        if(u.cls==='general'&&onscreen(u.post_x,u.post_y,120))add(s,layers,look?.down||paintDown,u.post_x,u.post_y).u=u;
        continue;
      }
      if(!(u.hp>0)||!onscreen(u.x,u.y,120))continue;
      const at=glide(s,u,f);
      add(s,layers,look?.paint||(boss?paintGeneral:paintMan),round(at.x),round(at.y)).u=u;
    }
    marks(s,view,layers,onscreen);
    // On the ground, under everyone: mines, fires, auras.
    for(const field of looks.fields)field(s,layers,onscreen);
  }

  // ---- Arrows and health ----
  // The rules move an arrow twenty times a second; between their steps it is carried on.
  const flown=new WeakMap(),ends=[];
  function arrows(view,g,t,onscreen) {
    const {shots}=view.siege.defense;
    ends.length=0;
    for(const a of shots) {
      let was=flown.get(a);
      if(!was)flown.set(a,was={t:a.t,at:t});
      else if(was.t!==a.t){was.t=a.t;was.at=t}
      const p=clamp((a.t+clamp(t-was.at,0,.05))/(a.life||1),0,1),dx=a.tx-a.x,dy=a.ty-a.y;
      // From the bow or the platform down to the foe's chest, over an arc.
      const high=a.unit==='tower'?70:20,arc=Math.min(30,Math.hypot(dx,dy)*.16);
      const x=a.x+dx*p,y=a.y+dy*p-high+(high-14)*p-arc*4*p*(1-p);
      if(!onscreen(x,y,60))continue;
      const own=looks.shots[a.item]||looks.shots[a.unit];
      if(own){own(view,g,t,a,x,y,p);continue}
      const vx=dx,vy=dy+high-14-arc*4*(1-2*p),k=(a.unit==='tower'?15:11)/(Math.hypot(vx,vy)||1);
      ends.push(x-vx*k,y-vy*k,x,y);
    }
    if(!ends.length)return;
    // One path for all of them, first the dark rim, then the shaft.
    for(let pass=0;pass<2;pass++) {
      g.strokeStyle=pass?'#f6e7bd':ink;g.lineWidth=pass?1.2:3;g.beginPath();
      for(let i=0;i<ends.length;i+=4){g.moveTo(ends[i],ends[i+1]);g.lineTo(ends[i+2],ends[i+3])}
      g.stroke();
    }
    const {box}=pen(g);
    for(let i=0;i<ends.length;i+=4){box(ends[i+2]-1,ends[i+3]-1,3,3,'#ffffff');box(ends[i]-1,ends[i+1]-1,2,2,teal)}
  }
  // Above everything: arrows in the air and the health of hurt gates.
  function over(view,g,t,lang,onscreen) {
    arrows(view,g,t,onscreen);
    for(const o of view.siege.defense.structures) {
      if(o.cls!=='gate'||!(o.hp>0)||o.hp>=o.max||!onscreen(o.x,o.y-100,120))continue;
      const left=o.hp/o.max,y=o.y-106;
      bar(g,o.x,y,60,left,5);
      view.label(o.x,y-5,(lang?'Gate ':'Cổng ')+Math.ceil(left*100)+'%',left<.3?'#ffb08a':pale,view.w<600?10:12);
    }
  }

  // ---- Events ----
  const second=()=>performance.now()/1000;
  // How many of each may show at once, and how long they last.
  const kinds={chips:[14,.35],silver:[6,.9],body:[24,1.4],built:[8,.8],repaired:[8,.9],fall:[6,1.2],sweep:[3,.5],risen:[2,.9]};
  const handled=new Set(['gate','built','repaired','gatefall','towerfall','sweep','silver','allyfall','general-down','general-up']);
  // Puts an effect of `look` on the field, unless enough of its kind are there already.
  function show(view,look,e,extra) {
    const [most,duration]=kinds[look],start=second();
    let n=0;
    for(const o of view.effects)if(o.guard&&o.look===look&&o.start+o.duration>start)n++;
    if(n<most)view.effects.push({guard:true,look,x:e.x,y:e.y,seed:Math.abs(round(e.x*7+e.y*13+start*60)),start,duration,...extra});
  }
  function event(view,e) {
    if(looks.events[e.type]){looks.events[e.type](view,e);return true}
    if(!handled.has(e.type))return false;
    let at=e;
    // A fall may name only its post.
    if(!Number.isFinite(e.x)||!Number.isFinite(e.y)) {
      const road=view.siege?.roads[e.road];
      if(road?.posts?.[e.post]===undefined)return true;
      at={x:road.posts[e.post],y:road.y};
    }
    if(e.type==='silver') {
      const start=second();
      // Kills close in time and place add up to one number.
      const near=view.effects.find(o=>o.guard&&o.look==='silver'&&start-o.start<.45&&Math.abs(o.x-at.x)<90&&Math.abs(o.y-at.y)<70);
      if(near)near.n+=e.n;else show(view,'silver',at,{n:e.n});
    } else if(e.type==='allyfall'||e.type==='general-down')show(view,'body',at,{unit:e.unit});
    else if(e.type==='gate')show(view,'chips',at);
    else if(e.type==='sweep')show(view,'sweep',at,{radius:e.radius||80});
    else if(e.type==='general-up')show(view,'risen',at);
    else if(e.type==='built')show(view,'built',at,{gate:VK.arsenal?.[e.item]?.cls==='gate'});
    else if(e.type==='repaired')show(view,'repaired',at,{gate:true});
    else show(view,'fall',at,{tower:e.type==='towerfall',wide:2*(view.siege?.roads[e.road]?.half??160)});
    return true;
  }
  function ring(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,from,to);g.stroke();
  }
  // Under the characters.
  function ground(view,g,t,e) {
    const f=clamp((t-e.start)/e.duration,0,1),{look,x,y}=e;
    if(look==='body') {
      const face=e.seed&1?1:-1;
      g.save();g.globalAlpha=.85*(1-f*f);
      g.translate(x,y+2);g.rotate(-face*Math.min(1,f*5)*Math.PI/2);
      if(looks.units[e.unit]?.body)looks.units[e.unit].body(g,face,f);
      else if(e.unit==='trieu-phong')g.drawImage(general(),0,0,GW,GH,-43*.75,-73*.75,GW*.75,GH*.75);
      else g.drawImage(troops(e.unit==='archer'?'archer':'infantry'),CW,face<0?CH:0,CW,CH,-(face<0?CW-PX:PX)/2,-PY/2,CW/2,CH/2);
      g.restore();
    } else if(look==='sweep') {
      // The spear cuts a full circle: two bright arcs running outward.
      const r=e.radius*(.35+.65*Math.sqrt(f)),a=f*9;
      g.save();g.globalAlpha=1-f*f;
      ring(g,x,y,r,r*.62,'#3fc9b450',10);
      for(const k of [0,Math.PI]){ring(g,x,y,r,r*.62,teal,4,a+k,a+k+2.2);ring(g,x,y,r*.93,r*.57,'#f0fffb',2,a+k+.5,a+k+2.1)}
      g.restore();
    } else if(look==='built'||look==='risen') {
      const tall=e.gate?120:10;
      g.save();g.globalAlpha=1-f;
      ring(g,x,y,16+26*f,tall+14*f,teal,3);ring(g,x,y,10+22*f,tall-3+10*f,'#e4fff6',1.5);
      g.restore();
    }
  }
  // Over the characters.
  function draw(view,g,t,e) {
    const f=clamp((t-e.start)/e.duration,0,1),{look,x,y,seed}=e,{box,glow}=pen(g);
    const rand=(i,k)=>((seed+1)*(i*k+7)%97)/97;
    if(look==='chips') {
      for(let i=0;i<5;i++) {
        const a=rand(i,37)*tau,d=3+f*(10+i*2);
        box(x+4+Math.abs(Math.cos(a))*d,y-16+Math.sin(a)*d*.6-f*(1-f)*22,3,2,[wood[3],wood[0],'#e8dcc0'][i%3]);
      }
    } else if(look==='silver') {
      view.ui.globalAlpha=Math.min(1,(1-f)*3);
      view.label(x,y-30-f*20,'+'+e.n,'#ffe9a0',12);
      view.ui.globalAlpha=1;
    } else if(look==='built'||look==='repaired') {
      g.save();g.globalAlpha=1-f*f;
      for(let j=0;j<18;j++) {
        const u=rand(j,29),v=rand(j,53),a=x+(u-.5)*44,b=y+(v-.5)*(e.gate?300:20);
        if(look==='built')box(a,b-f*14*u,4-f*2,3-f,'#d8c59a');
        box(a,b-f*(20+v*34),2,5,j%3?teal:'#e4fff6');
      }
      g.restore();
    } else if(look==='fall') {
      g.save();g.globalAlpha=1-f*f;
      // Dust first, then splinters thrown high.
      for(let i=0;i<9;i++) {
        const v=(rand(i,41)-.5)*(e.tower?60:e.wide-20),u=(rand(i,19)-.5)*40;
        glow(x+u,y+v-6-f*10,12+f*18,'#d8c29af0');
      }
      for(let i=0;i<22;i++) {
        const v=(rand(i,23)-.5)*(e.tower?50:e.wide-30),a=(rand(i,61)-.5)*120,up=30+rand(i,11)*(e.tower?90:46);
        const h=y+v-4-up*4*f*(1-f)-(e.tower?(1-f)*rand(i,13)*80:0);
        const sw=i%3?9:4,sh=i%3?4:10;
        box(x+a*f-1,h-1,sw+2,sh+2,ink);box(x+a*f,h,sw,sh,[wood[0],wood[1],wood[3]][i%3]);
      }
      g.restore();
    } else if(look==='risen') {
      g.save();g.globalAlpha=1-f*f;glow(x,y-20,34,'#3fc9b480');
      for(let j=0;j<14;j++)box(x+20*Math.sin(j*13),y-f*(22+(j*23)%50),2,6,j%3?teal:'#d9fff5');
      g.restore();
    }
  }

  // ---- Maps ----
  // Gates are ticks across the road, towers squares, soldiers dots and the general a larger one.
  function chart(view,g,{ox,oy,sx,sy,w,full}) {
    const {defense}=view.siege;
    const box=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(a),round(b))};
    const u=full?clamp(round(w/300),1,3):1;
    for(const o of defense.structures) {
      const x=ox+o.x*sx,y=oy+o.y*sy;
      if(o.cls==='gate') {
        const up=o.hp>0,half=Math.max(5,o.half*sy),a=Math.max(2,u+1);
        const c=!up?'#3a3f48':o.hp<o.max*.3?red:teal;
        box(x-a/2-1,y-half-1,a+2,2*half+2,up?'#06110f':'#8b919c');box(x-a/2,y-half,a,2*half,c);
        // A knot in the middle, so that a tick is found even on the smallest strip.
        if(up)box(x-a,y-u,2*a,2*u,c);
      } else {
        box(x-2*u-1,y-2*u-1,4*u+2,4*u+2,ink);box(x-2*u,y-2*u,4*u,4*u,teal);box(x-u,y-u,2*u,2*u,pale);
      }
    }
    // Rims first, so that a squad stays one shape.
    const d=full?clamp(round(w/260),2,3):2;
    for(const [c,extra] of [['#08302c',2],['#5ff0d4',0]]) {
      g.fillStyle=c;
      for(const a of defense.allies)if(a.hp>0&&!(a.down>0))
        g.fillRect(round(ox+a.x*sx-d/2)-extra/2,round(oy+a.y*sy-d/2)-extra/2,d+extra,d+extra);
    }
    for(const a of defense.allies)if(a.cls==='general'&&a.hp>0&&!(a.down>0)) {
      const x=ox+a.x*sx,y=oy+a.y*sy,r=3*u;
      box(x-r-1,y-r-1,2*r+2,2*r+2,ink);box(x-r,y-r,2*r,2*r,pale);box(x-u,y-u,2*u,2*u,'#1f8378');
    }
  }
  // For testers: whom the soldiers strike at, and which raiders have turned on a soldier or tower.
  function debug(view,g,enemies) {
    const {allies,structures}=view.siege.defense;
    const ours=new Map(structures.map(o=>[o.id,o]));
    for(const a of allies)ours.set(a.id,a);
    const foes=new Map(enemies.map(m=>[m.id,m]));
    g.lineWidth=1;
    g.strokeStyle='#8ff0ddb0';g.beginPath();
    for(const a of allies) {
      const m=a.foe!=null&&foes.get(a.foe);
      if(m&&m.hp>0&&a.hp>0){g.moveTo(a.x,a.y);g.lineTo(m.x,m.y)}
    }
    g.stroke();
    g.strokeStyle='#ffb06ab0';g.beginPath();
    for(const m of enemies) {
      const a=m.hp>0&&m.prey!=null&&ours.get(m.prey);
      if(a){g.moveTo(m.x,m.y);g.lineTo(a.x,a.y)}
    }
    g.stroke();
  }
  // Shared with the files that add pictures.
  Object.assign(looks,{tools:{CW,CH,PX,PY,GW,GH,dyes,rgb,made,troops,sprite,stamp,shadow,pennant,banner,bar,add,wall,lengthOfWall,timber,wooden,towerPart,paintTower,paintMan,bowman,hides,brushOf,ring,show,kinds,
    teal,pale,deep,gold,ink,red}});
  VK.defenseArt={looks,event,things,over,ground,draw,chart,debug};
})();
