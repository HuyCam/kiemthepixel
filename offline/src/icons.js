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
    // The later sects: a:key:k is a skill icon (b the basic attack), w:key the weapon, drawn by the sect's file.
    const sect=/^(a|w):([a-z]+)(?::(b|\d))?$/.exec(id);
    if(sect?.[1]==='a') {
      const pic=surface(64,64);
      pic.scale(1/.75,1/.75);art.stamp(pic,sect[2]+'fx',(sect[3]==='b'?8:Number(sect[3]))*64,0,64,64,0,0,0,0);
      return pic.canvas;
    }
    if(sect) {
      const g=surface(32,32);VK.sectArt[sect[2]].gear.icon(g);
      return g.canvas;
    }
    // Skill icons: kb, fb, pb or wb is a basic attack, a digit is the skill's own number.
    const skill=/^([kfpw])(b|\d)$/.exec(id);
    if(skill) {
      const pic=surface(64,64),sheet={k:'kingfx',f:'flamefx',p:'palmfx',w:'swordfx'}[skill[1]];
      pic.scale(1/.75,1/.75);art.stamp(pic,sheet,(skill[2]==='b'?8:Number(skill[2]))*64,0,64,64,0,0,0,0);
      return pic.canvas;
    }
    // Kiếm Khí Tung Hoành: the great sword and the ring, packed beside the pieces of its effect.
    if(id==='storm') {
      const pic=surface(64,64);
      if(art.has('stormfx'))pic.drawImage(art.image('stormfx'),384,283,64,64,0,0,64,64);
      return pic.canvas;
    }
    // Xích Diễm Hộ Thể: the hero's own face with the discipline's flames all round.
    if(id==='mantle') {
      const pic=surface(64,64);
      pic.fillStyle='#2a0c08';pic.fillRect(0,0,64,64);
      pen(pic).glow(32,34,34,'#ff6a1ec0');
      if(art.has('fire')) {
        const flame=(column,x,y,size)=>pic.drawImage(art.image('fire'),column*64,0,64,64,x-size*31/64,y-size*53/64,size,size);
        for(const [column,x,y] of [[5,14,46],[6,50,46],[7,32,36]])flame(column,x,y,56);
        if(art.has('face3'))art.paint(pic,'face3',32,49,32,32,false,false);
        for(const [column,x,y] of [[3,10,62],[2,32,66],[3,54,62]])flame(column,x,y,40);
      }
      return pic.canvas;
    }
    // Battle skills with a file of their own draw their icon there.
    if(VK.spellIcons?.[id])return VK.spellIcons[id]();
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
    // The open palm of the Beggars' Sect bracers.
    const palm=(x,y,s,c='#f0b07c')=>{
      for(const [grow,q] of [[1,black],[0,c]]) {
        for(const [u,v,h] of [[-5,-8,9],[-2,-11,12],[1,-10,11],[4,-7,8]])box(x+u*s-grow,y+v*s-grow,2*s+grow*2,h*s+grow*2,q);
        box(x-5*s-grow,y-1*s-grow,11*s+grow*2,8*s+grow*2,q);
        poly([x+5*s,y+5*s+grow,x+9*s+grow,y-2*s-grow,x+7*s,y-3*s-grow,x+4*s,y],q);
      }
      line(x-3*s,y+3*s,x+4*s,y+1*s,'#a85a3c');line(x-3*s,y+5*s,x+2*s,y+5*s,'#a85a3c');
    };
    switch(id) {
      case 'palm':glow(16,16,19,'#1f8a5f');palm(15,17,1.2);box(9,26,14,4,white);box(9,28,14,1,'#e2483a');break;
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
  // The battle's own skills; 35 to 37 wear the icons the discipline has for them already.
  const arcaneIcons={35:'f6',36:'f5',37:'f4',38:'mantle',39:'storm'};
  // The files in siege/kits add their own.
  // The icon of a skill depends on the discipline, and on the chosen form.
  const skillIcon=(p,i)=>arcaneIcons[i]||(VK.sects[p.school]?'a:'+VK.sects[p.school].key+':'+(i?i-VK.sects[p.school].first:'b'):p.school===5?(i?'w'+(i-VK.sworn):'wb'):p.school===4?(i?'p'+(i-VK.den):'pb'):p.school===1&&i>=4?'k'+(i-4):p.school===3?'f'+(i===3&&p.form===1?4:i):i?'s'+i:['s0','kb','staff'][p.school]);
  Object.assign(VK,{icon,iconURL,skillIcon,arcaneIcons});
})();
