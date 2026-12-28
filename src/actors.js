(() => {
  const {pen,surface}=VK;
  const ink='#100f23',gold='#f0ae43',light='#ffefac',skin='#ffd19e',rose='#c27465';
  const clothes={
    hero:['#252d53','#556099','#94b9d5','#ebfaff','#18c6b4'],
    elder:['#483354','#965050','#d17c43','#fbc276','#e9d595'],
    herbalist:['#29305a','#3b6487','#39c3ae','#bcffdb','#fc7f98'],
    smith:['#322438','#713b39','#b85e3d','#e5a576','#76aaa4'],
    rogue:['#23182b','#442637','#893345','#d64249','#da4941'],
    boss:['#231633','#55264b','#a93847','#ee7246','#ffae2b'],
    spear:['#421e29','#87363c','#d66231','#ffca65','#f12f46'],
    staff:['#372350','#815aa2','#af86de','#ffe1fe','#ffd75c'],
    friend:['#352647','#67428b','#bc80c8','#ffe2dc','#f6ad46']
  };
  const cache=new Map();
  function actor(type,frame=0) {
    const key=type+frame;
    if(cache.has(key))return cache.get(key);
    const g=surface(64,56);g.translate(32,53);
    const {box,dot,line,oval,poly,glow}=pen(g);
    const step=[0,0,1,2,1,0,-1,-2,-1,0,0][frame];
    const swinging=frame>=9;
    if(type==='fox'||type==='cat') {
      const cat=type==='cat',base=cat?'#f7c268':'#e25640',bright=cat?'#fff5c4':'#ff9652';
      for(const x of [-7,4]) {
        box(x+(x<0?step:-step),-6,4,7,ink);box(x+1+(x<0?step:-step),-5,2,4,base);
      }
      g.translate(0,Math.abs(step)===2?-1:0);
      for(let i=0;i<(cat?1:2);i++){
        const dx=frame%2?2:0;
        poly([-4,-4,-16,-5,-23+dx,-18-i*5,-11,-13,-5,-14],ink);
        poly([-6,-5,-15,-6,-21+dx,-16-i*5,-11,-12,-6,-12],base);
        poly([-18,-10,-21+dx,-16-i*5,-14,-13],light);
      }
      oval(-2,-8,10,6,ink);oval(-2,-8,9,5,base);oval(0,-6,6,3,bright);
      for(const x of [-2,8]) {
        poly([x,-12,x-1,-23,x+6,-15],ink);
        poly([x+1,-14,x,-20,x+5,-15],bright);
      }
      oval(6,-12,8,6,ink);oval(6,-12,7,5,base);
      box(1,-11,12,3,light);box(3,-9,8,2,light);
      for(const x of [3,10]){box(x,-14,2,4,ink);dot(x,-14,'#fff')}
      box(7,-10,2,1,ink);
      if(!cat) {dot(7,-16,light);box(6,-15,3,1,'#ffed80')}
    } else {
      const [shadow,mid,cloth,shine,accent]=clothes[type], old=type==='elder',boss=type==='boss';
      const hair=old?'#8e828b':'#232036',hairHi=old?'#f6e5cd':'#443c5a';
      const wind=(frame%2)*2;
      for(const s of [-1,1]) {
        const x=s*(4+step);
        box(x-2,-8,5,9,ink);box(x-1,-7,3,5,mid);box(x-1,-3,3,1,gold);box(x,-1,4,2,ink);
      }
      g.translate(swinging?2:0,frame===1||Math.abs(step)===2?-1:0);
      // Long hair tied with a trailing sash.
      poly([-4,-31,-11,-31,-15,-20,-20,-15,-11,-16,-7,-18,-5,-9,0,-18],ink);
      line(-7,-30,-12,-19,hair,3);line(-11,-20,-15,-18,hairHi);
      for(const y of [-19,-12]){
        line(-4,y,-12,y+2,shadow,3);line(-12,y+2,-20,y+wind,accent,2);line(-20,y+wind,-23,y+4,accent);
      }
      // Robe, sleeves, wrapped collar and leather belt.
      poly([-6,-20,6,-20,11,-4,7,-2,0,-5,-5,-2,-13,-4],ink);
      poly([-5,-19,5,-19,9,-5,6,-4,0,-7,-5,-4,-11,-5],cloth);
      poly([-5,-17,0,-14,-4,-4,-9,-5],mid);
      poly([3,-17,4,-7,0,-5,-3,-7],shadow);
      line(-7,-6,-4,-12,shine,2);line(5,-11,7,-5,shine);
      for(const s of [-1,1]){
        const x=8*s,y=swinging&&s===1?-17:-10;
        line(s*4-3,-20,x-3,y-3,ink,7);line(s*4-2,-19,x-2,y-3,cloth,5);
        line(s*4-1,-19,x-1,y-5,shine,2);box(x-3,y-3,6,2,shadow);box(x-2,y-3,4,1,gold);
        box(x-2,y-1,5,4,ink);box(x-1,y,3,2,skin);
      }
      box(-5,-20,11,8,cloth);
      line(-4,-19,1,-14,shine,2);line(4,-19,-2,-13,shadow,2);line(5,-19,-1,-13,gold);
      box(-6,-13,13,3,ink);box(-5,-12,11,1,accent);box(0,-13,3,3,gold);dot(1,-12,light);
      // Face, fringe, hairpin and topknot.
      oval(0,-26,8,8,ink);oval(0,-27,7,6,hair);oval(-3,-29,4,2,hairHi);
      oval(2,-23,6,5,ink);oval(2,-23,5,4,rose);box(-3,-26,10,6,skin);box(-1,-20,6,1,skin);
      box(-6,-25,3,4,rose);box(-5,-24,2,2,skin);
      for(const x of [0,5]) {
        box(x-1,-25,3,1,ink);box(x,-24,2,frame===10?1:3,ink);dot(x,-24,'#55405a');
        dot(x-1,-21,'#ed957c');
      }
      poly([-7,-30,5,-32,9,-26,5,-27,3,-29,-1,-25,-3,-25,-4,-20,-6,-24],hair);
      line(-4,-26,1,-30,hairHi);line(4,-31,7,-27,hairHi);
      oval(-3,-35,5,4,ink);oval(-3,-35,4,3,hair);line(-5,-37,-2,-37,hairHi,2);
      box(-7,-33,9,2,gold);box(-4,-33,3,1,light);line(-10,-31,3,-35,gold);dot(-10,-31,light);
      if(old){
        poly([-4,-21,2,-19,8,-21,5,-15,1,-11,-3,-17],'#b9a3a2');
        line(-3,-21,2,-16,'#fff4d8',2);line(6,-20,2,-15,'#f7dbb7',2);
        line(10,0,10,-30,ink,3);line(11,0,11,-29,'#b57845');oval(11,-29,3,3,gold);oval(11,-29,2,2,'#45e7cb');
      } else if(type==='herbalist') {
        for(let x of [-7,6]){oval(x,-30,3,2,'#f05671');dot(x,-31,light);box(x,-29,1,4,gold)}
      } else if(type==='smith') {
        box(-4,-22,12,4,'#452137');box(-2,-19,7,2,'#622839');
        line(9,-9,10,-20,'#9f5d31',3);box(6,-22,12,6,ink);box(7,-21,10,3,'#8e98ac');
      } else {
        if(type==='rogue'||boss){
          box(-5,-22,13,4,shadow);box(-6,-22,13,1,accent);box(-6,-27,14,2,mid);
          if(boss)for(const s of [-1,1]){
            poly([s*4,-29,s*13,-41,s*11,-30,s*6,-27],gold);line(s*8,-31,s*12,-39,light);
            box(s*3,-24,3,2,'#ff4b1f');glow(s*3,-23,6,'#ff4328c9');
          }
        }
        // The weapon pivots around the right hand during a strike.
        if(type==='spear'){
          const angle=frame===10?.1:frame===9 ? 1 : .59;
          g.save();g.translate(9,swinging?-15:-9);g.rotate(angle);
          box(-2,-26,4,39,ink);box(-1,-26,2,38,'#c37842');
          box(-1,-26,1,36,gold);box(-2,-23,4,3,gold);
          poly([-3,-24,0,-35,3,-24,0,-21],'#cefaff');
          poly([0,-35,3,-24,0,-21],'#65aac1');
          poly([-2,-22,-9,-13,-4,-15,0,-22],'#ff4031');
          g.restore();
        } else if(type==='staff') {
          const dx=swinging?19:13,dy=swinging?-19:-29;
          line(6,-1,dx,dy,ink,3);line(7,-1,dx+1,dy,gold);
          oval(dx,dy,6,6,'#753c64');oval(dx,dy,5,5,gold);oval(dx,dy,4,4,'#864aca');
          oval(dx,dy,2,2,'#fff2ff');glow(dx,dy,12,'#fb89ff7f');
        } else {
        // Three poses for the jian.
        const x=9,y=swinging?-15:-9,dx=frame===9?13:frame===10?20:13,dy=frame===9?-21:frame===10?1:-16;
        line(x,y,x+dx,y+dy,ink,3);line(x+1,y,x+dx+1,y+dy,boss?'#ff7943':'#77daff',2);
        line(x+1,y-1,x+dx+1,y+dy-1,'#f4ffff');
        line(x-1,y-4,x+5,y+1,'#673534',3);line(x-1,y-4,x+5,y+1,gold,2);
        line(x-3,y+4,x+1,y,ink,2);box(x-4,y+4,3,2,gold);dot(x+2,y-2,light);
        if(type==='hero')glow(x+dx,y+dy,6,'#63fdff9c');
        }
      }
    }
    cache.set(key,g.canvas);
    return g.canvas;
  }
  VK.actor=actor;
})();
