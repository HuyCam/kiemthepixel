// All scenery is drawn from seeded shapes and colour ramps. No network assets.
(() => {
  const {pen,surface,rng}=VK;
  const ink='#19182d',wood='#562835',gold='#f6b656',cream='#fff0ae';
  function propSprite(p) {
    const g=surface(200,162),r=rng(p.seed);
    g.translate(100,147);
    const {box,line,oval,poly,dot,glow,trim}=pen(g);
    const type=p.type;
    function lantern(x,y) {
      line(x,y-7,x,y+9,ink);
      box(x-1,y+6,3,4,'#de4227');box(x,y+6,1,5,gold);
      oval(x,y,5,6,ink);oval(x,y,4,5,'#a62425');oval(x,y,3,5,'#fb5222');
      box(x-1,y-4,3,8,'#ffb337');box(x-1,y-2,2,4,'#ffef98');
      for(const s of [-1,1]){box(x-3,y+s*5,7,2,ink);box(x-2,y+s*5,5,1,gold)}
      glow(x,y,15,'#ff621c56');
    }
    function stone(x,y,s) {
      const pts=[x-s,y-3,x-s*.6,y-s*.85,x+s*.4,y-s,x+s,y-s*.45,x+s,y,x+s*.2,y+2,x-s*.8,y+1];
      poly(pts,ink);
      poly([x-s+1,y-3,x-s*.55,y-s*.8,x+s*.4,y-s+1,x+s-1,y-s*.45,x+s-1,y,x,y+1,x-s*.7,y],'#424655');
      poly([x-s+2,y-3,x-s*.52,y-s*.75,x+s*.25,y-s+1,x+s*.5,y-s*.42,x,y-2],'#677075');
      poly([x-s*.8,y-5,x-s*.52,y-s*.8,x+s*.4,y-s+1,x,y-s*.6],'#a0a392');
      line(x,y-2,x+s*.5,y-s*.43,'#363448');
      for(let i=0;i<s;i++)box(x+r()*s-s*.7,y-3-r()*s*.5,2,1,r()>.5?'#75934e':'#36434a');
    }
    const pink=['#432339','#702745','#a63153','#d24463','#f26678','#ff9992','#ffcfaa'];
    const jade=['#0c2431','#103836','#125644','#227352','#39935a','#70b860','#acda74'];
    const pine=['#0e2230','#13363a','#1b4a45','#206050','#308061','#4b9a69','#80be75'];
    // Cluster leaves, in layers from shaded undersides to bright tips.
    function crown(x,y,w,h,palette,lit=0) {
      const lobes=[];
      for(let i=0;i<17;i++){
        const a=i*6.28/17;
        const f=.67+r()*.2;
        lobes.push([x+Math.cos(a)*w*f,y+Math.sin(a)*h*f,w*(.22+r()*.2),h*(.3+r()*.3)]);
      }
      lobes.push([x,y,w*.75,h*.85]);
      for(const [u,v,s,t] of lobes)oval(u,v+1,s+1,t+1,palette[0]);
      for(const [u,v,s,t] of lobes)oval(u,v,s,t,palette[1+lit]);
      for(let j=0;j<w*h*.65;j++){
        const a=r()*6.28,f=Math.sqrt(r()),dx=Math.cos(a)*f,dy=Math.sin(a)*f;
        const u=x+w*dx,v=y+h*dy;
        const bright=Math.round(2.7+lit-dy*1.35-dx*.55+r()*1.6-f*.55);
        const n=Math.max(1,Math.min(5,bright));
        const size=1+r()*2;
        box(u,v,size+1,2,palette[n-1]);box(u-1,v-1,size+1,2,palette[n]);
        if(r()<.38)box(u,v-2,size,1,palette[n+1]);
      }
      for(let j=0;j<w*.7;j++){
        const u=x+(r()-.5)*w*2.3,v=y+(r()-.5)*h*2;
        box(u,v,2,1,palette[r()>.5?3:5]);
      }
    }
    function branch(x,y,toX,toY,size) {
      const midX=(x+toX)/2+5-r()*10,midY=(y+toY)/2;
      for(const [w,c] of [[size+2,ink],[size,'#4a2b36'],[size*.5,'#865044'],[1,'#c18158']]){
        line(x-size*.5,y,midX-size*.5,midY,c,w);
        line(midX-size*.5,midY,toX-size*.45,toY,c,Math.max(1,w*.75));
      }
    }
    function tree(blossom) {
      const h=blossom?57+r()*13:58+r()*25;
      const palette=blossom?pink:pine;
      const v=blossom?1:.73;
      const clumps=[[-27,-h+25,14,7],[23,-h+22,16,8],[-10,-h+13,23,11],[10,-h+7,23,11],
        [-29,-h+10,12,7],[29,-h+4,13,7],[-16,-h-3,19,10],[11,-h-7,16,9],[0,-h-14,15,8]];
      const tilt=r()*12-6;
      for(let i=0;i<4;i++)branch(0,-11,-15+i*9,0,3);
      branch(1,-6,-5,-27,10);branch(-4,-23,tilt,-h,6);
      for(const [x,y] of clumps)branch(-3,-23,x*v+tilt,y,3);
      for(const [x,y,w,s] of clumps)crown(x*v+tilt,y,w*v,s,palette,y<-h?1:0);
      stone(-9,1,6);crown(5,-3,9,4,jade);
    }
    function bamboo() {
      for(let j=0;j<6;j++) {
        const x=r()*24-12,h=31+r()*51,slant=r()*.36-.18;
        for(let i=0;i<h;i++){
          const u=x+slant*i;
          box(u,-i,4,1,'#123735');box(u+1,-i,2,1,i%10?'#4c9559':'#224a3e');
          dot(u+1,-i,i%10===1?'#daea84':'#94c96b');
          if(i%12===0&&i>15){
            const s=r()>.5?-1:1;
            line(u,-i,u+12*s,-i-8,'#2a653c');
            for(let k=0;k<7;k++){
              const dx=u+2*s*k,dy=-i-k;
              poly([dx,dy,dx+s*7,dy+(k%2?-6:8),dx+s*1,dy+3],jade[2+Math.floor(r()*4)]);
            }
          }
        }
      }
      crown(0,-3,12,4,jade);
    }
    function roof(x,y,w,h,palette) {
      // Slate ribs flare outward and lift towards both eaves.
      const curve=t=>Math.round(10*Math.pow(Math.abs(t),4));
      for(let j=5;j>=0;j--) {
        for(let i=-w;i<=w;i++){
          const v=y-curve(i/w)+j;
          box(x+i,v,1,2,[palette[2],palette[1],ink,'#995336','#df954a',ink][j]);
        }
      }
      for(let j=h;j>=0;j--) {
        const s=j/h,b=Math.round(w*(1-.37*s**.65));
        for(let i=-b;i<=b;i++) {
          const u=i/b;
          const rib=Math.floor((u+1)*w)%5;
          const yi=y-j-curve(u);
          const k=rib===0?0:rib===1?3:rib===2?2:1;
          box(x+i,yi,1,2,j%6===1&&rib>1?palette[0]:j%6===2&&rib===2?palette[4]:palette[k]);
        }
      }
      for(let i=-w;i<=w;i+=5) {
        const v=y-curve(i/w);
        oval(x+i,v,2,1,ink);box(x+i-1,v-1,3,1,palette[3]);dot(x+i,v,gold);
      }
      const b=Math.round(w*.63);
      box(x-b,y-h-4,b*2,5,ink);box(x-b,y-h-4,b*2,1,palette[4]);box(x-b,y-h-2,b*2,1,palette[2]);
      for(const s of [-1,1]){
        for(const [u,v] of [[x+b*s,y-h-2],[x+w*s,y-8]]) {
          line(u-4*s,v,u+3*s,v-8,ink,3);line(u-3*s,v,u+3*s,v-7,'#cf8144',2);
          line(u-3*s,v-1,u+3*s,v-8,gold);
          line(u+4*s,v-9,u+2*s,v-11,ink,2);dot(u+2*s,v-11,cream);
        }
      }
    }
    function house(w,h) {
      const pal=p.variant===2?['#21192d','#42213d','#733452','#9d4961','#cf6c62']:
        ['#111928','#192c40','#273f56','#4e6976','#839398'];
      box(-w-2,-h,w*2+5,h+3,ink);
      box(-w,-h,w*2,h-5,'#783635');
      box(-w,-h+8,w*2,h-18,'#4b2931');
      for(let i=-w;i<w;i+=10){
        const cw=Math.min(9,w-i);
        box(i,-5,cw,6,'#67616a');box(i,-5,cw,2,'#aa9280');
        box(i,-3,cw,1,'#484254');box(i,-1,cw,1,'#857873');
      }
      for(const s of [-1,1]){
        for(let x=16;x<w-10;x+=13){
          const u=s*(x+6)-5;
          box(u-1,-h+7,13,h-16,ink);
          box(u,-h+8,11,h-19,'#ff883e');
          for(let j=-h+10;j< -13;j+=5)box(u+1,j,9,3,'#ffce68');
          for(let j=1;j<11;j+=4)box(u+j,-h+8,1,h-19,'#944033');
          for(let j=-h+9;j< -11;j+=5)box(u,j,11,1,'#9e4030');
          glow(u+6,-h/2,18,'#ff862722');
        }
        for(const x of [12,w-4]){
          const u=x*s;
          box(u-4,-h,9,h-3,ink);box(u-3,-h,6,h-6,'#852e27');box(u-2,-h+4,2,h-10,'#d25a32');
          for(const v of [-8,-h+7]){
            box(u-4,v,9,4,ink);box(u-3,v,7,1,gold);box(u-4,v+2,8,1,'#9d623e');
          }
        }
      }
      box(-9,-h+7,19,h-10,'#211827');
      for(let j=0;j<4;j++){
        const w=11+j*2;
        box(-w,-6+j*3,w*2+1,3,'#51444c');box(-w,-6+j*3,w*2+1,1,'#ccb096');
      }
      if(type==='hall'){
        box(-36,-h-27,72,26,wood);
        for(let i=-32;i<34;i+=7){box(i,-h-24,4,16,'#e67d34');box(i,-h-21,2,12,'#ffcf6c')}
        roof(0,-h-19,48,17,pal);
      }
      roof(0,-h,w+11,type==='hall'?23:16,pal);
      box(-15,-h,31,13,ink);trim(-14,-h+1,29,11,[gold,wood]);
      oval(0,-h+6,3,3,cream);oval(1,-h+5,2,2,ink);
      for(const side of [-1,1]) {
        box(side*8-2,-h+6,5,1,gold);
        line(side*6,-h+6,side*8,-h+4,gold);
        line(side*8,-h+8,side*10,-h+6,gold);
      }
      for(let s of [-1,1])lantern(s*(w-10),-h+14);
      if(type==='forge') {
        box(-36,-13,18,15,ink);box(-34,-12,14,12,'#64545a');box(-33,-9,12,7,'#ef4520');
        for(let i=0;i<10;i++)box(-32+i,-7,1,-r()*9,'#ffc443');
        glow(-28,-8,19,'#ff7827a2');
      }
    }
    function market(){
      box(-32,-34,64,34,ink);box(-30,-33,60,31,wood);
      for(let i=-27;i<30;i+=9) {
        box(i,-27,7,12,'#261729');box(i,-16,7,2,gold);
        for(let j=0;j<4;j++)oval(i+r()*6,-19-r()*4,2,2,[jade[5],gold,'#ec6a52','#ffe0a1'][j]);
      }
      for(let i=-35;i<35;i+=7){
        const alt=(i+35)%14===0;
        box(i,-45,7,17,alt?'#147972':'#f2bd77');box(i,-32,7,6,alt?'#114452':'#af5a3a');
        box(i+1,-26,5,2,alt?'#156269':'#cf8a4a');
      }
      box(-36,-46,72,2,ink);box(-39,-33,78,2,'#733731');box(-39,-33,78,1,gold);
      for(const x of [-31,31])lantern(x,-20);
      for(let i=-29;i<=27;i+=9){
        box(i,-12,8,12,'#9a4930');box(i+1,-11,6,2,'#c77644');
        oval(i+3,-12,4,3,ink);oval(i+3,-13,3,2,i%2?'#9acf64':'#d26b51');
      }
    }
    switch(type) {
      case 'bloom':tree(true);break;
      case 'pine':tree(false);break;
      case 'bamboo':bamboo();break;
      case 'rock':stone(1,0,12);stone(-9,2,6);break;
      case 'bush':crown(0,-5,13,7,jade);break;
      case 'hall':house(57,43);break;
      case 'forge':house(36,37);break;
      case 'stall':market();break;
      case 'light':
        for(let j=0;j<3;j++){
          box(-7+j,-j*3-2,15-j*2,4,ink);box(-6+j,-j*3-2,13-j*2,2,'#807572');box(-5+j,-j*3-2,8-j*2,1,'#c6ad84');
        }
        box(-2,-36,5,28,ink);box(-1,-36,2,27,'#ae5035');
        box(-8,-36,17,3,ink);box(-7,-36,15,1,gold);
        lantern(0,-27);oval(0,-38,5,2,ink);box(-1,-42,3,4,gold);dot(0,-43,cream);
        break;
      case 'wall':
        box(-9,-17,18,18,wood);box(-8,-13,17,12,'#ab8967');
        box(-9,-19,18,6,ink);box(-9,-18,18,2,'#38495a');
        for(let i=-9;i<=9;i+=3)box(i,-18,1,4,'#75818a');
        box(-9,-4,18,3,'#4c4550');break;
      case 'gate':
        for(const x of [-36,36]){
          box(x-5,-53,11,54,ink);box(x-3,-51,7,49,'#922a28');box(x-3,-46,2,40,'#e85231');
          box(x-6,-5,13,6,ink);box(x-5,-4,11,3,'#8c7471');
          lantern(x*.68,-32);
        }
        box(-49,-51,99,10,wood);box(-49,-46,99,2,gold);
        roof(0,-53,53,11,['#1c1928','#26354a','#33495c','#658291','#9d9b83']);break;
      case 'tent':
        poly([-35,0,-6,-51,8,-51,35,0],ink);
        poly([-32,-2,-5,-49,6,-49,32,-2],'#9d4845');
        poly([-32,-2,-5,-49,0,-49,-10,-2],'#cf6b49');
        poly([-10,0,0,-31,13,0],ink);line(0,-50,0,-67,wood,2);box(2,-66,15,8,'#cc3030');break;
      case 'fire':
        for(let i=-8;i<=8;i+=4)stone(i,0,3);
        for(let i=-6;i<6;i++)box(i,-2,2,-r()*16,'#ff6320');
        oval(0,-5,4,5,'#ffe372');glow(0,-9,24,'#ff972488');break;
      case 'sign':
        box(-2,-20,5,20,ink);box(-1,-20,2,20,'#ae5f30');box(-10,-20,19,8,ink);
        box(-9,-19,17,6,'#995533');line(-4,-17,5,-17,cream);line(2,-19,5,-17,cream);line(2,-15,5,-17,cream);
    }
    return g.canvas;
  }
  VK.propSprite=propSprite;
})();
