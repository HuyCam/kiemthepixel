// UI icon set on a 32 px grid.
(() => {
  const {pen,surface,actor}=VK;
  const black='#0c1423',dark='#5d3025',gold='#ffc667',white='#fff5c4',blue='#5de4ee';
  function icon(id) {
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
    switch(id) {
      case 'portrait':case 'portrait1':case 'portrait2':
        oval(16,16,16,16,'#214657');glow(21,19,16,'#6debaaab');
        g.drawImage(actor(id==='portrait1'?'spear':id==='portrait2'?'staff':'hero'),16,13,29,29,0,0,32,32);break;
      case 's0':case 'item0':
        glow(16,16,19,'#1dc5eecc');
        if(id==='s0'){
          slash(16,15,15,9,blue,.45,3.4,2);slash(16,16,14,7,'#b4ffff',.42,2.7,1);
        }
        blade(10,19,14,'#86d8ff');break;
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
      case 's1':
        glow(17,15,19,'#1265f4');
        for(let j=0;j<4;j++){
          const v=3+j*4;
          line(v,22,v+10,12,'#4bb5ff');line(v,24,v+6,18,'#2573e1');
        }
        poly([5,28,11,12,28,4,21,21],'#54f5ff');poly([9,24,15,14,28,4,19,18],'#fff');
        line(8,10,24,19,'#e2fbff');line(16,6,17,25,'#acdeff');break;
      case 's2':
        glow(16,16,19,'#c42bd2');
        for(let i=-2;i<=2;i++){
          g.save();g.translate(16,24);g.rotate(i*.65);
          poly([0,1,-5,-9,0,-20,5,-9],'#ae5cd6');
          poly([0,0,-4,-9,0,-19,4,-9],'#ffa2f7');
          poly([0,0,0,-16,3,-9],'#fff4f0');g.restore();
        }
        glow(16,21,8,'#ffafff');box(14,21,5,2,white);break;
      case 's3':
        glow(16,16,18,'#fc5417');
        slash(16,16,11,11,'#fa8212',.8,5.9,4);slash(16,16,12,12,white,1.5,5,1);
        poly([28,5,22,15,25,20,14,23,10,19,17,17,12,13,8,16,10,10,6,5,16,9,21,9],gold);
        line(18,10,12,3,white,2);line(17,14,20,16,dark,2);box(20,15,2,1,white);break;
      case 'potion':
        glow(16,16,17,'#f43c455c');
        oval(16,20,10,9,black);oval(16,20,9,8,'#ffd68e');
        oval(16,20,8,7,'#943040');oval(15,19,7,6,'#ec3041');
        box(12,8,8,6,'#ea6353');box(13,4,6,5,'#ad6336');box(11,7,10,3,dark);box(11,7,10,1,gold);
        box(10,16,2,4,'#ffb8a3');box(15,16,2,8,white);box(12,19,8,2,white);break;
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
  Object.assign(VK,{icon,iconURL});
})();
