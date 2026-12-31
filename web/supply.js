// The supplies of a siege, dev only: the row they are bought from, and the aiming that follows.
// It only reads `game.siege.defense` and sends commands; the rules are in offline/src/siege/supplies.js.
// The pure helpers on top need no page, so tests can use them.
(() => {
  'use strict';
  // B is the bag's.
  const KEY='x';
  const ARROWS={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
  // What each card of the row says; `why` is null when the supply can be taken up.
  const cards=(defense,hero)=>Object.entries(VK.supplies).map(([item,s])=>({item,price:s.price,why:defense.supplyWhy(item,undefined,undefined,hero)}));
  VK.supplyTools={KEY,cards};

  VK.supplyScreen=({game,hero,view,screen,send,say,toast,panel,close,cancel,add})=>{
    const t=pair=>say(...pair),defense=()=>game.siege.defense;
    const world=document.querySelector('#world'),frame=document.querySelector('#game');
    // What is being aimed: {item,x,y} on the map, or with `px`,`py` while a pointer leads.
    let aim=null,drawn='';
    const bac=n=>n+say(' Bạc',' silver');

    function content() {
      const card=({item,price,why})=>{
        const s=VK.supplies[item];
        return '<button data-do="siege:sp.'+item+'"'+(why?' disabled':'')+' aria-label="'+t(s.name)+', '+bac(price)+(why?', '+t(why):'')+'">'+
          '<b>'+t(s.name)+'</b><em>'+bac(price)+'</em><small>'+t(why??s.purpose)+'</small></button>';
      };
      return [say('Tiếp Tế','Supplies'),'<div class="sp"><p class="sp-silver"><b>'+bac(Math.floor(defense().silver))+'</b> · '+
        say('X hoặc Esc để đóng','X or Esc closes')+'</p><div class="sp-row">'+cards(defense(),hero).map(card).join('')+'</div></div>',true];
    }
    function open() {
      stop();
      document.querySelector('#body').scrollTop=0;
      panel('supply');
      document.querySelector('#body .sp-row button:not(:disabled)')?.focus({preventScroll:true});
    }

    // The ring that follows the pointer, and the words that say what is under way.
    const ring=add('<div id="aim" hidden></div>');
    const banner=add('<div id="aiming" class="frame" role="status" hidden><span></span><button data-do="siege:sp.cancel"></button></div>');
    const spot=()=>aim.px===undefined?aim:view().world(aim.px,aim.py);
    function draw() {
      const shown=!!aim&&!screen();
      ring.hidden=banner.hidden=!shown;
      if(!shown)return;
      const s=VK.supplies[aim.item],text=say('Đang dùng: ','Using: ')+t(s.name)+' · '+
        say('Chạm đất để dùng (Shift giữ lại)','Tap the ground (Shift keeps it)');
      if(text!==drawn) {
        banner.firstChild.textContent=drawn=text;
        banner.lastChild.textContent=say('Hủy (Esc)','Cancel (Esc)');
      }
      // The map to the page: two points tell the scale and the shift.
      const v=view(),a=v.world(0,0),b=v.world(100,100),sx=100/(b.x-a.x),sy=100/(b.y-a.y),at=spot(),box=frame.getBoundingClientRect();
      const wide=2*s.radius*sx,high=2*s.radius*sy;
      Object.assign(ring.style,{width:wide+'px',height:high+'px',left:(at.x-a.x)*sx-box.left-wide/2+'px',top:(at.y-a.y)*sy-box.top-high/2+'px'});
      ring.classList.toggle('bad',!!defense().supplyWhy(aim.item,at.x,at.y,hero));
    }
    function stop() {
      if(!aim)return false;
      aim=null;draw();
      return true;
    }
    function choose(item) {
      const s=VK.supplies[item];
      if(!s)return;
      close();
      if(s.aim==='hero') {
        send('siege',{what:'supply',item,x:hero.x,y:hero.y});
        return;
      }
      // A spawn chosen in the training panel would be placed by the same tap.
      cancel();
      // The keyboard starts at the hero, or where the camera looks.
      const at=view().free||hero;
      aim={item,x:at.x,y:at.y};
      draw();
    }
    function use(at,shift) {
      const why=defense().supplyWhy(aim.item,at.x,at.y,hero);
      // Refused here, it stays in hand for another try.
      if(why){toast(t(why));return}
      send('siege',{what:'supply',item:aim.item,x:at.x,y:at.y});
      if(!shift)stop();
      else draw();
    }

    world.addEventListener('pointermove',e=>{
      if(!aim||e.pointerType==='touch')return;
      aim.px=e.clientX;aim.py=e.clientY;draw();
    });

    return {
      open,content,
      cancel:stop,
      get aiming(){return !!aim},
      act(what) {
        if(what==='cancel')stop();
        else choose(what);
      },
      // A tap or click on the ground. True when it went to the supply in hand.
      aimed(at,shift=false) {
        if(!aim)return false;
        use(at,shift);
        return true;
      },
      // A key on the field: the arrows move the ring, Enter uses it there.
      key(e,k) {
        if(k===KEY){e.preventDefault();if(!e.repeat)open();return true}
        if(!aim)return false;
        if(ARROWS[k]) {
          e.preventDefault();
          const from=spot(),step=e.shiftKey?80:20;
          aim={item:aim.item,x:from.x+ARROWS[k][0]*step,y:from.y+ARROWS[k][1]*step};
          // The camera goes along when the ring would leave the screen.
          const v=view(),a=v.world(0,0),b=v.world(innerWidth,innerHeight);
          if(aim.x<a.x+60||aim.x>b.x-60||aim.y<a.y+100||aim.y>b.y-100)v.look(aim.x,aim.y);
          draw();
          return true;
        }
        if(k!=='enter'||e.target.closest?.('button,a'))return false;
        e.preventDefault();
        if(!e.repeat)use(spot(),e.shiftKey);
        return true;
      },
      // Once a frame: the camera moves under a still pointer.
      frame() {
        if(!aim)return;
        if(game.siege.defense.over)stop();
        else draw();
      }
    };
  };
})();
