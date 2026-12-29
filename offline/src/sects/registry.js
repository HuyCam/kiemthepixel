// The five later sects. Each file in this folder hands `VK.addSect` everything that belongs to it:
// its sheets, gear, panel text and pictures. No shared file needs a change when one of them does.
(() => {
  const {art,sects,clamp,pen}=VK,tau=2*Math.PI;
  const sectArt={};
  const age=(t,e)=>Math.max(0,t-e.start);
  // Falls from 1 to 0 over the last `out` seconds of an effect.
  const fade=(t,e,out=.2)=>clamp((e.duration-age(t,e))/out,0,1);
  // The hero's strike pose, once for every blow of the latest cast. `f` runs from 0 to 1 through the
  // six strike columns; the third column, where the blow lands, is on screen at the moment of a blow.
  function stance(t,u,effects) {
    const e=effects.findLast(e=>e.type==='cast');
    if(!e)return null;
    const at=t-e.start,skill=e.k<0?null:sects[e.school].skills[e.k];
    // A basic attack, a buff and the effigy take one gesture.
    if(!skill?.power)return at<.32?{angle:e.angle,f:clamp(at/.32,0,.99)}:null;
    // Of blows that come quickly, the nearest one has the pose.
    const n=skill.every?clamp(Math.round((at-(skill.delay||0))/skill.every),0,(skill.hits||1)-1):0;
    const own=at-(skill.delay||0)-n*(skill.every||0)+.12;
    return own>=0&&own<.32?{angle:e.angle,f:own/.32}:null;
  }
  function addSect(key,def) {
    const school=Number(Object.keys(sects).find(s=>sects[s].key===key));
    art.register(key,school,def.hero,def.fx);
    const look={pose:stance,...def,key,school,after:{blow:.35,pull:.4,shatter:.5,effigy:.5,charge:.5,...def.after}};
    // Seconds the effect of one event of this sect stays on screen; 0 is not kept at all.
    look.duration=def.duration||(e=>e.type==='cast'?(e.k<0?look.basic:look.lasts[e.k]||0):look.after[e.type]||0);
    sectArt[key]=look;
  }
  // Small helpers for drawings made in code.
  function ring(g,x,y,rx,ry,c,w=1,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,from,to);g.stroke();
  }
  function stroke(g,x,y,u,v,c,w=1) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  // A missile from the hero's hand to the target of a basic attack; `head(x,y,angle)` paints it.
  function missile(g,t,e,flight,head) {
    const q=age(t,e)/flight;
    if(q>1)return;
    const x0=e.x+Math.cos(e.angle)*14,y0=e.y-18+Math.sin(e.angle)*10;
    head(x0+(e.tx-x0)*q,y0+(e.ty-14-y0)*q,Math.atan2(e.ty-14-y0,e.tx-x0));
  }
  // A number as a percentage, with no more decimals than it needs.
  const part=v=>+(v*100).toFixed(2)+'%';
  Object.assign(VK,{sectArt,addSect,sectKit:{age,fade,ring,stroke,missile,stance,part,glow:(g,x,y,r,c)=>pen(g).glow(x,y,Math.max(1,r),c)}});
})();
