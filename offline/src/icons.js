// UI icon set on a 32 px grid.
(() => {
  const {pen,surface,art}=VK;
  const black='#0c1423',dark='#5d3025',gold='#ffc667',white='#fff5c4',blue='#5de4ee';
  function icon(id) {
    if(id==='elixir') {
      // The mana potion is the healing potion with its reds turned blue.
      const g=surface(60,60);g.drawImage(icon('potion'),0,0,60,60);
      const pixels=g.getImageData(0,0,60,60),d=pixels.data;
      for(let i=0;i<d.length;i+=4) {
        const [r,v,b]=[d[i],d[i+1],d[i+2]];
        if(r>v*1.6&&r>b*1.3){d[i]=b*.6;d[i+1]=Math.min(255,v+r*.35);d[i+2]=Math.min(255,r*1.1)}
      }
      g.putImageData(pixels,0,0);return g.canvas;
    }
    if(art.has(id)&&['s0','s1','s2','s3','potion','auto'].includes(id)) {
      const pic=surface(60,60);
      pic.scale(2,2);art.paint(pic,id,15,30,30,30,false,false);
      return pic.canvas;
    }
    if(id.startsWith('portrait')){
      const pic=surface(64,64);
      pic.fillStyle='#191312';pic.fillRect(0,0,64,64);
      pic.scale(2,2);art.paint(pic,id.replace('portrait','face'),16,33,34,34,false,false);
      return pic.canvas;
    }
    const g=surface(32,32),{box,line,dot,oval,poly,glow,trim}=pen(g);
    function slash(x,y,a,b,c,start,end,width) {
      g.beginPath();g.ellipse(x,y,a,b,-.62,start,end);g.strokeStyle=c;g.lineWidth=width;g.stroke();
    }
    function blade(x,y,w,c) {
      line(x,y,x+w,y-w,black,5);line(x+1,y,x+w+1,y-w,c,3);line(x,y,x+w+2,y-w-2,'#fff');
      line(x-3,y-3,x+4,y+4,dark,3);line(x-3,y-3,x+4,y+4,gold,2);
      line(x-4,y+6,x,y+2,dark,3);line(x-4,y+5,x,y+1,'#f3964a',2);
      box(x-5,y+6,3,2,gold);box(x,y+1,2,2,white);
    }
    // Flame spear techniques: a dark ember tile with one clear shape each.
    const fire=(x,y,w,h,lean=0)=>{
      for(const [k,c] of [[1,'#8e1c10'],[.82,'#e8481a'],[.6,'#ff9b2b'],[.34,'#ffe98a']])
        poly([x-w*k,y,x-w*k*.8,y-h*k*.45,x+lean*k,y-h*k,x+w*k*.8,y-h*k*.42,x+w*k,y,x,y+w*k*.5],c);
    };
    const petal=(cx,cy,a,l,w)=>{
      const u=Math.cos(a),v=Math.sin(a);
      for(const [k,c] of [[1,'#8e1c10'],[.84,'#ef5a1e'],[.55,'#ffb23a']])
        poly([cx,cy,cx+u*l*k*.55-v*w*k,cy+v*l*k*.55+u*w*k,cx+u*l*k,cy+v*l*k,cx+u*l*k*.55+v*w*k,cy+v*l*k*.55-u*w*k],c);
    };
    const lance=(x,y,u,v)=>{
      line(x,y,u,v,black,4);line(x,y,u,v,'#a3222a',2);
      poly([u-5,v+1,u+6,v-6,u-1,v+5],white);line(u-6,v-3,u+3,v+6,gold,2);
    };
    if(/^f[0-6]$/.test(id)) {
      box(0,0,32,32,'#1d0b0b');glow(16,17,20,'#a02a12');
    }
    // Heavenly spear skills: gold on night blue.
    const beam=(x,y,u,v,w=2)=>{line(x,y,u,v,'#a8641a',w+2);line(x,y,u,v,'#ffd84f',w);line(x,y,u,v,white,1);box(u-1,v-1,3,3,white)};
    const bolt=(x,y,s=1)=>poly([x+4*s,y,x-4*s,y+11*s,x,y+11*s,x-4*s,y+21*s,x+6*s,y+8*s,x+1*s,y+8*s],'#ffe98a');
    const halo=(r,c,w=2)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(16,16,r,0,7);g.stroke()};
    if(/^k\d+$/.test(id)) {
      box(0,0,32,32,'#0c1530');glow(16,16,20,'#3357a8');
    }
    // Cái Bang skills: a jade dragon and the open palm on deep green.
    const palm=(x,y,s,c='#f0b07c')=>{
      for(const [grow,q] of [[1,black],[0,c]]) {
        for(const [u,v,h] of [[-5,-8,9],[-2,-11,12],[1,-10,11],[4,-7,8]])box(x+u*s-grow,y+v*s-grow,2*s+grow*2,h*s+grow*2,q);
        box(x-5*s-grow,y-1*s-grow,11*s+grow*2,8*s+grow*2,q);
        poly([x+5*s,y+5*s+grow,x+9*s+grow,y-2*s-grow,x+7*s,y-3*s-grow,x+4*s,y],q);
      }
      line(x-3*s,y+3*s,x+4*s,y+1*s,'#a85a3c');line(x-3*s,y+5*s,x+2*s,y+5*s,'#a85a3c');
    };
    const wyrm=(pts,w=3)=>{
      for(const [grow,c] of [[2,'#07231a'],[0,'#2fc98a']])for(let i=0;i+3<pts.length;i+=2)
        line(pts[i]-grow/2,pts[i+1]-grow/2,pts[i+2]-grow/2,pts[i+3]-grow/2,c,w+grow);
      for(let i=2;i+1<pts.length-2;i+=2)box(pts[i],pts[i+1]-2,2,2,gold);
      const [x,y]=pts.slice(-2);
      box(x-3,y-3,9,8,'#07231a');box(x-2,y-2,7,6,'#7df0b4');box(x+1,y-1,2,2,'#c22a2a');box(x-3,y-5,2,3,gold);box(x+3,y-5,2,3,gold);
    };
    const curl=(cx,cy,r,from,to,n=12)=>Array.from({length:n+1},(_,i)=>{const a=from+(to-from)*i/n;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r]}).flat();
    if(/^p\d$/.test(id)) {
      box(0,0,32,32,'#0a2219');glow(16,16,20,'#1f8a5f');
    }
    switch(id) {
      case 'p0':halo(13,gold);palm(15,17,1);break;
      case 'p1':wyrm([2,28,7,22,5,16,10,12,15,16,20,14,23,8]);palm(23,24,.7);break;
      case 'p2':for(let i=0;i<6;i++){const a=i*1.0472,c=curl(16,16,11,a,a+.75,5);
        for(let j=0;j+3<c.length;j+=2)line(c[j],c[j+1],c[j+2],c[j+3],'#2fc98a',3);box(c.at(-2),c.at(-1),4,4,gold)}
        oval(16,16,4,4,white);break;
      case 'p3':wyrm([4,26,9,21,15,24,21,20,18,13,12,11],3);for(const y of [24,28])for(let x=0;x<32;x+=8){line(x,y,x+4,y-2,'#5de4ee',2);line(x+4,y-2,x+8,y,'#5de4ee',2)}break;
      case 'p4':wyrm([27,2,21,5,25,10,17,12,20,18,14,21]);for(const [u,v] of [[4,29],[10,27],[20,28],[27,29]])line(16,26,u,v,gold,2);break;
      case 'p5':palm(16,13,1,'#ffcf7a');for(const [u,v] of [[3,30],[11,30],[21,30],[29,30]])line(16,22,u,v,'#2fc98a',2);break;
      case 'p6':for(let i=0;i<3;i++){poly([6+i*8,4,10+i*8,5,8+i*7,20,3+i*7,29],'#07231a');poly([7+i*8,5,9+i*8,6,7+i*7,19,4+i*7,27],i%2?gold:'#7df0b4')}break;
      case 'p7':for(let i=0;i<3;i++)halo(5+i*4.5,['#c8ffe0','#2fc98a',gold][i]);poly([12,8,20,8,24,14,21,15,21,25,11,25,11,15,8,14],black);
        poly([13,9,19,9,22,13,20,14,20,24,12,24,12,14,10,13],'#2f9a5c');box(12,18,8,2,'#e2483a');line(16,9,14,16,white);break;
      case 'palm':glow(16,16,19,'#1f8a5f');palm(15,17,1.2);box(9,26,14,4,white);box(9,28,14,1,'#e2483a');break;
      case 'k0':box(9,5,2,24,gold);poly([11,5,27,8,23,13,27,18,11,17],'#e2483a');for(const y of [8,11,14])box(13,y,8,1,'#ffe98a');box(16,8,2,7,'#ffe98a');oval(10,4,2,2,white);break;
      case 'k1':for(let i=0;i<8;i++){const a=i*.7854;line(16+Math.cos(a)*7,16+Math.sin(a)*7,16+Math.cos(a)*13,16+Math.sin(a)*13,gold,2)}
        oval(16,16,6,6,'#d98a1c');oval(16,16,4,4,white);break;
      case 'k2':oval(22,9,7,7,'#f1ecd0');oval(25,7,6,6,'#0f1b3c');for(let i=0;i<4;i++)beam(2+i*5,29,9+i*6,15+i%2*3,1);
        for(const [u,v] of [[5,5],[10,10],[4,14]]){box(u,v-1,1,3,white);box(u-1,v,3,1,white)}break;
      case 'k3':for(let i=0;i<8;i++){const a=i*.7854;beam(16+Math.cos(a)*3,16+Math.sin(a)*3,16+Math.cos(a)*13,16+Math.sin(a)*13,1)}
        oval(16,16,4,4,'#c22a2a');break;
      case 'k4':halo(13,'#5de4ee');bolt(9,4,.9);bolt(23,8,.9);beam(5,28,18,10);break;
      case 'k5':halo(13,'#4a7fd8',2);oval(16,16,9,9,'#2f8f86');oval(16,16,8,8,'#7fe0c4');oval(14,13,3,2,white);oval(16,16,3,3,'#12305c');for(let i=0;i<8;i++){const a=i*.7854;box(15+Math.cos(a)*13,15+Math.sin(a)*13,3,3,i%2?'#9fd4ff':white)}break;
      case 'k6':for(const y of [5,10,15])line(1,y+10,9,y+7,'#a8641a',2);beam(4,26,28,5,1);
        poly([9,29,10,19,15,11,18,5,20,9,24,12,28,18,26,21,22,20,19,21,22,29],'#7a3b10');
        poly([11,28,12,19,16,12,18,8,20,11,23,13,26,18,25,19,21,18,17,20,20,28],gold);
        poly([9,24,10,17,15,10,13,19,12,26],'#e2483a');box(20,13,2,2,'#7a3b10');box(13,22,6,1,white);box(13,25,7,1,white);break;
      case 'f0':
        for(let i=0;i<22;i++){const x=4+i,y=27-i+Math.sin(i*.75)*5;box(x-1,y-1,5,5,i%3?'#e8481a':'#8e1c10');box(x,y,3,3,'#ff9b2b')}
        lance(4,28,24,8);break;
      case 'f1':
        for(let i=0;i<4;i++)fire(5+i*7,28-i,5,11+i*5,2);
        line(1,29,30,29,'#5d3025',2);break;
      case 'f2':
        for(let i=0;i<8;i++)petal(16,17,i*.7854,14,4);
        oval(16,17,4,3,gold);oval(16,17,2,2,white);break;
      case 'f3':
        fire(7,28,5,15,-2);fire(25,28,5,16,2);fire(16,29,8,26);break;
      case 'f4':
        for(const [u,v] of [[3,5],[3,19],[12,2],[29,16],[28,28],[15,29]])line(17,14,u,v,'#e8481a',2);
        oval(18,13,8,8,'#ff9b2b');oval(18,13,5,5,'#ffe98a');lance(2,30,20,11);break;
      case 'f5':
        for(let i=0;i<12;i++)petal(16,18,i*.5236+.26,15,3);
        for(let i=0;i<6;i++)petal(16,18,i*1.0472,10,3);
        fire(16,20,5,18);break;
      case 'f6':
        oval(16,14,10,9,black);oval(16,14,9,8,'#c9b9a4');box(11,20,10,7,black);box(12,20,8,6,'#a8957f');
        for(const x of [9,18]){box(x,12,5,5,black);box(x+1,13,3,3,'#ff5a24');box(x+2,14,1,1,white)}
        box(15,18,2,3,black);for(let i=0;i<3;i++)box(13+i*3,22,1,4,black);
        fire(6,9,3,8,-2);fire(26,9,3,8,2);break;
      case 'item0':
        glow(16,16,19,'#1dc5eecc');blade(10,19,14,'#86d8ff');break;
      case 'spear':
        glow(16,16,19,'#e44528');
        line(3,27,24,6,dark,3);line(3,27,24,6,gold);
        poly([16,10,29,3,22,16,18,15],'#97cfff');line(17,13,28,3,white,2);
        poly([16,11,4,15,9,18,16,15],'#ff6840');line(14,12,20,18,gold,2);break;
      case 'staff':
        glow(18,14,18,'#c650ef');
        line(6,27,20,10,dark,3);line(6,27,20,10,gold,2);
        oval(20,11,8,8,gold);oval(20,11,6,6,'#8542be');
        oval(19,10,4,4,'#dda6fc');oval(18,9,2,2,white);break;
      case 'bag':
        oval(16,19,12,10,black);oval(16,19,11,9,'#9d4b25');oval(15,18,9,7,'#e79339');
        poly([13,12,8,4,15,6,19,3,24,5,19,12],gold);
        box(10,9,13,4,dark);box(10,10,13,2,'#f8bd60');line(17,11,25,19,gold,2);
        oval(15,20,5,5,dark);oval(15,20,4,4,gold);box(14,19,3,3,dark);line(11,18,14,16,white);break;
      case 'skills':
        box(5,6,22,22,black);box(6,5,20,21,'#ecc079');box(6,4,20,19,'#305882');box(7,4,2,19,'#71adbd');
        trim(6,4,21,21,[gold]);box(18,7,6,12,white);box(20,9,2,7,dark);
        for(let j=0;j<4;j++)box(5,7+j*4,6,1,white);box(17,25,4,4,'#ef4643');break;
      case 'item1':
        poly([3,12,10,6,16,9,23,6,30,12,26,20,23,18,25,28,7,28,9,17,5,20],'#60afbc');
        line(10,6,18,14,white,2);line(21,6,10,19,gold,2);box(8,18,16,3,dark);box(14,18,4,3,gold);break;
      case 'item2':
        line(8,3,16,12,gold);line(24,3,16,12,gold);
        oval(16,18,10,10,gold);oval(16,18,9,9,'#27bf94');oval(16,18,4,4,'#13454a');
        line(9,16,13,11,white,2);box(14,7,4,4,gold);break;
      case 'scroll':
        box(6,6,19,21,'#ffe5a1');box(7,6,2,19,'#d49749');
        for(const y of [4,24]){box(3,y,25,4,dark);box(5,y,21,2,'#ce7132');box(5,y,21,1,gold)}
        for(let j=0;j<3;j++)box(11,11+j*4,10-j*2,1,'#904929');box(18,17,5,5,'#c33828');break;
      case 'home':
        poly([1,11,6,12,16,4,26,12,31,11,26,16,6,16],gold);box(8,17,16,9,'#d76738');
        box(13,19,6,7,dark);box(5,26,22,2,gold);box(6,17,20,1,white);line(12,9,16,5,white);break;
      case 'options':
        for(let i=0;i<8;i++) {
          const a=i*.7854;box(14+Math.cos(a)*10,14+Math.sin(a)*10,5,5,gold);
        }
        oval(16,16,10,10,gold);oval(16,16,7,7,black);oval(16,16,5,5,'#4bc3ab');oval(15,15,3,3,'#95ead3');break;
      case 'auto':
        slash(16,16,11,11,gold,1,5.7,2);poly([23,4,29,13,20,12],white);poly([13,10,23,16,13,23],white);break;
      case 'coin':
        oval(16,16,13,13,dark);oval(16,15,12,12,gold);oval(16,15,9,9,'#cf7627');
        trim(11,10,10,10,[white,gold]);box(13,12,6,6,dark);line(8,9,12,5,white,2);break;
    }
    return g.canvas;
  }
  const data=new Map();
  function iconURL(id) {
    if(!data.has(id))data.set(id,icon(id).toDataURL());
    return data.get(id);
  }
  // The icon of a skill depends on the discipline, and on the chosen form.
  const skillIcon=(p,i)=>p.school===4?(i?'p'+(i-VK.den):'palm'):p.school===1&&i>=4?'k'+(i-4):p.school===3?'f'+(i===3&&p.form===1?4:i):i?'s'+i:['s0','spear','staff'][p.school];
  Object.assign(VK,{icon,iconURL,skillIcon});
})();
