// Effects of Thương Thiên Nhẫn that belong to one skill: the thrust, the exploding
// lotus and the fire on a burning foe. All are PixelLab art in assets/flamefx.png.
(() => {
  const {pen,art}=VK;
  // Spear thrust: a ball of fire, a dragon streaking out, a starburst at its jaws, embers.
  // Drawn along +x from the chest, so the caller rotates it to the target. Each frame
  // stays until its end, a fraction of the cast.
  const thrustEnds=[.11,.22,.27,.32,.5,.58,.67,.76,.84,.92];
  function thrust(g,f,t,e) {
    const beat=thrustEnds.findIndex(end=>f<end),frame=beat<0?10:beat;
    g.save();
    // Aimed to the left, the dragon would lie on its back.
    if(Math.cos(e.angle)<0)g.scale(1,-1);
    g.globalAlpha*=Math.min(1,(1-f)*5);
    // The ball gathers in front of the hands, the dragon trails back past them.
    art.stamp(g,'flamefx',frame*120,64,120,72,frame?30:14,37,0,0);
    g.restore();
  }
  // The lotus bursts at the end of its life: petals tear loose and burn out along the
  // rim. Drawn under the characters, centred on (0, 0); `f` runs from 0 to 1.
  const burstEnds=[.08,.18,.32,.47,.62,.76,.88];
  function explode(g,t,e,f) {
    pen(g).glow(0,0,e.radius,'#ff7a2ab0');
    const beat=burstEnds.findIndex(end=>f<end);
    art.stamp(g,'flamefx',(beat<0?7:beat)*220,136,220,160,110,80,0,0);
  }
  // Fire on a foe that burns; (x, y) is under its feet. Flames stand at both flanks, so
  // the foe stays visible: [across, up, tall flame, point of the loop].
  const small=[[-15,1,0,0],[14,2,0,3]],large=[[-19,-2,1,0],[18,-1,1,4],[-7,3,0,2],[8,4,0,6]];
  function burning(g,t,x,y,h,boss) {
    g.save();g.globalAlpha*=.9;
    for(const [dx,dy,tall,shift] of boss?large:small)
      art.stamp(g,'flamefx',260+(Math.floor(t*12)+shift)%8*48+(tall?0:26),296,tall?24:22,32,11,30,x+dx,y+dy,shift%4>1);
    g.restore();
  }
  VK.flame={thrust,explode,burning};
})();
