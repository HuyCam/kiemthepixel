// Dev battlefield only. All transient state belongs to the siege, never the save.
(() => {
  const {dt,dist,monsters,topOf,clamp}=VK;
  const radius=150,active=new WeakMap(),flight=new WeakMap();
  const over=s=>s.phase==='lost'||s.phase==='won';
  const alive=p=>p.school===1&&p.hp>0&&!p.down;
  const locked=p=>active.has(p)&&active.get(p).age<3.3;
  function target({game},p,view) {
    const {camera:{x,y},canvas}=view,b=game.map.bounds;
    const left=Math.max(b.left,x+12),right=Math.min(b.right,x+canvas.width/2-12);
    const top=Math.max(b.top,y+24),bottom=Math.min(b.bottom,y+canvas.height/2-20);
    const visible=game.enemies.filter(m=>m.hp>0&&dist(p,m)<=410&&m.x>=left&&m.x<=right&&m.y>=top&&m.y<=bottom);
    // Score local centroids once, when the seal opens. Prefer the nearest equal group.
    let best,count=0,centered=false;
    for(const m of visible) {
      const group=visible.filter(o=>dist(o,m)<=radius);
      const c={x:0,y:0};
      for(const o of group){c.x+=o.x/group.length;c.y+=o.y/group.length}
      for(const at of [c,m]) {
        let hits=0;
        for(const o of visible)if(dist(o,at)<=radius)hits++;
        const center=at===c;
        if(hits>count||hits===count&&(center!==centered?center:dist(at,p)<dist(best,p))) {
          best={x:at.x,y:at.y};count=hits;centered=center;
        }
      }
    }
    if(best)return best;
    const heading=view.headings?.get(p.id),angle=heading===undefined?(p.face===-1?Math.PI:0):heading*Math.PI/4;
    return {x:clamp(p.x+Math.round(Math.cos(angle)*120),left,right),
      y:clamp(p.y+Math.round(Math.sin(angle)*120),top,bottom)};
  }
  function key(e,game,p,view,blocked) {
    const s=game.siege;
    if(!e.ctrlKey||!e.shiftKey||e.altKey||e.metaKey||e.key?.toLowerCase()!=='r'||e.isComposing||
      e.target?.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)||
      blocked||!game.cheats||!s||!['gates','training'].includes(game.map.id)||!alive(p)||over(s))return false;
    e.preventDefault();
    if(e.repeat||active.has(p))return true;
    const a={p,view,x:p.x,y:p.y,age:0,start:game.tick,side:p.face||1};
    p.moving=false;
    active.set(p,a);(s.summons??=[]).push(a);
    game.event('summonSound',{clip:'w'});
    return true;
  }
  function impact(game,a) {
    const {p,at,view}=a;
    view.quake=a.quake={...at,start:view.now,duration:.22};
    game.event('summonSound',{clip:'r'});
    for(const m of game.enemies) {
      if(!(m.hp>0)||dist(m,at)>radius)continue;
      const def=monsters[m.kind],boss=def.boss||def.large;
      // Fixed fractions must bypass armor, auras and hit procs. Use normal kill accounting.
      const amount=boss?Math.max(0,Math.min(m.hp-1,topOf(m)*.3)):def.elite?topOf(m)/2:m.hp;
      if(!amount)continue;
      m.hp-=amount;m.hit=.17;m.aggro=p.id;
      // No skill id or training meter row. Keep the mass knockout clear of number spam.
      if(boss||def.elite)game.event('damage',{x:m.x,y:m.y,amount,crit:false});
      if(m.endless&&m.hp<=0)m.hp=topOf(m);
      if(m.hp<=0)game.kill(m,p);
      if(!boss)flight.set(m,{game,tick:game.tick,dead:m.hp<=0,angle:Math.atan2(m.y-at.y,m.x-at.x)});
    }
  }
  // Only the picture moves. Survivors land back at their current walking position.
  function offset(m,f=flight.get(m)) {
    if(!f)return;
    if(m&&f.dead&&m.hp>0){flight.delete(m);return}
    const t=Math.min(1,(f.game.tick-f.tick)*dt/.46);
    if(t>=1&&!f.dead){flight.delete(m);return}
    const d=f.dead?36*t:20*Math.sin(t*Math.PI);
    return {x:d*Math.cos(f.angle),y:d*Math.sin(f.angle)*.65-90*t*(1-t)};
  }
  function reset(s) {
    if(s.summons?.length)s.game.event('summonSound',{clip:'storm-stop'});
    for(const a of s.summons||[]){
      if(a.view.quake===a.quake)a.view.quake=null;
      active.delete(a.p);
    }
    s.summons=[];
  }
  function tick(s) {
    if(!s.summons?.length)return;
    const {game}=s;
    s.summons=s.summons.filter(a=>{
      const {p,view}=a;
      if(!a.hit&&(a.cancelled||!alive(p)||over(s))) {
        if(!a.cancelled){active.delete(p);a.cancelled=game.tick;game.event('summonSound',{clip:'storm-stop'})}
        a.opacity=1-(game.tick-a.cancelled+1)/4;
        return a.opacity>0;
      }
      const old=a.age;
      a.age=(game.tick-a.start)*dt;
      if(old<1.6&&a.age>=1.6)a.side=target(s,p,view).x<p.x?-1:1;
      if(!a.at&&a.age>=2.6) {
        a.at=target(s,p,view);a.side=a.at.x<p.x?-1:1;
        game.event('summonSound',{clip:'q'});
      }
      if(!a.hit&&a.age>=3.3){a.hit=true;impact(game,a)}
      if(a.age>=5&&active.get(p)===a)active.delete(p);
      return a.age<6.5;
    });
  }
  (VK.siegeTicks??=[]).push(tick);
  VK.heavenly={key,reset,locked,active,flight,offset};
})();
