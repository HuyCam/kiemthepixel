// Hold the left mouse button on the ground and the hero keeps walking to the pointer. A hold only
// ever asks him to walk, so a foe under the pointer is never attacked.
(() => {
  'use strict';
  // `at` gives the point of the map under a point of the screen. A press shorter than `wait` ms
  // that stays within `slop` pixels is a plain click and is left alone. After that a new walk is
  // asked at most every `gap` ms, and only for a point `step` of the map from the last one. A hero
  // who stopped short of it is asked again every `retry` ms.
  function walkHold({at,walk,hero,wait=200,slop=6,gap=100,step=8,retry=500}) {
    let held=null;
    const far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function ask(time,to) {
      walk(to);
      held.to=to;held.asked=time;held.sentX=held.x;held.sentY=held.y;
    }
    function move(e) {
      if(held?.id!==e.pointerId)return;
      held.x=e.clientX;held.y=e.clientY;
      if(Math.hypot(held.x-held.sentX,held.y-held.sentY)>=slop)held.dragged=true;
    }
    return {
      get on(){return !!held},
      // The press that has just sent the hero walking.
      start(e,time) {
        const x=e.clientX,y=e.clientY;
        held={id:e.pointerId,x,y,sentX:x,sentY:y,to:at(x,y),since:time,asked:time,dragged:false};
      },
      move(e) {
        // The button was let go where no release was told, or another one is all that is down.
        if(held?.id===e.pointerId&&!(e.buttons&1)){held=null;return}
        move(e);
      },
      // The release. He finishes the walk to the last point the pointer was at.
      release(e) {
        if(held?.id!==e.pointerId)return;
        move(e);
        if(held.dragged&&(held.x!==held.sentX||held.y!==held.sentY))walk(at(held.x,held.y));
        held=null;
      },
      end(){held=null},
      // Once a frame: the camera moves under a still pointer.
      frame(time) {
        if(!held)return;
        if(hero.down>0){held=null;return}
        if(!held.dragged&&time-held.since<wait||time-held.asked<gap)return;
        const to=at(held.x,held.y);
        if(far(to,held.to)>=step||!hero.route.length&&time-held.asked>=retry&&far(hero,to)>=step)ask(time,to);
      }
    };
  }
  globalThis.VK??={};
  VK.walkHold=walkHold;
})();
