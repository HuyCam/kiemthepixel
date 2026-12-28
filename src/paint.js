// Integer-pixel drawing helpers. Each sprite is painted once into a cache.
(() => {
  function surface(w,h) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');
    g.imageSmoothingEnabled=false;
    return g;
  }
  const round=Math.round;
  function pen(g) {
    function box(x,y,w,h,c){
      g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
    }
    function dot(x,y,c){box(x,y,1,1,c)}
    function line(x,y,u,v,c,w=1) {
      const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1;
      for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,c);
    }
    function oval(x,y,w,h,c) {
      h=Math.max(1,round(h));
      for(let j=-h;j<=h;j++) {
        const d=round(w*Math.sqrt(1-(j/(h+.25))**2));
        box(x-d,y+j,2*d+1,1,c);
      }
    }
    function poly(pts,c) {
      const ys=pts.filter((_,i)=>i%2);
      for(let y=Math.ceil(Math.min(...ys));y<Math.max(...ys);y++) {
        const spans=[];
        for(let i=0;i<pts.length;i+=2) {
          const j=(i+2)%pts.length,y0=pts[i+1],y1=pts[j+1];
          if((y0<=y&&y1>y)||(y1<=y&&y0>y))spans.push(round(pts[i]+(y-y0)*(pts[j]-pts[i])/(y1-y0)));
        }
        spans.sort((a,b)=>a-b);
        for(let k=0;k<spans.length;k+=2)box(spans[k],y,spans[k+1]-spans[k],1,c);
      }
    }
    function glow(x,y,r,c) {
      const grad=g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,c);grad.addColorStop(1,c.slice(0,7)+'00');
      box(x-r,y-r,r*2,r*2,grad);
    }
    function trim(x,y,w,h,colors){
      colors.forEach((c,i)=>{
        box(x+i,y+i,w-i*2,1,c);box(x+i,y+h-i-1,w-i*2,1,c);
        box(x+i,y+i,1,h-i*2,c);box(x+w-i-1,y+i,1,h-i*2,c);
      });
    }
    return {g,box,line,dot,oval,poly,glow,trim};
  }
  Object.assign(VK,{surface,pen});
})();
