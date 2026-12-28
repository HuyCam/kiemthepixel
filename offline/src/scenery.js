// Art shared by the wall segments and the animated campfires.
(() => {
  function propSprite(g,p,t) {
    const {box,oval,line,glow}=VK.pen(g);
    const rnd=VK.rng(p.seed);
    g.save();g.translate(p.x,p.y);
    if(p.type==='wall'){
      box(-9,-13,17,14,'#271d1a');
      for(let j=-3;j<=0;j++)
        for(let i=0;i<3;i++){
          const x=-9+i*6;
          box(x,j*3-2,5,2,rnd()>.5?'#756a58':'#5a5147');box(x,j*3-2,4,1,'#978772');
        }
      box(-9,-14,17,4,'#1e1a19');
      for(let i=-9;i<8;i+=3){
        box(i,-14,2,3,'#60564f');box(i,-14,2,1,'#918981');box(i,-12,1,1,'#38302d');
      }
      for(let j=0;j<13;j++)box(rnd()*16-9,-rnd()*7,2,1,rnd()>.4?'#555d34':'#3e4825');
    }else if(p.type==='fire'){
      oval(0,-1,10,4,'#2b1d1c');line(-8,-3,6,0,'#8d5940',2);
      line(7,-3,-6,0,'#72513a',2);
      for(let k=-6;k<=6;k++){
        const h=(8-Math.abs(k))*(1.2+Math.sin(t*12+k)*.45);
        box(k,-2,1,-h,'#f15715');box(k,-2,1,-h/2,'#ffbb37');
      }
      oval(0,-4,3,2,'#ffed91');glow(0,-8,20,'#ff81277e');
      for(let k=0;k<4;k++)box(k*3-6,-8-(k*7+t*18)%22,1,1,'#ffdf64');
    }
    g.restore();
  }
  VK.propSprite=propSprite;
})();
