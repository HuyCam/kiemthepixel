// The raiders that only a siege has. All numbers are drafts. `raze` is a blow against anything
// built, `atk` one against heroes and soldiers; `silver` is what killing one pays, `exp` what a
// battle hero learns from it.
(() => {
  const {monsters}=VK;
  Object.assign(monsters.bandit,{silver:5,exp:10});
  // Runs for the Hall and minds nobody; only a gate stops it.
  monsters.runner={name:['Phi Tặc','Runner'],hp:60,atk:10,raze:10,speed:150,xp:0,coins:0,level:1,body:0,sight:0,stand:21,blow:32,
    respawn:12,crowd:true,behavior:'march',heedless:true,silver:8,exp:8};
  // Slow and heavy, five times a bandit's blow against anything built. `stubborn`: it turns only on
  // one within its sight, and goes back to its work as soon as he is out of it.
  monsters.breaker={name:['Phá Thành Binh','Gate breaker'],hp:600,atk:24,raze:60,speed:38,xp:0,coins:0,level:1,body:4,sight:40,stand:24,blow:34,
    respawn:12,crowd:true,behavior:'march',stubborn:true,silver:30,exp:60};
  // The first elite. `aura`: how far from him raiders strike harder and take less, see siege.js.
  monsters['war-general']={name:['Phản Tướng','War general'],hp:1500,atk:30,raze:40,speed:60,xp:0,coins:0,level:1,body:6,sight:90,stand:30,blow:44,
    respawn:12,elite:true,aura:150,crowd:false,behavior:'march',silver:100,exp:150};
  // The first boss. `iron` and `stomp` are his special moves, in seconds, played by `Siege.special`.
  // `take`: the share of a wound that gets through his iron body.
  monsters.overlord={name:['Thiết Giáp Bá Vương','Ironclad Overlord'],hp:12000,atk:45,raze:150,speed:34,xp:0,coins:0,level:1,body:14,sight:120,stand:40,blow:56,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    iron:{first:10,every:25,time:7,take:.3},stomp:{every:12,wind:1.1,radius:110,harm:60,stun:2}};
})();
