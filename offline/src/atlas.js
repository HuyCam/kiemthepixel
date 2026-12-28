// Source rectangles and foot pivots for our original hand-posed sprite sheets.
// [left, top, right, bottom, horizontal anchor in source pixels]
(() => {
  const {surface}=VK;
  const regions={
    cast:{
      hero:[18,10,406,403,216],spear:[418,5,820,404,615],staff:[883,16,1184,404,1028],
      elder:[60,424,325,824,185],herbalist:[512,427,717,826,610],smith:[909,425,1188,825,1032],
      rogue:[31,922,359,1236,184],boss:[411,834,810,1241,588],fox:[817,868,1230,1234,1049],
      face:[119,9,284,171],face1:[504,7,677,178],face2:[944,12,1104,172],
    },
    places:{
      hall:[10,13,450,412],stall:[450,67,841,409],forge:[854,35,1261,410],
      bloom:[5,425,426,810,185],pine:[427,435,892,810,595],bamboo:[892,416,1242,805],
      rock:[8,865,409,1220],light:[503,827,759,1232],well:[856,830,1243,1229]
    },
    extras:{
      gate:[23,50,448,444],tent:[448,3,892,433],sign:[945,58,1229,443],
      s0:[57,461,397,793],s1:[458,461,796,793],s2:[861,461,1202,793],
      s3:[54,832,399,1178],potion:[459,832,799,1178],auto:[861,832,1204,1178]
    },
    garden:{
      willow:[52,20,391,414,193],cedar:[462,15,785,410,618],lamp:[935,23,1165,411,996],
      tea:[25,457,410,800],stele:[445,435,801,804],bush:[860,480,1230,792],
      lotus:[42,894,398,1190],cart:[430,912,809,1199],dummy:[890,840,1190,1208]
    },
    moves:{
      hero0:[12,20,334,312,187],hero1:[414,11,689,321,564],hero2:[785,18,1094,315,958],hero3:[1159,46,1534,314,1307],
      spear0:[10,344,347,650,187],spear1:[408,331,698,655,558],spear2:[785,348,1115,655,958],spear3:[1152,380,1535,656,1314],
      staff0:[18,685,324,1005,184],staff1:[430,675,682,1002,560],staff2:[782,695,1093,1005,952],staff3:[1145,716,1532,1002,1314]
    }
  };
  const cache=new Map(),assets=new Map();
  async function loadArt(loader) {
    await Promise.all(Object.entries(regions).map(async ([id,rectangles])=>{
      const img=await loader(id);
      for(const [key,rect] of Object.entries(rectangles))assets.set(key,{img,rect});
    }));
  }
  // Cache at two texture pixels per world unit. A narrow dark rim keeps the
  // silhouette readable on cobblestone and on the denser bamboo backgrounds.
  function tile(key,height,width,edge=true){
    const ref=key+'/'+height+'/'+(width||0)+'/'+Number(edge);
    if(cache.has(ref))return cache.get(ref);
    const {img,rect}=assets.get(key);
    const [x,y,x2,y2,anchor=(x+x2)/2]=rect;
    const w=Math.round(2*(width||height*(x2-x)/(y2-y))),h=Math.round(2*height);
    const sprite=surface(w+4,h+4);
    sprite.imageSmoothingEnabled=true;
    sprite.imageSmoothingQuality='high';
    sprite.drawImage(img,x,y,x2-x,y2-y,2,2,w,h);
    const out=surface(w+4,h+4);
    if(edge){
      for(const [i,j] of [[0,1],[1,0],[-1,0],[0,-1]]){
        out.drawImage(sprite.canvas,i,j);
      }
      out.globalCompositeOperation='source-in';
      out.fillStyle='#160f18c7';out.fillRect(0,0,w+4,h+4);
      out.globalCompositeOperation='source-over';
    }
    out.drawImage(sprite.canvas,0,0);
    const t={image:out.canvas,x:Math.round((anchor-x)*w/(x2-x))+2,y:h+2};
    cache.set(ref,t);
    return t;
  }
  function paint(g,id,x,y,h,w,flip=false,edge=true) {
    const t=tile(id,h,w,edge);
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.scale(flip?-.5:.5,.5);
    g.drawImage(t.image,-t.x,-t.y);g.restore();
  }
  const pose={
    hero:[38,36,38,37,33],spear:[40,37,39,38,34],staff:[39,37,39,38,34],
    elder:[36],herbalist:[35],smith:[37],rogue:[31],boss:[56],fox:[22]
  };
  function figure(g,key,u,t,x,y) {
    const frames=pose[key];
    const moving=u.moving;
    let f=0;
    if(frames.length>1){
      if(u.attack>0)f=4;
      else if(moving)f=[1,2,3,2][Math.floor(t*10)%4];
    }
    const bounce=f?0:moving?Math.round(Math.sin(t*19)*1.5):0;
    const lunge=f===4?3:key==='rogue'&&u.charge>0?2:0;
    const sign=u.face||1;
    g.save();
    if(u.hit>.08)g.globalAlpha=.64;
    paint(g,f?key+(f-1):key,x+lunge*sign,y+bounce,frames[f],0,sign===-1);
    if(key==='hero'&&!f) {
      const a=Math.max(0,Math.sin(t*2.2));
      g.globalAlpha=a;
      const px=x+15*sign,py=y-32;
      g.fillStyle='#fff6cf';g.fillRect(px-1,py,3,.5);g.fillRect(px,py-1,.5,3);
    }
    g.restore();
  }
  const sizes={
    gate:[80,98],sign:[23,17],tent:[67,76],
    hall:[91,121],stall:[60,74],forge:[65,79],bloom:[79,89],pine:[67,92],bamboo:[55,45],
    rock:[24,31],light:[33,20],well:[45,46],willow:[86,76],cedar:[61,39],
    lamp:[50,28],tea:[28,40],stele:[37,34],bush:[17,24],lotus:[15,20],cart:[36,50],dummy:[38,30]
  };
  function size(prop) {
    const [height,width]=sizes[prop.type]||[25,28];
    const scale=prop.scale||(['pine','bloom','bush','rock','cedar','bamboo','lotus'].includes(prop.type)?
      .84+.075*(prop.seed%5):1);
    return [Math.round(height*scale),Math.round(width*scale)];
  }
  function object(g,p,t) {
    const [h,w]=size(p);
    const flip=!['hall','stall','forge','well','dummy','light','gate','sign'].includes(p.type)&&!!(p.seed%2);
    let y=p.y;
    if(p.type==='lotus')y+=.5*Math.sin(p.x+t*1.7);
    paint(g,p.type,p.x,y+1,h,w,flip);
  }
  Object.assign(VK,{loadArt,art:{paint,object,figure,size,pose,has:key=>assets.has(key)}});
})();
