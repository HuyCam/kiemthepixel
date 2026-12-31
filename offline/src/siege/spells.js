// What battle skills with a file of their own have in common. Each lives in kits/: its rules add an
// entry to `VK.arcane` and its hero to `VK.battle.kits`, its pictures an entry to `VK.spellArt`.
// `cast(game,p,i,skill,rank)` begins a skill; whatever goes on after that is an act in `p.spells`,
// which `step(game,p,act)` moves on every step until it returns true. Rules only, no DOM.
//
// Ids: Thương Thiên Nhẫn 35-38 and 96, Võ Đang 39, Cái Bang 25-26, Nga Mi 27-28, Đoàn Thị 29-30,
// Ngũ Độc 31-32, Thiếu Lâm 90-92, Thúy Yên 93-95; 33, 34 and 97-101 are free.
(() => {
  const {gap,nearest,skillOf}=VK;
  // The foes a skill can reach, and the one it goes for: the chosen one, else the nearest. Without
  // any it goes straight ahead. The hero turns to it.
  function aim(game,p,i) {
    const {reach}=skillOf(p,i),{map}=game;
    const foes=map.peaceful(p.x,p.y)?[]:game.enemies.filter(m=>m.hp>0&&gap(p,m)<=reach&&map.visible(p,m));
    const target=foes.find(m=>m.id===p.focus)||nearest(p,foes)||null;
    const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.face===1?0:Math.PI;
    if(target)p.face=Math.cos(angle)>=0?1:-1;
    return {foes,target,angle};
  }
  // Takes the price and tells the picture. Every event of such a skill carries its id as `spell`.
  function pay(game,p,i,angle,info) {
    const skill=skillOf(p,i);
    p.cd[i]=skill.cd;p.mp-=skill.mp;p.attack=.32;p.pending=null;
    tell(game,p,'cast',i,{angle,...info});
  }
  function tell(game,p,type,i,info) {
    game.event(type,{id:p.id,x:p.x,y:p.y,i,spell:i,school:p.school,...info});
  }
  function start(p,act) {
    (p.spells??=[]).push({age:0,...act});
  }
  // Power at a rank, as for the other skills of twenty and ten ranks.
  const grown=(power,rank)=>power*(1+(rank-1)*.05);
  VK.spells={aim,pay,tell,start,grown};
})();
