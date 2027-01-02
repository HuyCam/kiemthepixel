// Dev-only wind storm for the hidden Heavenly King skill. Picture only.
(() => {
  const H=VK.heavenly,unit=n=>Math.max(0,Math.min(1,n));
  const bits=[[0,27,24],[29,30,18],[61,26,20],[89,12,17],[103,14,8],[119,13,7],[134,5,2]];
  let sheet,front=null,age=0,live=null;
  H.loadWind=url=>{sheet=new Image();sheet.src=url};
  const newest=view=>{
    let best=null;
    for(const a of view.siege?.summons||[])if(!best||a.age<best.age)best=a;
    return best;
  };
  const screen=view=>({
    cx:view.camera.x,cy:view.camera.y,
    W:view.canvas.width/2,H:view.canvas.height/2
  });
  H.watch=view=>{
    live=newest(view);
    if(!live||live.age>=6.5){front=null;age=0;live=null;return}
    age=live.age;
    const {cx,W}=screen(view);
    const u=age<0.6?1:age<1.6?1-(age-0.6):0;
    front=cx-40+u*(W+80);
  };
  H.bend=x=>front!=null&&age<4.3&&x>=front;
  H.front=()=>front;
  function stamp(g,sx,sy,w,h,x,y,scale,alpha) {
    if(!sheet?.naturalWidth||alpha<=0)return;
    g.save();g.globalAlpha*=unit(alpha);
    g.drawImage(sheet,sx,sy,w,h,Math.round((x-w*scale/2)*2)/2,Math.round((y-h*scale/2)*2)/2,w*scale,h*scale);
    g.restore();
  }
  H.gusts=(view,a=newest(view))=>{
    if(!a||a.age>=6)return [];
    const {cx,cy,W,H:Hh}=screen(view),out=[],t=a.age;
    for(let wave=0;wave<5;wave++)for(let i=0;i<6;i++) {
      const start=wave*1.05+i*.11+(wave?0:0);
      const life=1.35+i*.04;
      const u=(t-start)/life;
      if(u<0||u>1)continue;
      const x=cx+W+70-u*(W+200);
      const y=cy+Hh*(.12+(i%3)*.34)+Math.sin(t*2.2+i+wave)*7;
      out.push({x,y,i,wave,kind:i%3});
    }
    return out;
  };
  H.wind=(view,g)=>{
    const a=newest(view);
    if(!a||a.age>=6.5)return;
    const t=a.age,fade=unit(t/.2)*unit((6.1-t)/1.6)*(a.opacity??1);
    if(fade<=0)return;
    const {cx,cy,W,H:Hh}=screen(view);
    const road=view.place?.siege?.roads?.[0]?.y??(cy+Hh*.53);
    const thin=y=>Math.abs(y-road)<40?.4:1;
    const kingOn=t>=1.6&&t<5;
    const fx=cx+W+80-(t<0.6?0:t<1.6?(t-.6)*(W+180):W+180)-Math.max(0,t-1.6)*28;
    const bank=[cy+Hh*.2,cy+Hh*.8];
    const cloudA=fade*(t<0.6?.35:t<4.3?1:unit((6-t)/1.7));
    for(const y of bank) {
      const frame=Math.floor(t*8)%8, puff=Math.floor(t*7)%4, storm=Math.floor(t*6)%6;
      stamp(g,frame*192,216,192,64,fx,y,1.15,cloudA*thin(y));
      stamp(g,storm*160,280,160,80,fx+70,y+8,.95,cloudA*.9*thin(y));
      stamp(g,puff*96,360,96,64,fx+130,y-6,.9,cloudA*.75*thin(y));
      stamp(g,((frame+3)%8)*192,216,192,64,fx+210,y+4,1,cloudA*.7*thin(y));
    }
    stamp(g,(Math.floor(t*6)%6)*160,280,160,80,fx+40,road,.7,cloudA*.28);
    for(const gust of H.gusts(view,a)) {
      const row=gust.kind===0?[0,256,64,4]:gust.kind===1?[64,256,80,4]:[144,240,72,4];
      const frame=Math.floor(t*10+gust.i)%row[3];
      const scale=gust.kind===1?.95:.85+gust.i*.04;
      stamp(g,frame*row[1],row[0],row[1],row[2],gust.x,gust.y,scale,fade*thin(gust.y)*(t<0.6?.45:1));
      if(kingOn&&gust.kind===1)stamp(g,frame*256,64,256,80,gust.x,gust.y,scale,fade*.18);
    }
    if(t>=1.6&&t<2.4) {
      const place=H.stand?.(a,view);
      if(place) {
        const u=unit((t-1.6)/.5),frame=Math.floor(t*10)%4;
        stamp(g,frame*256,64,256,80,place.king,a.y-28,1.05,fade*u);
      }
    }
    const blow=t>=3.3&&t<3.6&&a.at? (t-3.3)/.3:0;
    for(let i=0;i<20;i++) {
      const born=i*.16,u=t-born;
      if(u<0)continue;
      const [sx,w,h]=bits[i%bits.length];
      let x=cx+W+16-u*(150+i*9);
      let y=cy+18+(i*53)%(Hh-36)+Math.sin(u*6+i)*5;
      if(blow&&a.at) {
        x+=(x-a.at.x)*blow*.55;
        y+=(y-a.at.y)*blow*.35;
      }
      if(x<cx-30)y+=Math.min(36,(cx-30-x)*.25);
      if(x<cx-50||x>cx+W+40)continue;
      const scale=(i%5===0?1.15:.7+i%3*.12)*(1+blow*.15);
      g.save();g.globalAlpha=fade*(t>5.2?unit((6.1-t)/.9):1);
      g.translate(Math.round(x*2)/2,Math.round(y*2)/2);
      g.rotate(u*(1.6+i%4*.3));
      if(sheet?.naturalWidth)g.drawImage(sheet,sx,424,w,h,-w*scale/2,-h*scale/2,w*scale,h*scale);
      g.restore();
    }
  };
})();
