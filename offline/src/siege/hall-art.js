// Pictures for Ba Cửa. The map's collision props and unit lists are separate.
(() => {
  const {art,pen}=VK, pixel=.75;
  const rects={
    'hall-fallen':[0,0,324,227],
    'hall-intact':[325,0,324,227],
    'red-maple':[0,228,120,120],
    'emblem':[121,228,116,116],
    'twisted-pine':[238,228,117,116],
    'banner':[356,228,40,92],
    'drum':[397,228,46,60],
    'weapon-rack':[444,228,60,59],
    'caped-guard':[505,228,37,58],
    'guard':[543,228,31,58],
    'lantern':[575,228,31,42],
    'crates':[607,228,44,38],
  };
  const idleClips={
    'guard':{row:0,size:64,anchor:[31.5,62],scale:pixel,seconds:3.6},
    'caped-guard':{row:64,size:64,anchor:[31.5,62],scale:pixel,seconds:3.85},
    'banner':{row:128,size:96,anchor:[48,94],scale:pixel,seconds:2.7},
    'roof-flag':{row:224,size:48,anchor:[34,41],scale:1,seconds:2.4}
  };
  const treeClips={
    'red-maple':{row:0,anchorX:64},
    'twisted-pine':{row:128,anchorX:63.5}
  };
  const WIND_PERIOD=8.8,GUST=2.2,TREE_SIZE=128,TREE_FRAMES=20,TREE_FOOT=124;
  let image,idleAtlas,windAtlas;
  function load(url,idleUrl,windUrl) {
    image=new Image();
    image.src=url;
    if(idleUrl) {
      idleAtlas=new Image();
      idleAtlas.src=idleUrl;
    }
    if(windUrl) {
      windAtlas=new Image();
      windAtlas.src=windUrl;
    }
  }
  function idle(g,id,x,y,t) {
    if(!idleAtlas?.complete||!idleAtlas.naturalWidth)return false;
    const {row,size,anchor,scale,seconds}=idleClips[id];
    const phase=(t/seconds+x*.013+y*.009)%1;
    const frame=Math.floor(phase*16);
    g.drawImage(idleAtlas,frame*size,row,size,size,x-anchor[0]*scale,y-anchor[1]*scale,size*scale,size*scale);
    return true;
  }
  function sway(g,type,x,y,t) {
    if(!windAtlas?.complete||!windAtlas.naturalWidth)return false;
    // Greater x and y are farther southeast, so those trees feel the gust first.
    const phase=(t+(x+y)*.007)%WIND_PERIOD;
    const bent=VK.heavenly?.bend?.(x);
    if(!bent&&phase>=GUST)return false;
    const {row,anchorX}=treeClips[type];
    const frame=bent?TREE_FRAMES-1:Math.floor(phase*TREE_FRAMES/GUST);
    g.drawImage(windAtlas,frame*TREE_SIZE,row,TREE_SIZE,TREE_SIZE,
      x-anchorX*pixel,y-TREE_FOOT*pixel,TREE_SIZE*pixel,TREE_SIZE*pixel);
    return true;
  }
  const on=place=>place.id==='gates'&&image?.complete&&image.naturalWidth>0;
  function part(g,id,x,y,u,v,w,h,dx=0,dy=0) {
    const [left,top]=rects[id];
    if(w>0&&h>0)g.drawImage(image,left+u,top+v,w,h,x+(u+dx)*pixel,y+(v+dy)*pixel,w*pixel,h*pixel);
  }
  function whole(g,id,x,y) {
    const [,,w,h]=rects[id];
    part(g,id,x-w*pixel/2,y-h*pixel,0,0,w,h);
  }
  const height=id=>rects[id][3]*pixel;
  const width=id=>rects[id][2]*pixel;

  function hall(view,g,t,p,flag) {
    const {hall}=view.siege,{x,y}=p;
    const left=hall.hp/hall.max;
    const intact=hall.hp>0;
    whole(g,intact?'hall-intact':'hall-fallen',x,y);
    if(intact&&hall.hit>0&&t*5%1<.6) {
      const alpha=g.globalAlpha;
      g.globalAlpha*=.37;
      g.filter='brightness(1.55) sepia(.35)';
      whole(g,'hall-intact',x,y);
      g.filter='none';
      g.globalAlpha=alpha;
    }
    if(intact&&!idle(g,'roof-flag',x-53,y-159,t))flag?.(g,t,x-53,y-159,13,'#237e76','#15584f');
    if(intact)for(const dx of [-38,39]) {
      pen(g).glow(x+dx,y-57,9,'#f6a44939');
    }
    if(left<=.5) {
      const spots=[[-37,-87],[47,-64],[23,-126],[2,-62],[-63,-64]];
      const flames=left>.25?2:5;
      for(let i=0;i<flames;i++) {
        const [dx,dy]=spots[i],phase=(t*.65+i*.31)%1;
        art.fire(g,x+dx,y+dy,phase,i%2>0,left>.25);
        const {box}=pen(g);
        for(let j=0;j<3;j++) {
          const q=(t*.34+j/3+i*.19)%1,k=2+Math.floor(q*4);
          box(x+dx+Math.floor(q*11),y+dy-12-Math.floor(q*30),k,k,q<.45?'#49405270':'#50465040');
        }
      }
    }
  }

  function scenery(g,t,p) {
    const {type,x,y}=p;
    const animated=treeClips[type]?sway(g,type,x,y,t):idleClips[type]&&idle(g,type,x,y,t);
    if(!animated)whole(g,type,x,y);
    if(type==='lantern') {
      const alpha=g.globalAlpha;
      g.globalAlpha*=.8+Math.sin(t*3+x)*.16;
      pen(g).glow(x,y-16,9,'#ffb7614b');
      g.globalAlpha=alpha;
    }
  }

  VK.hallArt={load,on,hall,scenery,height,width,whole};
})();
