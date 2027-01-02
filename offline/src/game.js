// Deterministic 20 Hz simulation. There are no DOM or transport dependencies here.
(() => {
  const {clamp,dist,rng}=VK;
  const skills=[
    {name:['Thanh Phong','Wind slash'],cd:.55,mp:0,level:1,reach:39,power:1},
    {name:['Lưu Tinh','Star pierce'],cd:3,mp:12,level:1,reach:122,power:1.85},
    {name:['Liên Hoa','Lotus wheel'],cd:5,mp:20,level:2,reach:78,power:2.4},
    {name:['Long Ngâm','Dragon call'],cd:10,mp:36,level:4,reach:146,power:4}
  ];
  // The flame spear has techniques of its own. Its fourth slot holds one of two
  // forms, and two more skills work by themselves once the level is reached.
  const embers=[
    {name:['Vân Long Kích','Cloud dragon strike'],cd:.55,mp:0,level:1,reach:58,power:.9},
    {name:['Thôi Sơn Điền Hải','Mountain breaker'],cd:3.5,mp:14,level:1,reach:118,power:1.9},
    {name:['Hỏa Liên Phần Hoa','Burning lotus'],cd:6,mp:22,level:2,reach:80,power:2.2}
  ];
  const forms=[
    {name:['Ma Diễm Phá Không','Skybreak inferno'],cd:15,mp:100,level:15,reach:150,power:4.4,area:74,sear:.18},
    {name:['Liệt Hỏa Phần Tâm','Heart-searing spear'],cd:14,mp:90,level:15,reach:150,power:7,sear:.2}
  ];
  const reaver={name:['Lệ Ma Đoạt Hồn','Soul reaver'],level:3,drain:.04};
  const bloom={name:['Hỏa Liên Phần Thiên','Heaven-burning lotus'],level:12,time:4,share:.35,cap:2.2,stun:1.2,rest:18};
  // Thương Thiên Vương, after the spear path of Kiếm Thế. Each skill opens at its level
  // and is learned with a skill point; `max` is its top rank. Ids follow the four
  // shared skills, so heaven[0] is skill 4. Of those four it keeps only the basic attack. A strike hurts, a buff helps, and a
  // skill with neither `power` nor `time` works by itself.
  const heaven=[
    {name:['Thiên Vương Chiến Ý','Heavenly king war spirit'],level:70,max:20,cd:25,mp:45,reach:160,time:30,state:'zeal'},
    {name:['Thiên Canh Chiến Khí','Heavenly battle aura'],level:80,max:20},
    {name:['Truy Tinh Trục Nguyệt','Chasing stars and moon'],level:90,max:20,cd:5,mp:30,reach:76,power:.9,hits:5,every:.15},
    {name:['Huyết Chiến Bát Phương','Blood war on all sides'],level:100,max:10},
    {name:['Bôn Lôi Toàn Long Thương','Thunder dragon spear'],level:110,max:10,cd:18,mp:70,reach:100,power:.75,hits:10,every:.1,around:true},
    {name:['Hoành Hành Vô Kỵ','Unbridled march'],level:120,max:10,cd:40,mp:60,reach:160,time:8,state:'march'},
    {name:['Thiên Binh Vạn Mã','Ten thousand heavenly troops'],level:120,max:10,cd:30,mp:80,reach:230,lane:84,power:1.2,hits:8}
  ];
  // The golden army: two ranks of two horsemen on each flank and two foot soldiers a side,
  // leaving a gap for the hero. Each starts `from` behind and runs down its own `lane`. Each
  // of the front rank strikes every foe it passes once; the `escort` behind it adds no blow.
  // The rules and the picture share these numbers.
  const rank=[
    {horse:true,lane:-72,from:-60,late:0},{horse:true,lane:-48,from:-105,late:.05},
    {lane:-27,from:-30,late:0},{lane:-11,from:-75,late:.06},{lane:34,from:-45,late:.03},{lane:50,from:-85,late:.08},
    {horse:true,lane:66,from:-100,late:.04},{horse:true,lane:86,from:-55,late:0}
  ];
  const army=[...rank,...rank.map(o=>({...o,from:o.from-85,escort:true}))];
  const ranAt=(s,age)=>s.from+280*Math.max(0,age-s.late);
  // Cái Bang Chưởng Pháp, after the palm path of Kiếm Thế. Ids follow the heavenly skills:
  // palms[0] is skill 11. `delay` and `every` time the blows of a dragon that hits later.
  // One that coils around the hero for `wind` seconds then starts `lead` ahead of them.
  const palms=[
    {name:['Cái Bang Chưởng Pháp','Beggars\' Sect palms'],level:20,max:10},
    {name:['Kháng Long Hữu Hối','Proud dragon repents'],level:50,max:20,cd:4,mp:30,reach:150,power:3.4,lane:30,pace:600,wind:.4,lead:45},
    {name:['Thời Thừa Lục Long','Six dragons ascend'],level:60,max:10,cd:20,mp:50,reach:110,power:.8,stun:1.2},
    {name:['Tiềm Long Tại Uyên','Hidden dragon in the deep'],level:80,max:20},
    {name:['Phi Long Tại Thiên','Flying dragon in the sky'],level:90,max:20,cd:8,mp:45,reach:160,power:1.5,area:62,hits:4,delay:.35,every:.2},
    {name:['Giáng Long Chưởng','Dragon-subduing palm'],level:100,max:10},
    {name:['Trảo Long Công','Dragon claw art'],level:110,max:10},
    {name:['Triệt Y Thập Bát Điệp','Eighteen robe tumbles'],level:120,max:10}
  ];
  // Võ Đang, after the sword path of Kiếm Thế. Ids follow the palms: swords[0] is skill 19.
  // Blows fall on the spot that was aimed at: the first after `delay`, the rest `every` so often.
  // A buff keeps its seconds left in the hero field named by `state`.
  const swords=[
    {name:['Vô Ngã Vô Kiếm','No self, no sword'],level:50,max:20,cd:4,mp:30,reach:150,power:1.7,area:45,hits:2,delay:.2,every:.25},
    {name:['Thuần Dương Vô Cực','Pure yang without limit'],level:60,max:10,cd:30,mp:40,reach:160,time:15,state:'ward'},
    {name:['Thiên Địa Vô Cực','Heaven and earth without limit'],level:90,max:20,cd:8,mp:45,reach:160,power:2.6,area:85,hits:2,delay:.45,every:.4},
    {name:['Võ Đang Cửu Dương','Wudang nine suns'],level:110,max:10,stun:1,rest:8},
    {name:['Vạn Kiếm Quy Tông','Ten thousand swords return'],level:120,max:10,cd:25,mp:80,reach:170,power:.9,area:100,hits:10,delay:.5,every:.15},
    // Added later, so it comes last: saved ranks and keys are stored by position. A `sweep`
    // goes out from the hero, wherever he stands by then, and strikes everyone in reach whose direction
    // has at least that cosine to the aim: all but those behind him.
    {name:['Nhân Kiếm Hợp Nhất','Man and sword as one'],level:90,max:20,cd:6,mp:35,reach:120,power:2,hits:3,delay:.7,every:.55,sweep:-.2}
  ];
  // Skills that only a battle hero can have, in ids that no list of a save holds. Kiếm Khí Tung
  // Hoành strikes one foe: `strikes` blows of `power` from `delay` on, `every` so often, then one of
  // `last` at `finish`. Should the foe fall, the rest go to another within `hop` of it, else are lost.
  // A battle hero of the flame spear has both forms of the ultimate: the second is cast `as` skill 3
  // in its `form`, with a cooldown and rank of its own. His coat of fire lasts `time` seconds and
  // once a second burns all within `reach` for `burn` of attack. 35 and 36 name his inner art.
  const {level:_,...heart}=forms[1];
  const arcane={
    35:{name:reaver.name,school:3,max:5},
    36:{name:bloom.name,school:3,max:5},
    37:{...heart,school:3,max:5,as:3,form:1},
    38:{name:['Xích Diễm Hộ Thể','Scarlet flame coat'],school:3,max:10,cd:30,mp:45,reach:60,time:8,state:'coat',coat:true,burn:.3},
    39:{name:['Kiếm Khí Tung Hoành','Sword energy unbound'],school:5,max:10,cd:14,mp:50,reach:150,
      power:.7,strikes:8,delay:.3,every:.13,last:3.4,finish:1.7,hop:60}
  };
  const cap=120;
  const first=4,den=first+heaven.length,sworn=den+palms.length;
  // What each rank gives. The skills panel shows the same numbers.
  const gift={
    zeal:r=>.05+.01*r,zealCrit:r=>.5*r,
    keen:r=>.5*r,mend:r=>r?.1+.01*r:0,
    war:r=>.03*r,warCrit:r=>r,warVigor:r=>.01*r,
    march:r=>.2+.02*r,
    // Flame spear, in a battle: the inner art's drain by its rank, and the coat of fire's share.
    drain:r=>r?.015+.005*r:0,
    coat:r=>.18+.12*(r-1)/9,
    // Cái Bang palms.
    fist:r=>.02*r,fistCrit:r=>.5*r,
    dodge:r=>.01*r,kindle:r=>.02*r,haste:r=>.015*r,
    force:r=>.03*r,calm:r=>.05*r,
    claw:r=>.01*r,clawDef:r=>r,grip:r=>.1*r,
    repel:r=>r?.2+.04*r:0,daze:r=>1.2+.05*(r-1),
    // Võ Đang swords.
    ward:r=>.3+.03*r,jolt:r=>.02*r,inner:r=>.01*r,
    // The five later sects. A passive returns what its ranks add to the hero's own numbers.
    formless:r=>({atk:.03*r,hp:.02*r,def:r}),
    madDemon:r=>({cdr:.02*r,crit:.5*r}),
    duanSword:r=>({atk:.03*r,crit:r}),
    allBuddhas:r=>({atk:.03*r,crit:r}),
    underLeaves:r=>({span:.02*r}),
    sinews:r=>({atk:.03*r,venom:.05*r}),
    clouds:r=>({atk:.03*r,crit:r}),
    halo:r=>.05+.01*r,haloMend:r=>.005+.0005*r,
    veil:r=>.1+.02*r,
    shatter:r=>.2+.04*r,
    echo:r=>.3+.03*r
  };
  // Five Poisons: one tick a second of a share of attack. It refreshes and never stacks.
  const poison={time:4,share:.25};
  // The five later sects, after their paths in Kiếm Thế, in one table keyed by school. Each owns
  // a block of ten ids from `first`, so a list can grow without moving another, and its ranks are
  // saved in `arts[key]`. `keys` are the skills that start on Q, W, E and R; `arc` makes the basic
  // attack sweep ahead and `def` adds defense.
  // A skill with `power` or `effigy` is used, one with `time` is a buff, the rest work by themselves.
  // Blows come `delay` seconds after the cast and then `every` so often, `hits` in all:
  // `area` on the spot aimed at, `beam` along a line, `cone` ahead, `pace` as a flying wave,
  // and otherwise all round the hero.
  const sects={
    6:{key:'monk',first:40,keys:[0,40,42,null],arc:true,def:6,skills:[
      {name:['Thất Tinh La Sát Côn','Seven-star Raksha staff'],level:90,max:20,cd:6,mp:40,reach:95,power:1.05,hits:5,every:.15,around:true},
      {name:['Vô Tướng Thần Công','Formless divine art'],level:100,max:10,gives:gift.formless},
      {name:['Túy Bát Tiên Côn','Drunken eight immortals staff'],level:110,max:10,cd:14,mp:60,reach:150,power:3.2,delay:.4,around:true,pull:24,stun:.8},
      {name:['Phong Ma Côn Pháp','Mad demon staff'],level:120,max:10,gives:gift.madDemon}
    ]},
    7:{key:'duke',first:50,keys:[0,50,52,54],skills:[
      {name:['Lục Mạch Thần Kiếm','Six meridian divine sword'],level:90,max:20,cd:5,mp:35,reach:160,lane:15,power:.72,hits:6,every:.1,delay:.1,beam:true,spread:.12,stores:true},
      {name:['Đoàn Gia Khí Kiếm','Duan family energy sword'],level:100,max:10,gives:gift.duanSword},
      {name:['Kinh Thiên Nhất Kiếm','Heaven-shaking sword'],level:110,max:10,cd:12,mp:60,reach:160,lane:34,power:4.8,delay:.35,beam:true,push:45,stores:true},
      {name:['Ám Hương','Hidden fragrance'],level:120,max:1,chance:.25},
      {name:['Sơ Ảnh','Sparse shadows'],level:120,max:9,cd:1.5,mp:15,reach:150,area:45,power:2.4,delay:.25,charged:true,store:3}
    ]},
    8:{key:'lotus',first:60,keys:[0,60,62,64],skills:[
      {name:['Phong Sương Toái Ảnh','Wind and frost shatter shadows'],level:90,max:20,cd:5,mp:35,reach:155,area:58,power:1.35,hits:3,delay:.3,every:.2},
      {name:['Vạn Phật Quy Tông','Ten thousand Buddhas return'],level:100,max:10,gives:gift.allBuddhas},
      {name:['Phật Quang Chiến Khí','Buddha light battle spirit'],level:110,max:10,cd:28,mp:45,reach:160,time:20,state:'halo'},
      {name:['Diệp Để Tàng Hoa','Flower hidden under leaves'],level:120,max:10,gives:gift.underLeaves},
      {name:['Kiếm Ảnh Phật Quang','Sword shadow, Buddha light'],level:110,max:10,cd:12,mp:60,reach:105,power:1.2,hits:4,delay:.35,every:.2,around:true,heal:.015}
    ]},
    9:{key:'venom',first:70,keys:[0,70,72,73],skills:[
      {name:['Âm Phong Thực Cốt','Yin wind erodes bones'],level:90,max:20,cd:5,mp:35,reach:110,power:1.6,hits:2,delay:.25,every:.35,cone:.3,poison:true},
      {name:['Đoạn Cân Hủ Cốt','Severed sinews, rotten bones'],level:100,max:10,gives:gift.sinews},
      {name:['Hóa Cốt Miên Chưởng','Bone-melting cotton palm'],level:110,max:10,cd:12,mp:55,reach:150,area:55,power:2.8,delay:.35,poison:true,mark:6,markShare:.35,markStep:20,markWait:.5},
      {name:['Lý Đại Đào Cương','Plum tree dies for the peach'],level:120,max:10,cd:20,mp:60,reach:160,effigy:6,hold:2,radius:120}
    ]},
    10:{key:'frost',first:80,keys:[0,80,82,null],skills:[
      {name:['Băng Tâm Tiên Tử','Ice-hearted fairy'],level:90,max:20,cd:5,mp:35,reach:165,lane:28,pace:480,power:3.3,delay:.15,slow:.35,slowFor:3},
      {name:['Phù Vân Tán Tuyết','Floating clouds, scattered snow'],level:100,max:10,gives:gift.clouds},
      {name:['Thập Diện Mai Phục','Ambush from ten sides'],level:110,max:10,cd:25,mp:45,reach:160,time:6,state:'veil',extend:1,most:10},
      {name:['Băng Tâm Ngọc Lăng','Ice heart, jade water chestnut'],level:120,max:10,shatter:.9,radius:62,freeze:1,rest:1}
    ]}
  };
  // Every id has a cooldown, up to the end of the last block.
  const ids=Math.max(...Object.values(sects).map(s=>s.first+10));
  // The sect that the skill with id `i` belongs to, whatever the hero's discipline.
  const sectOf=i=>Object.values(sects).find(s=>i>=s.first&&i<s.first+10);
  const artsOf=(p,s)=>s.skills.map((_,k)=>p.arts?.[s.key]?.[k]||0);
  // What all the passives of the hero's sect, or of a battle hero's own inner art, add to one number.
  const gives=(p,what)=>{
    const s=sects[p.school];
    return (s?s.skills.reduce((n,skill,k)=>n+(skill.gives?.(p.arts?.[s.key]?.[k]||0)[what]||0),0):0)+(p.kit&&VK.battle?.given?.(p,what)||0);
  };
  // The learned skill of the hero's sect that has `field`, with its place and rank.
  const knows=(p,field)=>{
    const s=sects[p.school],k=s?s.skills.findIndex(skill=>skill[field]!==undefined):-1,rank=k<0?0:p.arts?.[s.key]?.[k]||0;
    return rank?{skill:s.skills[k],k,rank}:null;
  };
  // Lists of sect ranks saved before a skill was added are filled up with zeros.
  const filled=(list,n)=>Array.isArray(list)&&list.length<n?[...list,...Array(n-list.length).fill(0)]:list;
  // Rank of a heavenly skill. They only work for the spear they belong to.
  const learned=(p,k)=>p.school===1?p.heaven?.[k]||0:0;
  const trained=(p,k)=>p.school===4?p.palms?.[k]||0:0;
  const honed=(p,k)=>p.school===5?p.swords?.[k]||0:0;
  // Whether `i` is a battle skill of this hero's.
  const hidden=(p,i)=>!!p.kit&&arcane[i]?.school===p.school;
  const skillOf=(p,i)=>hidden(p,i)?arcane[i]:sects[p.school]&&i!==0?sects[p.school].skills[i-sects[p.school].first]:p.school===5&&i!==0?swords[i-sworn]:p.school===4&&i!==0?palms[i-den]:p.school===1&&i!==0?heaven[i-first]:p.school!==3?skills[i]:i===3?forms[p.form===1?1:0]:embers[i];
  const rankOf=(p,i)=>arcane[i]?hidden(p,i)?VK.battle.rankOf(p,i):0:sectOf(i)?sects[p.school]===sectOf(i)&&p.arts?.[sects[p.school].key]?.[i-sects[p.school].first]||0:i<first?p.kit&&VK.battle?.placeOf?.(p,i)?VK.battle.rankOf(p,i):p.ranks[i]:i<den?learned(p,i-first):i<sworn?trained(p,i-den):honed(p,i-sworn);
  const topRank=i=>arcane[i]?arcane[i].max:sectOf(i)?sectOf(i).skills[i-sectOf(i).first]?.max||0:i<first?5:i<den?heaven[i-first].max:i<sworn?palms[i-den].max:swords[i-sworn].max;
  // Skills that can sit on a key, and the four chosen for Q, W, E and R. A key may be
  // empty (null): the heavenly spear starts with nothing but its basic attack.
  const castable=(school,i)=>Number.isInteger(i)&&i>=0&&
    (sects[school]?i===0||(skill=>!!(skill?.power||skill?.time||skill?.effigy))(sects[school].skills[i-sects[school].first]):school===5?i===0||!!(swords[i-sworn]?.power||swords[i-sworn]?.time):school===4?i===0||!!palms[i-den]?.power:school===1?i===0||!!(heaven[i-first]?.power||heaven[i-first]?.time):i<first);
  const layout=school=>sects[school]?[...sects[school].keys]:school===5?[0,sworn,sworn+1,sworn+2]:school===4?[0,den+1,den+2,den+4]:school===1?[0,null,null,null]:[0,1,2,3];
  // A battle hero has five keys, and each of his skills opens at a level of its own, see heroes.js.
  const bindsOf=p=>p.kit&&VK.battle?.binds?.(p)||p.binds?.[p.school]||layout(p.school);
  const openLevel=(p,i)=>p.kit&&VK.battle?.openLevel?.(p,i)||skillOf(p,i)?.level;
  // Switching discipline at the village retains equipment, skill ranks and cooldowns.
  const schools=[
    {name:['Kiếm','Sword'],attack:['Thanh Phong','Wind slash'],range:39,damage:1,
      description:['Đơn mục tiêu, thêm 10% chí mạng.','Single target. Adds 10% critical chance.']},
    {name:['Thương Thiên Vương','Heavenly King Spear'],attack:['Liệt Hỏa Thương','Blazing Spear'],range:55,damage:.84,
      description:['Ngoại công cận chiến, ra đòn nhanh, sinh lực dồi dào. Đòn thường quét nhiều mục tiêu trước mặt, thêm 4 thủ.','Fast, sturdy melee. The basic attack sweeps a frontal arc and adds 4 defense.']},
    {name:['Trượng','Staff'],attack:['Linh Quang','Spirit bolt'],range:96,damage:.74,
      description:['Đánh tầm xa. Liên Hoa hồi 15% máu cho bản thân.','Ranged bolts. Lotus heals you for 15% of max health.']},
    {name:['Thương Thiên Nhẫn','Flame Spear'],attack:embers[0].name,range:58,damage:.9,
      description:['Thương lửa cận chiến. Đốt cháy, tích lửa trong vòng sen rồi cho nổ.','A burning polearm. Sets foes alight and stores fire in a lotus that explodes.']},
    {name:['Cái Bang Chưởng Pháp','Beggars\' Sect Palms'],attack:['Khai Sơn Chưởng','Mountain-opening palm'],range:50,damage:.9,
      description:['Chưởng pháp cận chiến. Đánh mạnh theo đường thẳng, gọi rồng làm tê liệt kẻ địch và né đòn.','Bare-handed melee. Dragons strike in a line, paralyse foes and fall from the sky, while you slip past blows.']},
    {name:['Võ Đang','Wudang'],attack:['Kiếm Khí','Sword energy'],range:96,damage:.74,
      description:['Kiếm khí đánh tầm xa. Kiếm trận giáng xuống cả một vùng, nội lực vừa hộ thân vừa tăng công.','Ranged sword energy. Swords fall on a whole area, and your mana both shields you and feeds your attack.']},
    {name:['Thiếu Lâm','Shaolin'],attack:['Phổ Độ Côn','Universal staff'],range:55,damage:.88,
      description:['Côn pháp cận chiến, thân thủ vững chắc. Đòn thường quét mọi kẻ địch trước mặt, thêm 6 thủ.','Sturdy staff fighting up close. The basic attack sweeps a frontal arc and adds 6 defense.']},
    {name:['Đoàn Thị','Dali Duan'],attack:['Nhất Dương Chỉ','One yang finger'],range:96,damage:.74,
      description:['Chỉ lực hóa kiếm khí đánh xa. Kiếm khí xuyên cả hàng địch, tích Sơ Ảnh để đánh bồi.','Finger energy turned into swords. Beams pierce whole lines, and stored shadows strike again.']},
    {name:['Nga Mi','Emei'],attack:['Phiêu Tuyết Chưởng','Drifting snow palm'],range:96,damage:.74,
      description:['Kiếm pháp và chưởng hoa sen. Đánh cả một vùng, tiếp sức cho đồng đội và tự hồi sinh lực.','Sword and lotus palm. Strikes whole areas, strengthens allies and heals herself.']},
    {name:['Ngũ Độc','Five Poisons'],attack:['Độc Sa Chưởng','Poison sand palm'],range:96,damage:.72,
      description:['Độc chưởng, sáo và rắn. Kẻ địch trúng độc mất dần sinh lực, hình nhân rơm gánh đòn thay.','Poison palms, flute and snake. Poisoned foes waste away, and a straw effigy passes wounds on.']},
    {name:['Thúy Yên','Emerald Smoke'],attack:['Phong Quyển Tàn Tuyết','Wind sweeps the snow'],range:96,damage:.74,
      description:['Băng tuyết và quạt chiến. Làm chậm, đóng băng kẻ địch và ẩn mình giữa trận.','Ice and war fan. Slows and freezes foes, and hides in the middle of a fight.']}
  ];
  const quests=[
    ['elder',1],['fox',4],['smith',1],['rogue',5],['boss',1],['elder',1],['any',10]
  ];
  // `body` is the radius a hero's reach is measured to. `immune` types cannot be stunned, pushed
  // or pulled, `large` ones are drawn big. A foe notices at `sight`, walks up to `stand`, strikes
  // within `blow` (every third time within `burst`) and rises after `respawn` seconds. `drop` is
  // the tier of its gear (none: no loot and no quest progress), `sure` that it always leaves some.
  const monsters={
    fox:{name:['Hồ Ly','Mist fox'],hp:80,atk:8,speed:41,xp:26,coins:9,level:1,body:0,sight:66,stand:21,blow:32,respawn:12,drop:1},
    rogue:{name:['Hắc Y','Brigand'],hp:170,atk:16,speed:49,xp:43,coins:15,level:3,body:0,sight:66,stand:21,blow:32,respawn:12,drop:2},
    boss:{name:['Quỷ Vương','Oni King'],hp:1050,atk:27,speed:36,xp:220,coins:84,level:6,body:0,sight:120,stand:32,blow:44,burst:74,respawn:30,drop:4,sure:true,immune:true,large:true},
    bandit:{name:['Sơn Tặc','Bandit'],hp:300,atk:16,raze:12,speed:75,xp:0,coins:0,level:1,body:0,sight:66,stand:21,blow:32,respawn:12,crowd:true,behavior:'march'},
    dummy:{name:['Hình Nhân','Training dummy'],hp:1000,atk:0,speed:0,xp:0,coins:0,level:1,body:0,respawn:12,behavior:'dummy'}
  };
  const typeOf=m=>monsters[m.kind];
  const topOf=m=>m.max??typeOf(m).hp;
  const bodyOf=m=>typeOf(m).body||0;
  // Distance from `a` to the edge of foe `m`: what every reach of a hero is measured against.
  const gap=(a,m)=>Math.max(0,dist(a,m)-bodyOf(m));
  // Dev mode gives Quỷ Vương 50 times the health, to try skills on.
  const toughen=()=>{monsters.boss.hp=52500};
  const nearest=(a,arr)=>arr.reduce((v,b)=>!v||dist(a,b)<dist(a,v)?b:v,null);
  // Past level 30 every level costs the same.
  const need=l=>60+40*(Math.min(l,30)-1);
  const gearValue=i=>i.tier*2+i.plus;
  const manaOf=p=>85+p.level*5+gearValue(p.gear[2])*5;
  const stats=p=>({
    hp:Math.round((150+p.level*25+gearValue(p.gear[1])*15)*(1+gift.warVigor(learned(p,3))+gives(p,'hp'))),
    mp:Math.round(manaOf(p)*(1+gives(p,'mp'))),
    // `edge`: the weapon improvement bought in a battle.
    atk:Math.round(((12+p.level*3+gearValue(p.gear[0])*3)*(1+gift.war(learned(p,3))+gift.fist(trained(p,0))+gift.force(trained(p,5))+gift.claw(trained(p,6))+gives(p,'atk'))+manaOf(p)*gift.inner(honed(p,3)))*(p.edge>0?1+.1*p.edge:1)),
    def:Math.floor(p.level/2)+gearValue(p.gear[1])+(p.school===1?4:0)+gift.clawDef(trained(p,6))+(sects[p.school]?.def||0)+gives(p,'def'),
    crit:6+gearValue(p.gear[2])*3+(p.school===0?10:0)+gift.keen(learned(p,1))+gift.warCrit(learned(p,3))+gift.fistCrit(trained(p,0))+gives(p,'crit')
  });
  const cost=i=>30+i.plus*22;
  const sale=i=>8*i.tier+5*i.plus;
  const clean=(v,n)=>typeof v==='string'?v.replace(/[\p{C}<>]/gu,'').trim().slice(0,n):'';
  // At the top rank Mountain breaker leaves in five lines: turns from the aim, in radians.
  const fan=[0,-.6,.6,-1.2,1.2];
  // Starts as the flame spear, the only discipline in the Võ học panel with skills from level 1.
  function newHero(name='Lăng Vân') {
    return {name:clean(name,16)||'Lăng Vân',x:0,y:0,hp:205,mp:100,level:1,xp:0,coins:60,potions:5,
      school:3,quest:0,count:0,kills:0,bounties:0,gear:[0,1,2].map(slot=>({slot,tier:1,plus:0})),
      bag:[],ranks:[1,1,1,1],points:0};
  }
  function save(p) {
    const kept=JSON.parse(JSON.stringify(Object.fromEntries(Object.keys(newHero()).map(k=>[k,p[k]]))));
    // Only written when changed, so saves made before this choice existed stay valid.
    if(p.form===1)kept.form=1;
    if(p.elixirs>0)kept.elixirs=p.elixirs;
    if(p.heaven?.some(r=>r>0))kept.heaven=[...p.heaven];
    if(p.palms?.some(r=>r>0))kept.palms=[...p.palms];
    if(p.swords?.some(r=>r>0))kept.swords=[...p.swords];
    // One field for the five later sects, holding only those in which something was learned.
    const arts=Object.values(sects).filter(s=>p.arts?.[s.key]?.some(r=>r>0)).map(s=>[s.key,[...p.arts[s.key]]]);
    if(arts.length)kept.arts=Object.fromEntries(arts);
    const binds=Object.entries(p.binds||{}).filter(([s,b])=>layout(Number(s)).some((id,i)=>id!==b[i]));
    if(binds.length)kept.binds=Object.fromEntries(binds.map(([s,b])=>[s,[...b]]));
    return kept;
  }
  // The heavenly spear once had six more skills below level 70 and the shared W, E and R.
  // Saves from then get the points spent on those six back, and the keys are cleared.
  const dropped=[20,10,10,20,20,10];
  function refit(data) {
    const next={...data},old=data.heaven,was=Array.isArray(old)&&old.length===dropped.length+6;
    if(was) {
      next.heaven=old.slice(dropped.length);
      const spent=old.slice(0,dropped.length);
      if(spent.every((r,k)=>Number.isInteger(r)&&r>=0&&r<=dropped[k]))next.points+=spent.reduce((n,r)=>n+r,0);
      if(!next.heaven.some(r=>r))delete next.heaven;
    }
    // Saves from before the golden army have six heavenly ranks.
    if(next.heaven?.length===6)next.heaven=[...next.heaven,0];
    // Saves from before Nhân Kiếm Hợp Nhất have five sword ranks.
    if(Array.isArray(next.swords)&&next.swords.length===5)next.swords=[...next.swords,0];
    if(next.arts&&typeof next.arts==='object'&&!Array.isArray(next.arts)) {
      next.arts={...next.arts};
      for(const s of Object.values(sects))if(next.arts[s.key])next.arts[s.key]=filled(next.arts[s.key],s.skills.length);
    }
    const keys=data.binds?.[1];
    if(Array.isArray(keys)&&keys.length===4) {
      const row=keys.map(i=>i>0&&i<first?null:!was||!(i>=first)?i:i<first+dropped.length?null:i-dropped.length);
      if(row[0]===null&&!row.includes(0))row[0]=0;
      next.binds={...data.binds,1:row};
      if(row.every((i,slot)=>i===layout(1)[slot]))delete next.binds[1];
      if(!Object.keys(next.binds).length)delete next.binds;
    }
    return next;
  }
  function load(data,map=VK.maps.ferry) {
    const p = newHero();
    p.x=map.start.x;p.y=map.start.y;
    if(!data)return p;
    // The training hero names no place, so that it fits every siege map.
    if(map.siege)data={...map.start,...data};
    data=refit(data);
    const validItem=i=>i && Number.isInteger(i.slot)&&i.slot>=0&&i.slot<=2&&
      Number.isInteger(i.tier)&&i.tier>=1&&i.tier<=5&&Number.isInteger(i.plus)&&i.plus>=0&&i.plus<=5;
    if(!Object.keys(p).every(k=>typeof p[k]==='number'?Number.isFinite(data[k]):data[k]!=null)
      || !Array.isArray(data.gear)||data.gear.length!==3||!data.gear.every((i,j)=>validItem(i)&&i.slot===j)
      || !Array.isArray(data.bag)||data.bag.length>24||!data.bag.every(validItem)
      || !Array.isArray(data.ranks)||data.ranks.length!==4||!data.ranks.every(r=>Number.isInteger(r)&&r>=1&&r<=5)
      || !Number.isInteger(data.school)||!schools[data.school]
      || !Number.isInteger(data.quest)||!quests[data.quest]||!Number.isInteger(data.level)||data.level<1||data.level>cap)
      return p;
    // A damaged skill list or key layout is dropped without losing the hero.
    const {heaven:ranks,palms:fists,swords:blades,arts,binds,elixirs,...rest}=data;
    if(Number.isInteger(elixirs)&&elixirs>0)rest.elixirs=elixirs;
    const fits=(ranks,list)=>Array.isArray(ranks)&&ranks.length===list.length&&
      ranks.every((r,k)=>Number.isInteger(r)&&r>=0&&r<=list[k].max&&(!r||list[k].level<=data.level));
    if(fits(ranks,heaven))rest.heaven=ranks;
    if(fits(fists,palms))rest.palms=fists;
    if(fits(blades,swords))rest.swords=blades;
    // Each sect's list is checked alone; a damaged one does not take the others along.
    if(arts&&typeof arts==='object')rest.arts=Object.fromEntries(Object.values(sects)
      .map(s=>[s.key,filled(arts[s.key],s.skills.length),s.skills]).filter(([,list,skills])=>fits(list,skills)));
    // A skill that does not start on a key must have been learned to be there.
    if(binds&&typeof binds==='object')rest.binds=Object.fromEntries(Object.entries(binds).filter(([s,b])=>
      schools[s]&&Array.isArray(b)&&b.length===4&&
      b.every((i,k)=>i===null?s==='1'||!!sects[s]:b.indexOf(i)===k&&castable(Number(s),i)&&(layout(Number(s)).includes(i)||rankOf({...rest,school:Number(s)},i)>0))));
    Object.assign(p,save(rest));
    if(!(map.heroWalk??map).open(p.x,p.y)){p.x=map.start.x;p.y=map.start.y}
    p.name=clean(p.name,16)||'Lăng Vân';
    return p;
  }
  // Where the quest leads on this map, or null where there is nothing to lead to.
  function objective(p,enemies,map=VK.maps.ferry) {
    if(!map.quests)return null;
    const kind=quests[p.quest][0],wanted=m=>kind==='any'?!!typeOf(m).drop:m.kind===kind;
    return map.npcs.find(n=>n.id===kind) || nearest(p,enemies.filter(m=>m.hp>0&&wanted(m))) ||
      nearest(p,enemies.filter(wanted));
  }
  function stride(map,unit,dx,dy) {
    const n=Math.ceil(Math.hypot(dx,dy)/2);
    for(let i=0;i<n;i++) {
      const x=unit.x+dx/n,y=unit.y+dy/n;
      if(map.open(x,y)){unit.x=x;unit.y=y}
      else if(map.open(x,unit.y))unit.x=x;
      else if(map.open(unit.x,y))unit.y=y;
      else break;
    }
    if(Math.abs(dx)>.01)unit.face=Math.sign(dx);
  }
  function follow(map,unit,target,speed) {
    const f=Math.min(1,speed/(dist(unit,target)||1));
    stride(map,unit,(target.x-unit.x)*f,(target.y-unit.y)*f);
  }
  function stop(p) {
    p.route=[];p.focus=null;p.auto=false;p.manual=null;p.seeking=false;p.pending=null;
  }
  function item(p,slot,tier) {
    const drop={slot,tier,plus:0};
    if(p.bag.length<24)p.bag.push(drop);
    else {p.coins+=sale(drop);return false}
    return true;
  }
  const front=(p,m,angle)=>Math.cos(Math.atan2(m.y-p.y,m.x-p.x)-angle);
  // A passive may widen the reach and area of the active skills of a sect.
  const spanOf=(p,skill)=>skill.power?1+gives(p,'span'):1;
  const reach=(p,i)=>{
    if(i===0)return schools[p.school].range;
    if(p.kit&&i===sworn+5)return VK.battle.qi.reach;
    const skill=skillOf(p,i);
    return skill.reach*spanOf(p,skill);
  };
  const dt=.05;
  class Game {
    constructor(seed=Date.now(),map=VK.maps.ferry,options={}) {
      this.random=rng(seed);
      this.map=map;
      this.players=[];
      this.enemies=[];
      this.nextId=0;
      for(const {x,y,kind,...extra} of map.spawns)this.spawn(kind,{x,y},extra);
      this.loot=[];
      this.lootId=0;
      this.frozen=false;
      this.stepping=false;
      this.events=[];
      this.lotuses=[];
      this.cheats=false;
      this.tick=0;
      // Only a map with roads to defend has a siege, and only where siege.js is loaded.
      this.siege=map.siege&&VK.Siege?new VK.Siege(this,options):null;
    }
    foe(id) {
      return this.enemies.find(m=>m.id===id);
    }
    // Ids are never given out twice, so whatever remembers one cannot take a newcomer for it.
    spawn(kind,{x,y},extra={}) {
      const m={x,y,kind,id:this.nextId++,hp:extra.max??monsters[kind].hp,face:-1,cd:0,respawn:0,charge:0,hit:0,home:{x,y,kind},...extra};
      if(this.siege&&(m.behavior??monsters[kind].behavior)==='march')this.siege.enlist(m);
      this.enemies.push(m);
      return m;
    }
    remove(id) {
      const m=this.foe(id);
      if(!m)return;
      // As good as dead at once; during a step the list is only cut at its end.
      m.hp=0;m.once=true;
      for(const p of this.players) {
        if(p.focus===id){p.focus=null;p.route=[];p.pending=null}
        if(p.effigy?.target===id)p.effigy.target=null;
      }
      if(!this.stepping)this.sweep();
    }
    // Takes out the dead that do not rise again, keeping the array itself.
    sweep() {
      const list=this.enemies;
      let n=0;
      for(const m of list)if(!(m.once&&m.hp<=0))list[n++]=m;
      list.length=n;
    }
    drop(thing) {
      const lying={...thing,id:this.lootId++};
      this.loot.push(lying);
      return lying;
    }
    // A hero picks up what lies at their feet. Gear stays there while the bag is full.
    gather(p) {
      for(let n=0;n<this.loot.length;n++) {
        const thing=this.loot[n],{x,y,slot,tier,plus=0,give}=thing;
        if(dist(p,thing)>16||!give&&p.bag.length>=24)continue;
        if(give)p[give]+=thing.n;
        else p.bag.push({slot,tier,plus});
        this.loot.splice(n--,1);
        this.event('loot',{x,y,...(give?{give,n:thing.n}:{slot,tier,plus})},p.id);
      }
    }
    add(id,data) {
      const p=Object.assign({form:0,elixirs:0,heaven:heaven.map(()=>0),palms:palms.map(()=>0),swords:swords.map(()=>0),binds:{}},load(data,this.map),{id,blaze:0,queued:null,face:1,cd:Array(ids).fill(0),
        zeal:0,zealRank:0,march:0,marchRank:0,ward:0,wardRank:0,mendCD:0,chain:null,hosts:[],dragons:[],eager:false,potionCD:0,elixirCD:0,recallCD:0,hit:0,attack:0,rest:0,
        halo:0,haloRank:0,haloNext:0,veil:0,veilRank:0,iceCD:0,acts:[],effigy:null,shade:0});
      p.arts=Object.fromEntries(Object.values(sects).map(s=>[s.key,artsOf(p,s)]));
      stop(p);
      this.players.push(p);
      return p;
    }
    event(type,info={},to=null) {
      this.events.push({type,...info,to});
    }
    grant(p,xp,coins) {
      p.coins+=coins;
      // A battle hero levels by the battle's own rule, see heroes.js.
      if(p.kit)return;
      if(p.level<cap)p.xp+=xp;
      this.event('reward',{xp,coins},p.id);
      while(p.level<cap && p.xp>=need(p.level)) {
        p.xp-=need(p.level);p.level++;p.points++;
        // Nobody rises early through a level.
        if(!(p.down>0)){const s=stats(p);p.hp=s.hp;p.mp=s.mp}
        this.event('level',{id:p.id,level:p.level,x:p.x,y:p.y});
      }
      if(p.level===cap)p.xp=0;
    }
    progress(p,kind) {
      const [goal,total]=quests[p.quest];
      if(goal!==kind && !(goal==='any' && monsters[kind]))return;
      if(++p.count<total)return;
      p.count=0;
      const old=p.quest;
      if(old===6)p.bounties++;else p.quest++;
      if(old===2||old===5) {
        const slot=old===2?0:2, tier=old===2?2:5;
        const gear=p.gear[slot];
        gear.tier=Math.max(gear.tier,tier);
      }
      this.grant(p,...[[20,20],[55,50],[35,30],[90,90],[125,120],[160,200],[60,50]][old]);
      this.event('quest',{old},p.id);
      if(p.seeking)stop(p);
    }
    kill(m,killer) {
      const def=typeOf(m);
      // An echo can strike down again one who has just fallen; a raider is paid for once.
      if(this.siege&&!m.slain){m.slain=true;this.siege.defense?.slain(m,killer);VK.battle?.earn(this,m)}
      m.hp=0;m.respawn=def.respawn??12;m.charge=0;
      // A kill from hiding keeps the hero hidden a little longer.
      const hide=killer?.veil>0&&sects[10].skills[2];
      if(hide)killer.veil=Math.min(hide.most,killer.veil+hide.extend);
      for(const p of this.players) {
        // Whoever rises from this spot later is not the one the effigy was made for.
        if(p.effigy?.target===m.id)p.effigy.target=null;
        if(gap(p,m)>190 || this.map.peaceful(p.x,p.y))continue;
        // A dummy gives nothing and counts for nothing.
        if(def.drop) {
          p.kills++;
          this.grant(p,def.xp,def.coins);
          if(this.map.quests)this.progress(p,m.kind);
          if(this.random()<.22)p.potions++;
          if(def.sure||p.kills%3===0||this.random()<.25) {
            const slot=Math.floor(this.random()*3);
            const tier=Math.min(5,def.drop+(this.random()<.4?1:0));
            const kept=item(p,slot,tier);
            this.event('drop',{slot,tier,kept},p.id);
          }
        }
        if(p.focus===m.id){p.focus=null;p.route=[];p.pending=null}
      }
    }
    // Every wound a hero deals goes through here, including burns and explosions.
    // `via` names what did it (a skill id or an effect), for the training ground's measures.
    hurt(p,m,amount,crit=false,kind,via=kind) {
      // Fires and poisons of a fallen hero do nothing.
      if(p.down>0)return;
      const fire=p.school===3;
      if(fire&&m.sear>0)amount=Math.round(amount*(1+m.searBy));
      // Armor and banners among the raiders.
      if(this.siege)amount=this.siege.soften(m,amount);
      m.hp-=amount;m.hit=.17;m.aggro=p.id;
      this.event('damage',{x:m.x,y:m.y,amount,crit,...(kind&&{kind}),...(this.cheats&&{foe:m.id,via})});
      // An endless foe has taken the whole blow, and stands whole again instead of falling.
      if(m.endless&&m.hp<=0)m.hp=topOf(m);
      if(fire) {
        for(const z of this.lotuses)if(z.owner===p.id&&gap(z,m)<=z.r)z.harm[m.id]=(z.harm[m.id]||0)+amount;
        // In a battle the inner art's rank says how much he drinks, not his level.
        const drain=p.kit?gift.drain(p.kit.ranks.inner):p.level>=reaver.level?reaver.drain:0;
        if(drain&&p.hp>0)p.hp=Math.min(stats(p).hp,p.hp+amount*drain);
      }
      // Heavenly battle aura: a hit may restore 2% of maximum health, twice a second at most.
      if(learned(p,1)&&p.hp>0&&p.mendCD<=0&&this.random()<gift.mend(learned(p,1))) {
        const max=stats(p).hp;
        p.hp=Math.min(max,p.hp+max*.02);p.mendCD=.5;
      }
      if(m.hp<=0)this.kill(m,p);
      // The straw effigy: part of every wound dealt near it is felt again by the one it stands for.
      // An echo is never echoed, and nothing is sent from the village.
      const doll=p.effigy;
      if(doll&&kind!=='echo'&&!this.map.peaceful(p.x,p.y)&&gap(doll,m)<=doll.radius) {
        const cursed=this.enemies.find(o=>o.id===doll.target&&o.hp>0);
        if(cursed)this.hurt(p,cursed,Math.max(1,Math.round(amount*doll.share)),false,'echo');
      }
    }
    // Attack from passing effects: burning lotus and war spirit.
    might(p) {
      return (p.blaze>0?1.12:1)*(p.zeal>0?1+gift.zeal(p.zealRank):1)*(p.halo>0?1+gift.halo(p.haloRank):1)*(p.veil>0?1+gift.veil(p.veilRank):1);
    }
    strike(p,m,power,via) {
      const s=stats(p),crit=this.random()*100<s.crit+(p.zeal>0?gift.zealCrit(p.zealRank):0);
      this.hurt(p,m,Math.round(s.atk*this.might(p)*power*(crit?1.8:1)*(.9+.2*this.random())),crit,undefined,via);
      // Hidden dragon: a hit may set the foe alight. It never replaces another hero's fire.
      const kindle=gift.kindle(trained(p,3));
      if(kindle&&m.hp>0&&!(m.burn>0&&m.burnBy!==p.id)&&this.random()<kindle) {
        if(!(m.burn>0))m.burnNext=1;
        Object.assign(m,{burn:3,burnBy:p.id,burnHarm:Math.round(s.atk*.3)});
      }
      // Wudang nine suns: a hit may stun. The foe then has a rest, and the Oni King is immune.
      const jolt=gift.jolt(honed(p,3));
      if(jolt&&m.hp>0&&!typeOf(m).immune&&!(m.dazed>0)&&this.random()<jolt){m.stun=swords[3].stun;m.dazed=swords[3].rest}
    }
    // Wounds a hero takes, from foe `m` if there is one.
    wound(p,amount,m) {
      // Down and guarded heroes exist only where there is a siege.
      if(p.immortal||p.down>0||p.guard>0)return;
      const dodge=gift.dodge(trained(p,3))+(p.sway>0?p.swayBy:0),repel=gift.repel(trained(p,7));
      if(dodge&&this.random()<dodge){this.event('dodge',{x:p.x,y:p.y});return}
      if(p.march>0)amount*=1-gift.march(p.marchRank);
      if(p.coat>0)amount*=1-gift.coat(p.coatRank);
      if(p.aegis>0)amount*=1-p.aegisBy;
      if(p.chain?.around)amount*=.2;
      amount=Math.max(1,Math.round(amount));
      // Pure yang: mana pays its share as far as it lasts, health pays the rest.
      const mana=p.ward>0?Math.min(Math.floor(p.mp),Math.floor(amount*gift.ward(p.wardRank)+.001)):0;
      p.mp-=mana;amount-=mana;
      p.hp-=amount;p.hit=.2;p.rest=4*(1-gift.calm(trained(p,5)));
      this.event('damage',{x:p.x,y:p.y,amount,player:true});
      if(p.hp<=0) {
        p.queued=p.chain=null;p.hosts=[];p.dragons=[];this.lapse(p);
        stop(p);
        if(this.siege)this.siege.fall(p);
        else {
          p.x=this.map.start.x;p.y=this.map.start.y;p.hp=stats(p).hp;p.mp=stats(p).mp;
          this.event('death',{},p.id);
        }
      } else if(repel&&m?.hp>0&&this.random()<repel) {
        // Eighteen robe tumbles: the attacker is thrown back. The Oni King stands firm.
        this.event('repel',{x:p.x,y:p.y});
        if(!typeOf(m).immune) {
          const a=Math.atan2(m.y-p.y,m.x-p.x);
          stride(this.map,m,Math.cos(a)*40,Math.sin(a)*40);m.charge=0;
        }
      } else this.shatter(p);
    }
    lotusStep() {
      for(const z of this.lotuses)z.left-=dt;
      const ready=this.lotuses.filter(z=>z.left<=0);
      this.lotuses=this.lotuses.filter(z=>z.left>0);
      for(const z of ready) {
        const p=this.players.find(p=>p.id===z.owner);
        if(!p)continue;
        this.event('burst',{x:z.x,y:z.y,radius:z.r});
        for(const m of this.enemies) {
          if(m.hp<=0||!z.harm[m.id]||gap(z,m)>z.r)continue;
          this.hurt(p,m,Math.max(1,Math.round(Math.min(z.harm[m.id]*bloom.share,stats(p).atk*bloom.cap))),false,undefined,'burst');
          if(m.hp>0&&!typeOf(m).immune&&!(m.dazed>0)){m.stun=bloom.stun;m.dazed=bloom.rest}
        }
      }
    }
    // The heavenly spear's own skills, and every buff; `use` has already checked level, mana and cooldown.
    unleash(p,i,skill,rank) {
      const power=(skill.power||0)*(1+(rank-1)*.05);
      p.cd[i]=skill.cd;p.mp-=skill.mp;p.attack=.32;p.pending=null;
      if(skill.time) {
        const {state}=skill;
        for(const ally of this.players)if(!(ally.down>0)&&dist(ally,p)<=skill.reach){ally[state]=skill.time;ally[state+'Rank']=rank}
        this.event('cast',{id:p.id,x:p.x,y:p.y,i,angle:p.face===1?0:Math.PI,school:p.school});
        return true;
      }
      const foes=this.enemies.filter(m=>!this.map.peaceful(p.x,p.y)&&m.hp>0&&gap(p,m)<=skill.reach&&this.map.visible(p,m)).sort((a,b)=>dist(a,p)-dist(b,p));
      const target=foes.find(m=>m.id===p.focus)||foes[0];
      const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.face===1?0:Math.PI;
      if(target)p.face=Math.cos(angle)>=0?1:-1;
      if(skill.lane)p.hosts.push({x:p.x,y:p.y,angle,power,age:0,struck:{}});
      else p.chain={i,left:skill.hits,next:0,angle,power,around:!!skill.around};
      this.event('cast',{id:p.id,x:p.x,y:p.y,i,angle,school:1});
      return true;
    }
    // The palm and sword skills; `use` has already checked level, mana and cooldown.
    palm(p,i,skill,rank) {
      const power=skill.power*(1+(rank-1)*.05);
      p.cd[i]=skill.cd;p.mp-=skill.mp;p.attack=.32;p.pending=null;
      const range=p.kit&&skill.sweep?reach(p,i):skill.reach;
      const foes=this.enemies.filter(m=>!this.map.peaceful(p.x,p.y)&&m.hp>0&&gap(p,m)<=range&&this.map.visible(p,m)).sort((a,b)=>dist(a,p)-dist(b,p));
      const target=foes.find(m=>m.id===p.focus)||foes[0];
      const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.face===1?0:Math.PI;
      if(target)p.face=Math.cos(angle)>=0?1:-1;
      const spot=target||{x:p.x+Math.cos(angle)*90,y:p.y+Math.sin(angle)*90};
      this.event('cast',{id:p.id,x:p.x,y:p.y,i,angle,school:p.school,tx:spot.x,ty:spot.y});
      if(skill.stun)for(const m of foes) {
        this.strike(p,m,power,i);
        if(m.hp>0&&!typeOf(m).immune&&!(m.dazed>0)){m.stun=gift.daze(rank)+gift.grip(trained(p,6));m.dazed=8}
      }
      else p.dragons.push({i,x:skill.area?spot.x:p.x,y:skill.area?spot.y:p.y,angle,power,age:0,landed:0,struck:{},target:target?.id});
      return true;
    }
    // A battle skill on one foe: the focused one, else the nearest in reach. `use` has already
    // checked level, mana and cooldown; `dragonStep` lands the blows.
    tempest(p,i,skill,rank) {
      const foes=this.enemies.filter(m=>!this.map.peaceful(p.x,p.y)&&m.hp>0&&gap(p,m)<=skill.reach&&this.map.visible(p,m)).sort((a,b)=>dist(a,p)-dist(b,p));
      const target=foes.find(m=>m.id===p.focus)||foes[0];
      if(!target)return false;
      const angle=Math.atan2(target.y-p.y,target.x-p.x);
      p.face=Math.cos(angle)>=0?1:-1;
      p.cd[i]=skill.cd;p.mp-=skill.mp;p.attack=.32;p.pending=null;
      this.event('cast',{id:p.id,x:p.x,y:p.y,i,angle,school:p.school,tx:target.x,ty:target.y,target:target.id});
      // It waits with the dragons, so that all that ends what a hero has under way ends it too.
      p.dragons.push({i,target:target.id,x:target.x,y:target.y,power:1+(rank-1)*.05,age:0,landed:0});
      return true;
    }
    tempestStep(p,d,skill) {
      const done=()=>{p.dragons=p.dragons.filter(o=>o!==d)};
      d.age+=dt;
      let m=this.enemies.find(m=>m.id===d.target&&m.hp>0);
      // Where the foe stands, or where it fell.
      if(m){d.x=m.x;d.y=m.y}
      const last=d.landed===skill.strikes;
      if(d.age<(last?skill.finish:skill.delay+skill.every*d.landed)-.001)return;
      if(this.map.peaceful(p.x,p.y))return done();
      if(!m) {
        m=nearest(d,this.enemies.filter(o=>o.hp>0&&gap(d,o)<=skill.hop&&this.map.visible(d,o)));
        if(!m)return done();
        d.target=m.id;d.x=m.x;d.y=m.y;
      }
      this.event('storm',{id:p.id,n:d.landed++,x:m.x,y:m.y,target:m.id,last});
      this.strike(p,m,d.power*(last?skill.last:skill.power),d.i);
      if(last)done();
    }
    // Xích Diễm Hộ Thể, on the hero alone; `use` has already checked level, mana and cooldown.
    // Its seconds, rank and next tick stay on the hero for the battle only.
    mantle(p,i,skill,rank) {
      p.cd[i]=skill.cd;p.mp-=skill.mp;p.attack=.32;p.pending=null;
      p.coat=skill.time;p.coatRank=rank;p.coatNext=1;
      this.event('cast',{id:p.id,x:p.x,y:p.y,i,angle:p.face===1?0:Math.PI,school:p.school});
      return true;
    }
    // Once a second the coat burns every raider close by.
    coatStep(p) {
      const skill=arcane[38];
      if((p.coatNext-=dt)<=.001) {
        p.coatNext+=1;
        const harm=Math.round(stats(p).atk*skill.burn);
        if(!this.map.peaceful(p.x,p.y))for(const m of this.enemies)
          if(m.hp>0&&gap(p,m)<=skill.reach&&this.map.visible(p,m))this.hurt(p,m,harm,false,undefined,38);
      }
      p.coat=p.coat-dt>.001?p.coat-dt:0;
    }
    // Tells the picture what a sect skill did: every such event names the hero, school and sect.
    tell(p,type,info) {
      this.event(type,{id:p.id,school:p.school,sect:sects[p.school].key,...info});
    }
    // What a hero has under way ends with a death and with a new discipline.
    lapse(p) {
      p.acts=[];p.effigy=null;p.shade=0;
      // Only a battle hero ever has a coat of fire, light steps, an aegis or skills of siege/spells.js.
      if(p.coat)p.coat=0;
      if(p.sway)p.sway=0;
      if(p.aegis)p.aegis=0;
      delete p.haste;
      if(p.spells)p.spells=[];
    }
    // Sparse shadows: one more charge stored, or one spent.
    charge(p,more) {
      const s=sects[p.school],max=s.skills.find(skill=>skill.charged).store,n=clamp(p.shade+more,0,max);
      if(n===p.shade)return;
      p.shade=n;
      this.tell(p,'charge',{x:p.x,y:p.y,n,max,gain:more>0});
    }
    // The skills of the five later sects; `use` has already checked level, mana and cooldown.
    sectSkill(p,i,skill,rank) {
      const sect=sects[p.school],k=i-sect.first,far=reach(p,i);
      const foes=this.enemies.filter(m=>!this.map.peaceful(p.x,p.y)&&m.hp>0&&gap(p,m)<=far&&this.map.visible(p,m)).sort((a,b)=>dist(a,p)-dist(b,p));
      const target=foes.find(m=>m.id===p.focus)||foes[0];
      // The effigy needs someone to stand for, and the shadow a stored charge.
      if(skill.effigy&&!target||skill.charged&&!(p.shade>0))return false;
      const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.face===1?0:Math.PI;
      if(target)p.face=Math.cos(angle)>=0?1:-1;
      const spot=target?{x:target.x,y:target.y}:{x:p.x+Math.cos(angle)*90,y:p.y+Math.sin(angle)*90};
      p.cd[i]=skill.cd*(1-gives(p,'cdr'));p.mp-=skill.mp;p.attack=.32;p.pending=null;
      this.tell(p,'cast',{x:p.x,y:p.y,i,k,angle,tx:spot.x,ty:spot.y,reach:far,
        ...(skill.area&&{area:skill.area*spanOf(p,skill)}),...(skill.lane&&{lane:skill.lane}),
        // A skill that stays around the hero is drawn where the hero goes.
        ...(skill.around&&{follow:true})});
      if(skill.charged)this.charge(p,-1);
      if(skill.time) {
        const {state}=skill;
        for(const ally of this.players)if(!(ally.down>0)&&dist(ally,p)<=skill.reach) {
          ally[state]=skill.time;ally[state+'Rank']=rank;
          if(state==='halo'&&!(ally.haloNext>0))ally.haloNext=1;
        }
        return true;
      }
      if(skill.effigy) {
        if(!typeOf(target).immune){target.held=skill.hold;target.charge=0}
        const side=target.x>=p.x?1:-1,x=[22,-22].map(d=>target.x+d*side).find(x=>this.map.open(x,target.y))??target.x;
        p.effigy={x,y:target.y,target:target.id,left:skill.effigy,share:gift.echo(rank),radius:skill.radius};
        this.tell(p,'effigy',{i,k,x,y:target.y,tx:target.x,ty:target.y,target:target.id,time:skill.effigy,hold:skill.hold,radius:skill.radius});
        return true;
      }
      if(skill.pull)this.pull(p,i,k,skill,foes);
      // Beams fan out a little, but never so far that the one aimed at is missed.
      const fan=skill.spread&&Math.min(skill.spread,Math.atan(skill.lane*.8/Math.max(1,target?dist(p,target):far)));
      p.acts.push({i,k,angle,x:spot.x,y:spot.y,power:skill.power*(1+(rank-1)*.05),age:0,landed:0,struck:{},
        ...(fan&&{spread:[-1,.6,-.2,.2,-.6,1].map(n=>n*fan)})});
      return true;
    }
    // Drags every foe that is not immune to just outside the hero's body. A foe in reach is in plain
    // sight, so the straight way to the hero crosses no wall.
    pull(p,i,k,skill,foes) {
      const moved=[];
      for(const m of foes) {
        const d=dist(p,m),stay=skill.pull+bodyOf(m);
        if(typeOf(m).immune||d<=stay)continue;
        const x0=m.x,y0=m.y;
        stride(this.map,m,(p.x-x0)*(1-stay/d),(p.y-y0)*(1-stay/d));
        m.charge=0;
        moved.push({id:m.id,x0,y0,x:m.x,y:m.y});
      }
      this.tell(p,'pull',{i,k,x:p.x,y:p.y,foes:moved});
    }
    // What a blow of a sect skill leaves on a foe that lived through it.
    afflict(p,m,skill,angle) {
      const s=stats(p);
      if(skill.poison) {
        if(!(m.venom>0))m.venomNext=1;
        Object.assign(m,{venom:poison.time,venomBy:p.id,venomHarm:Math.round(s.atk*poison.share*(1+gives(p,'venom')))});
      }
      if(skill.mark) {
        if(!(m.mark>0))Object.assign(m,{markWalk:0,markWait:0,markX:m.x,markY:m.y});
        Object.assign(m,{mark:skill.mark,markBy:p.id,markHarm:Math.round(s.atk*skill.markShare),markStep:skill.markStep,markEvery:skill.markWait});
      }
      if(typeOf(m).immune)return;
      if(skill.stun&&!(m.dazed>0)){m.stun=skill.stun;m.dazed=8}
      if(skill.push){stride(this.map,m,Math.cos(angle)*skill.push,Math.sin(angle)*skill.push);m.charge=0}
      if(skill.slow){m.slow=skill.slowFor;m.slowBy=skill.slow}
    }
    // Blows of a sect skill that are still to come.
    actStep(p,a) {
      const skill=sects[p.school].skills[a.k],far=skill.reach*spanOf(p,skill);
      const done=()=>{p.acts=p.acts.filter(o=>o!==a)};
      const seen=struck=>struck.map(m=>({id:m.id,x:m.x,y:m.y,boss:!!typeOf(m).large}));
      // Whether a foe stands on a line that starts at `from`, up to `long` and no wider than the lane.
      const along=(from,angle,long,m)=>{
        const c=Math.cos(angle),s=Math.sin(angle),x=m.x-from.x,y=m.y-from.y,ahead=x*c+y*s,b=bodyOf(m);
        return ahead>=-12-b&&ahead<=long+b&&Math.abs(y*c-x*s)<=skill.lane+b&&this.map.visible(from,m);
      };
      const blow=(struck,angle)=>{
        for(const m of struck) {
          if(m.hp<=0)continue;
          this.strike(p,m,a.power,a.i);
          if(m.hp>0)this.afflict(p,m,skill,angle);
        }
      };
      a.age+=dt;
      if(skill.pace) {
        // A wave leaves from where the hero stands and flies on alone.
        if(!a.flying) {
          if(a.age<skill.delay-.001)return;
          if(this.map.peaceful(p.x,p.y))return done();
          a.flying=true;a.x=p.x;a.y=p.y;
          this.tell(p,'blow',{i:a.i,k:a.k,n:0,x:a.x,y:a.y,angle:a.angle,reach:far,lane:skill.lane,pace:skill.pace,struck:[]});
        }
        const head=Math.min(far,skill.pace*(a.age-skill.delay));
        const struck=this.map.peaceful(p.x,p.y)?[]:this.enemies.filter(m=>m.hp>0&&!a.struck[m.id]&&along(a,a.angle,head,m));
        for(const m of struck)a.struck[m.id]=true;
        blow(struck,a.angle);
        if(head>=far)done();
        return;
      }
      if(a.age<(skill.delay||0)+(skill.every||0)*a.landed-.001)return;
      const n=a.landed++,angle=a.angle+(a.spread?.[n]||0),area=skill.area&&skill.area*spanOf(p,skill);
      const spot=area?{x:a.x,y:a.y}:{x:p.x,y:p.y};
      const near=skill.beam?m=>along(p,angle,far,m):area?m=>gap(spot,m)<=area:
        m=>gap(p,m)<=far&&this.map.visible(p,m)&&(skill.cone===undefined||gap(p,m)<=12||front(p,m,angle)>=skill.cone);
      // Nothing lands while the hero is in the village.
      const struck=this.map.peaceful(p.x,p.y)?[]:this.enemies.filter(m=>m.hp>0&&near(m));
      this.tell(p,'blow',{i:a.i,k:a.k,n,x:spot.x,y:spot.y,angle,tx:a.x,ty:a.y,reach:far,
        ...(area&&{area}),...(skill.lane&&{lane:skill.lane}),struck:seen(struck)});
      blow(struck,angle);
      if(struck.length) {
        if(skill.heal&&p.hp>0) {
          const max=stats(p).hp;
          p.hp=Math.min(max,p.hp+max*skill.heal);
          // No heal event: the sect's own picture shows it, and four of them would hide the hero.
        }
        // One stored shadow for a cast that hits, however many of its beams do.
        if(skill.stores&&!a.stored){a.stored=true;this.charge(p,1)}
      }
      if(a.landed>=(skill.hits||1))done();
    }
    // Ice heart: a wound may burst into ice that freezes those around, at most once a second.
    shatter(p) {
      const ice=knows(p,'shatter');
      if(!ice||this.map.peaceful(p.x,p.y)||p.iceCD>0||this.random()>=gift.shatter(ice.rank))return;
      const {skill,k,rank}=ice;
      p.iceCD=skill.rest;
      const struck=this.enemies.filter(m=>m.hp>0&&gap(p,m)<=skill.radius&&this.map.visible(p,m));
      this.tell(p,'shatter',{i:sects[p.school].first+k,k,x:p.x,y:p.y,radius:skill.radius,struck:struck.map(m=>({id:m.id,x:m.x,y:m.y,boss:!!typeOf(m).large}))});
      for(const m of struck) {
        this.strike(p,m,skill.shatter*(1+(rank-1)*.05),sects[p.school].first+k);
        if(m.hp>0&&!typeOf(m).immune&&!(m.dazed>0)){m.frozen=skill.freeze;m.dazed=8;m.charge=0}
      }
    }
    // A slash and its travelling wave share the same set of victims.
    qiStep(p,d,skill) {
      const qi=VK.battle.qi;
      d.waves=d.waves.filter(w=>{
        const t=d.age-w.start;
        if(t<0)return true;
        w.to=qi.rim(w.n,t);
        const struck=this.enemies.filter(m=>m.hp>0&&!w.hit.has(m.id)&&qi.crosses(w,m,bodyOf(m))&&this.map.visible(w,m));
        for(const m of struck){w.hit.add(m.id);this.strike(p,m,d.power,d.i)}
        if(struck.length)this.event('slash',{id:p.id,i:d.i,n:w.n,marks:struck.map(m=>({id:m.id,x:m.x,y:m.y,boss:!!typeOf(m).large}))});
        w.from=w.to;
        return t<qi.duration[w.n]-.001;
      });
      if(d.landed>=skill.hits&&!d.waves.length)p.dragons=p.dragons.filter(o=>o!==d);
    }
    // A dragon in flight: one passes along the ground, the other falls on a spot, as swords do.
    dragonStep(p,d) {
      const skill=skillOf(p,d.i);
      if(skill.strikes)return this.tempestStep(p,d,skill);
      d.age+=dt;
      if(skill.sweep) {
        d.x=p.x;d.y=p.y;
        if(p.kit)d.waves??=[];
        if(d.landed>=skill.hits||d.age<skill.delay+skill.every*d.landed-.001) {
          if(d.waves)this.qiStep(p,d,skill);
          return;
        }
        const struck=this.map.peaceful(p.x,p.y)?[]:this.enemies.filter(m=>m.hp>0&&gap(p,m)<=skill.reach&&this.map.visible(p,m)&&(gap(p,m)<=12||front(p,m,d.angle)>=skill.sweep));
        // The picture shows its lightning on those who were struck.
        const wave=d.waves&&!this.map.peaceful(p.x,p.y);
        if(wave) {
          const qi=VK.battle.qi,n=d.landed;
          d.waves.push({n,x:p.x,y:p.y,c:Math.cos(d.angle),s:Math.sin(d.angle),hit:new Set(struck.map(m=>m.id)),
            start:skill.delay+skill.every*n+qi.delay,from:qi.rim(n,0)});
        }
        this.event('slash',{id:p.id,x:p.x,y:p.y,i:d.i,n:d.landed,...(wave&&{wave:true}),marks:struck.map(m=>({id:m.id,x:m.x,y:m.y,boss:!!typeOf(m).large}))});
        d.landed++;
        for(const m of struck)this.strike(p,m,d.power,d.i);
        if(d.waves)this.qiStep(p,d,skill);
        else if(d.landed>=skill.hits)p.dragons=p.dragons.filter(o=>o!==d);
        return;
      }
      if(skill.area) {
        if(d.age<skill.delay+skill.every*d.landed-.001)return;
        d.landed++;
        // No sword falls while its master is in the village.
        const idle=p.school===5&&this.map.peaceful(p.x,p.y);
        for(const m of this.enemies)if(!idle&&m.hp>0&&gap(d,m)<=skill.area)this.strike(p,m,d.power,d.i);
        if(d.landed>=skill.hits)p.dragons=p.dragons.filter(o=>o!==d);
        return;
      }
      if(!d.flying) {
        // Still coiling: it goes where the hero goes, then flies at where the target is by now.
        d.x=p.x;d.y=p.y;
        if(d.age<skill.wind-.001)return;
        const t=this.enemies.find(m=>m.id===d.target&&m.hp>0&&gap(p,m)<=skill.reach+30);
        if(t){d.angle=Math.atan2(t.y-p.y,t.x-p.x);p.face=Math.cos(d.angle)>=0?1:-1}
        d.flying=true;
        this.event('launch',{id:p.id,x:p.x,y:p.y,i:d.i,angle:d.angle,school:4});
      }
      const c=Math.cos(d.angle),s=Math.sin(d.angle),head=Math.min(skill.reach,skill.lead+skill.pace*(d.age-skill.wind));
      for(const m of this.enemies) {
        const x=m.x-d.x,y=m.y-d.y,ahead=x*c+y*s,b=bodyOf(m);
        if(m.hp<=0||d.struck[m.id]||ahead<-12-b||ahead>head+b||Math.abs(y*c-x*s)>skill.lane+b||!this.map.visible(d,m))continue;
        d.struck[m.id]=true;this.strike(p,m,d.power,d.i);
      }
      if(head>=skill.reach)p.dragons=p.dragons.filter(o=>o!==d);
    }
    // A flurry lands one blow after another, wherever the hero stands by then.
    chainStep(p) {
      const c=p.chain,skill=skillOf(p,c.i);
      if(p.school!==1||this.map.peaceful(p.x,p.y)){p.chain=null;return}
      p.attack=Math.max(p.attack,.2);
      c.next-=dt;
      if(c.next>.001)return;
      c.next+=skill.every;c.left--;
      for(const m of this.enemies) {
        if(m.hp<=0||gap(p,m)>skill.reach||!this.map.visible(p,m)||!c.around&&gap(p,m)>12&&front(p,m,c.angle)<.4)continue;
        this.strike(p,m,c.power,c.i);
      }
      if(c.left<=0)p.chain=null;
    }
    // The army charges on by itself while the hero is free to move.
    hostStep(p,h) {
      const skill=heaven[6],c=Math.cos(h.angle),s=Math.sin(h.angle);
      h.age+=dt;
      const run=army.filter(o=>!o.escort).map(o=>ranAt(o,h.age));
      for(const m of this.enemies) {
        const x=m.x-h.x,y=m.y-h.y,ahead=x*c+y*s,b=bodyOf(m);
        if(m.hp<=0||ahead<-12-b||ahead>skill.reach+b||Math.abs(y*c-x*s)>skill.lane+b||!this.map.visible(h,m))continue;
        const passed=run.filter(r=>r>=ahead-b).length;
        if((h.struck[m.id]||0)>=passed)continue;
        h.struck[m.id]=(h.struck[m.id]||0)+1;this.strike(p,m,h.power,first+6);
      }
      // A little longer than the last soldier needs, so every blow lands.
      if(Math.min(...run)>skill.reach+100)p.hosts=p.hosts.filter(o=>o!==h);
    }
    use(p,i) {
      const skill=skillOf(p,i),flame=p.school===3;
      if(!skill||p.cd[i]>0||p.level<openLevel(p,i)||p.mp<skill.mp||p.attack>.18||p.chain)return false;
      // A battle skill may be the other form of a shared one: cast like it, told as skill `slot`.
      const slot=skill.as??i,rank=i<first?p.ranks[i]:rankOf(p,i);
      if(i>=first) {
        if(!(rank>0))return false;
        // One with a file of its own, see siege/spells.js.
        if(skill.cast)return skill.cast(this,p,i,skill,rank);
        if(slot===i)return this[skill.coat?'mantle':skill.strikes?'tempest':sects[p.school]?'sectSkill':p.school===1||skill.time?'unleash':'palm'](p,i,skill,rank);
      }
      const inReach=this.enemies.filter(m=>!this.map.peaceful(p.x,p.y)&&m.hp>0&&gap(p,m)<=reach(p,i)&&this.map.visible(p,m));
      const target=inReach.find(m=>m.id===p.focus)||nearest(p,inReach);
      const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.face===1?0:Math.PI;
      if(target)p.face=Math.cos(angle)>=0?1:-1;
      p.cd[i]=skill.cd*(1-gift.haste(trained(p,3)));p.mp-=skill.mp;p.attack=.32;p.pending=null;
      const lines=flame&&i===1&&p.ranks[1]===5?fan:[0];
      const s=stats(p);
      const spot=target||{x:p.x+Math.cos(angle)*90,y:p.y+Math.sin(angle)*90};
      this.event('cast',{id:p.id,x:p.x,y:p.y,i:slot,angle,school:p.school,
        ...(flame&&{form:skill.form??p.form}),...((flame||p.school===5)&&{tx:spot.x,ty:spot.y}),...(lines.length>1&&{lines}),
        ...(sects[p.school]&&{sect:sects[p.school].key,k:-1,tx:spot.x,ty:spot.y,reach:reach(p,i)})});
      if(flame&&i===2) {
        for(const ally of this.players)if(!(ally.down>0)&&dist(ally,p)<=skill.reach)ally.blaze=6;
        // The lotus that stays: by level, and in a battle from the inner art's third rank.
        if(p.kit?p.kit.ranks.inner>=3:p.level>=bloom.level) {
          this.lotuses.push({owner:p.id,x:p.x,y:p.y,r:skill.reach,left:bloom.time,harm:{}});
          this.event('lotus',{x:p.x,y:p.y,radius:skill.reach});
        }
      }
      if(i===2 && p.school===2) {
        for(const ally of this.players){
          if(ally.down>0||dist(ally,p)>skill.reach)continue;
          const max=stats(ally).hp;
          ally.hp=Math.min(max,ally.hp+Math.ceil(max*.15));
          this.event('heal',{x:ally.x,y:ally.y});
        }
      }
      const foes=skill.area&&target?this.enemies.filter(m=>m.hp>0&&gap(spot,m)<=skill.area&&this.map.visible(p,m)):inReach;
      for(const m of foes) {
        if(flame&&slot===3&&!skill.area&&target!==m)continue;
        if(i===0&&target!==m) {
          if(p.school!==1&&p.school!==4&&!flame&&!sects[p.school]?.arc)continue;
          const direction=Math.atan2(m.y-p.y,m.x-p.x);
          if(Math.cos(direction-angle)<.25)continue;
        }
        let push=angle;
        if(i===1&&target!==m) {
          // However many lines cross a foe, the cast hits it once.
          const dx=m.x-p.x,dy=m.y-p.y,b=bodyOf(m);
          const line=lines.find(turn=>{
            const a=angle+turn;
            return dx*Math.cos(a)+dy*Math.sin(a)>=-b&&Math.abs(dx*Math.sin(a)-dy*Math.cos(a))<=(flame?34:19)+b;
          });
          if(line===undefined)continue;
          push+=line;
        }
        this.strike(p,m,(i===0?schools[p.school].damage:skill.power)*(1+(rank-1)*.18),i);
        if(!flame||m.hp<=0)continue;
        if(i===1&&!typeOf(m).immune)stride(this.map,m,Math.cos(push)*22,Math.sin(push)*22);
        if(slot===3)Object.assign(m,{sear:4,searBy:skill.sear,burn:4,burnNext:1,burnBy:p.id,burnHarm:Math.round(s.atk*.3)});
      }
      // Hidden fragrance: a basic attack that hits may store a shadow.
      const scent=i===0&&target&&foes.includes(target)&&knows(p,'chance');
      if(scent&&this.random()<scent.skill.chance)this.charge(p,1);
      return true;
    }
    press(p,i) {
      const skill=skillOf(p,i);
      if(!skill)return;
      const level=openLevel(p,i);
      if(p.level<level)return this.event('locked',{level},p.id);
      if(i>=first&&rankOf(p,i)<1)return this.event('unlearned',{},p.id);
      if(p.cd[i]>0)return;
      if(skill.charged&&!(p.shade>0))return this.event('uncharged',{},p.id);
      if(p.mp<skill.mp)return this.event('mana',{},p.id);
      const focus=this.foe(p.focus);
      if((skill.power||skill.effigy)&&focus?.hp>0&&gap(p,focus)>reach(p,i))p.pending=i;
      else if((skill.effigy||skill.strikes||skill.aimed)&&!this.enemies.some(m=>!this.map.peaceful(p.x,p.y)&&m.hp>0&&gap(p,m)<=reach(p,i)&&this.map.visible(p,m)))this.event('aimless',{},p.id);
      // Pressed during a swing: cast as soon as the swing allows it.
      else if(p.attack>.18||p.chain)p.queued=i;
      else this.use(p,i);
    }
    command(p,a) {
      if(!a||!p)return;
      if(this.siege?.locked?.(p)&&['skill','home','auto','target','walk','guide'].includes(a.type))return;
      // Whoever is down can still turn to gear, ranks and keys, and hold a direction to run in.
      if(p.down>0&&!['keys','equip','rank','bind','dev','rename','siege'].includes(a.type))return;
      // A battle hero keeps his discipline and keys, and spends points through the siege.
      if(p.kit&&['school','form','bind','rank'].includes(a.type))return this.event('refused',{why:['Không đổi được khi đang ở trong trận','Not in a battle']},p.id);
      const i=a.i,map=this.map,{npcs,bounds,start}=map;
      const near=id=>{const n=npcs.find(n=>n.id===id);return !!n&&dist(p,n)<=35};
      const routeTo=t=>{p.route=(map.heroWalk??map).path(p,t);p.focus=t.id??null;p.repath=.6};
      switch(a.type) {
        case 'walk':
          if(!Number.isFinite(a.x)||!Number.isFinite(a.y))break;
          stop(p);routeTo({x:clamp(a.x,bounds.left,bounds.right),y:clamp(a.y,bounds.top,bounds.bottom)});break;
        case 'keys':
          if(!Number.isFinite(a.x)||!Number.isFinite(a.y))break;
          if(a.x||a.y){stop(p);p.manual={x:Math.sign(a.x),y:Math.sign(a.y)}}
          else p.manual=null;
          break;
        case 'target': {
          const t=npcs.find(n=>n.id===i)||this.enemies.find(m=>m.id===i&&m.hp>0);
          if(t){stop(p);routeTo(t)}
          break;
        }
        case 'guide': {
          stop(p);
          const t=objective(p,this.enemies,map);
          if(t){p.seeking=true;routeTo(t)}
          break;
        }
        case 'auto': {
          const enabled=!p.auto;
          stop(p);p.auto=enabled;break;
        }
        case 'stop':stop(p);break;
        case 'school':
          if(Number.isInteger(i)&&schools[i]&&(map.free||map.peaceful(p.x,p.y))){if(i!==p.school)this.lapse(p);p.school=i;p.queued=p.pending=p.chain=null;p.hosts=[];p.dragons=[]}
          break;
        case 'form':
          if((i===0||i===1)&&p.school===3&&(map.free||map.peaceful(p.x,p.y)))p.form=i;
          break;
        case 'bind': {
          // Puts skill `i` on a key. If another key has it, the two trade places.
          const binds=[...bindsOf(p)],slot=a.slot;
          if(!castable(p.school,i)||rankOf(p,i)<1||!Number.isInteger(slot)||slot<0||slot>3)break;
          const old=binds.indexOf(i);
          if(old>=0)binds[old]=binds[slot];
          binds[slot]=i;p.binds={...p.binds,[p.school]:binds};
          break;
        }
        case 'skill': {
          // `slot` counts the keys Q, W, E, R; the hero's own layout says which skill it is.
          // A battle hero has a fifth, C.
          const slot=i;
          if(!Number.isInteger(slot)||slot<0||slot>(p.kit?4:3))break;
          this.press(p,bindsOf(p)[slot]);
          break;
        }
        case 'potion':
          if(p.potions>0 && p.potionCD<=0 && p.hp<stats(p).hp) {
            p.potions--;p.potionCD=4;p.hp=Math.min(stats(p).hp,p.hp+Math.round(stats(p).hp*.55));
            this.event('heal',{x:p.x,y:p.y});
          }
          break;
        // A mana potion: its own supply and its own cooldown.
        case 'elixir': {
          const max=stats(p).mp;
          if(p.elixirs>0&&p.elixirCD<=0&&p.mp<max) {
            p.elixirs--;p.elixirCD=4;p.mp=Math.min(max,p.mp+Math.round(max*.55));
            this.event('heal',{x:p.x,y:p.y,mana:true});
          }
          break;
        }
        case 'home':
          if(p.recallCD<=0){stop(p);p.x=start.x;p.y=start.y;p.recallCD=15;this.event('heal',{x:start.x,y:start.y})}
          break;
        case 'buy':
          if(near('herbalist')&&p.coins>=12) {
            const kind=i===1?'elixirs':'potions';
            p[kind]++;p.coins-=12;this.event('buy',{kind},p.id);
          }
          break;
        case 'forge':
          if(Number.isInteger(i)&&p.gear[i]&&near('smith')&&p.gear[i].plus<5&&p.coins>=cost(p.gear[i])) {
            p.coins-=cost(p.gear[i]);p.gear[i].plus++;this.event('forge',{},p.id);
          }
          break;
        case 'equip':
          if(Number.isInteger(i)&&p.bag[i]) {
            const k=p.bag[i].slot;
            [p.gear[k],p.bag[i]]=[p.bag[i],p.gear[k]];
            p.hp=Math.min(stats(p).hp,p.hp);p.mp=Math.min(stats(p).mp,p.mp);
          }
          break;
        case 'sell':
          if(Number.isInteger(i)&&p.bag[i])p.coins+=sale(p.bag.splice(i,1)[0]);
          break;
        case 'rank':
          if(Number.isInteger(i)&&i>=0&&skillOf(p,i)?.level<=p.level&&p.points>0&&rankOf(p,i)<topRank(i)){
            if(i<first)p.ranks[i]++;else if(i<den)p.heaven[i-first]++;else if(i<sworn)p.palms[i-den]++;else if(i<sworn+swords.length)p.swords[i-sworn]++;else p.arts[sects[p.school].key][i-sects[p.school].first]++;
            p.points--;
          }
          break;
        case 'dev':
          // Testing aids, refused unless the game was started in dev mode.
          if(!this.cheats)break;
          // Anything but these five belongs to the training ground, where that is loaded.
          if(!['points','eager','level','max','reset'].includes(a.what)){VK.training?.command(this,p,a);break}
          // His level and points are the battle's: the training ground has `setlevel` and `master`.
          if(p.kit&&a.what!=='eager')break;
          if(a.what==='points')p.points+=5;
          if(a.what==='eager')p.eager=!p.eager;
          if((a.what==='level'||a.what==='max')&&p.level<cap) {
            const gain=Math.min(a.what==='max'?cap:5,cap-p.level);
            p.level+=gain;p.points+=gain;p.xp=0;p.hp=stats(p).hp;p.mp=stats(p).mp;
            this.event('level',{id:p.id,level:p.level,x:p.x,y:p.y,points:gain});
          }
          if(a.what==='reset'){
            p.points+=p.ranks.reduce((n,r)=>n+r-1,0)+[...p.heaven,...p.palms,...p.swords,...Object.values(p.arts).flat()].reduce((n,r)=>n+r,0);
            p.ranks=[1,1,1,1];p.heaven=heaven.map(()=>0);p.palms=palms.map(()=>0);p.swords=swords.map(()=>0);
            // Forgotten skills leave their keys.
            const {1:_,5:__,...others}=p.binds;p.binds=others;
            for(const [school,s] of Object.entries(sects)){p.arts[s.key]=s.skills.map(()=>0);delete p.binds[school]}
            this.lapse(p);
          }
          break;
        case 'siege':this.siege?.command(p,a);break;
        case 'rename':p.name=clean(a.name,16)||p.name;break;
      }
      // Testing aids fill up health, but do not raise the fallen.
      if(p.down>0)p.hp=0;
    }
    playerStep(p) {
      // Dev mode may drop every skill's cooldown. The basic attack keeps its rhythm.
      p.cd=p.cd.map((t,i)=>p.eager&&i?0:Math.max(0,t-dt));
      for(const k of ['attack','rest','hit','potionCD','elixirCD','recallCD','blaze','zeal','march','ward','mendCD','halo','veil','iceCD'])p[k]=Math.max(0,p[k]-dt);
      if(this.siege?.lying(p))return;
      if(p.effigy&&(p.effigy.left-=dt)<=.001)p.effigy=null;
      // Buddha light heals once a second for as long as it lasts.
      if(p.haloNext>0&&(p.haloNext-=dt)<=.001) {
        const max=stats(p).hp;
        p.hp=Math.min(max,p.hp+max*gift.haloMend(p.haloRank));
        p.haloNext=p.halo>.001?1:0;
      }
      for(const a of p.acts)this.actStep(p,a);
      if(p.chain)this.chainStep(p);
      for(const h of p.hosts)this.hostStep(p,h);
      for(const d of p.dragons)this.dragonStep(p,d);
      if(p.coat>0)this.coatStep(p);
      // Light steps: `swayBy` more dodge, and `swayPace` more speed, for so many seconds.
      if(p.sway>0)p.sway=p.sway-dt>.001?p.sway-dt:0;
      // An aegis takes `aegisBy` off every wound for so many seconds.
      if(p.aegis>0)p.aegis=p.aegis-dt>.001?p.aegis-dt:0;
      // The haste charm of a siege; the timer is there only while it lasts.
      if(p.haste&&!((p.haste-=dt)>.001))delete p.haste;
      if(p.spells?.length)for(const a of p.spells)if(arcane[a.i].step(this,p,a))p.spells=p.spells.filter(o=>o!==a);
      const held=this.siege?.locked?.(p);
      if(!held&&p.queued!==null&&p.attack<=.18&&!p.chain){const i=p.queued;p.queued=null;this.use(p,i)}
      const s=stats(p),map=this.map,{npcs}=map,heals=map.heals(p.x,p.y);
      p.mp=p.endless?s.mp:Math.min(s.mp,p.mp+dt*5);
      if(!p.rest||heals)p.hp=Math.min(s.hp,p.hp+dt*s.hp*(heals ? .09 : .02));
      if(held){p.moving=false;return}
      const x=p.x,y=p.y,walk=map.heroWalk??map;
      // Light steps may quicken him too, by `swayPace`.
      const speed=168*dt*(p.sway>0&&p.swayPace?1+p.swayPace:1)*(p.haste?1.4:1);
      if(p.manual) {
        const v=p.manual,scale=speed/Math.hypot(v.x,v.y);
        stride(walk,p,v.x*scale,v.y*scale);
      } else {
        let t=npcs.find(n=>n.id===p.focus)||this.foe(p.focus);
        // Dead, or gone from the list.
        if(t?.hp===0||!t&&p.focus!=null) {
          p.focus=null;t=null;p.route=[];p.pending=null;
        }
        if(!t&&(p.auto||p.seeking)) {
          t=p.seeking?objective(p,this.enemies,map):nearest(p,this.enemies.filter(m=>m.hp>0));
          if(t){p.focus=t.id;p.repath=0}
        }
        p.repath-=dt;
        const range=reach(p,p.pending??0);
        if(t && typeof t.id==='string' && dist(p,t)<28 && map.visible(p,t)) {
          const before=p.quest;
          stop(p);this.progress(p,t.id);
          this.event('talk',{npc:t.id,before},p.id);
        } else if(t && t.kind && t.hp>0 && !map.peaceful(p.x,p.y) && gap(p,t)<range && map.visible(p,t)) {
          p.route=[];
          if((p.auto||p.seeking)&&p.hp<s.hp*.48)this.command(p,{type:'potion'});
          if((p.auto||p.seeking)&&p.mp<s.mp*.25)this.command(p,{type:'elixir'});
          // The skill on Q leads every attack. Training uses all four keys, R first,
          // and renews a buff only when it is about to end.
          const binds=bindsOf(p),spent=i=>i!==null&&(!skillOf(p,i).time||p[skillOf(p,i).state]<1)&&(!skillOf(p,i).wanted||skillOf(p,i).wanted(this,p));
          // A battle hero's skills wait for their keys, or for training: R first, then C, E, W, Q.
          const sequence=p.pending!==null?[p.pending,0]:p.auto||p.seeking?
            [...(p.kit?[3,4,2,1,0].map(k=>binds[k]):[...binds].reverse()).filter(spent),0]:
            p.kit||!skillOf(p,binds[0])?.power?[0]:[binds[0],0];
          for(const i of sequence)if(this.use(p,i))break;
        } else {
          if(t && p.repath<=0){
            p.route=walk.path(p,t);p.repath=.6;
          }
          if(p.route.length){
            follow(walk,p,p.route[0],speed);
            if(dist(p,p.route[0])<.3)p.route.shift();
          }
        }
      }
      // Casting this step must not leave a dent in an endless supply.
      if(p.endless)p.mp=stats(p).mp;
      if(this.loot.length)this.gather(p);
      p.moving=dist(p,{x,y})>.1;
    }
    enemyStep(m) {
      const def=monsters[m.kind],home=m.home,map=this.map;
      if(m.hp<=0) {
        if(m.once)return;
        m.respawn-=dt;
        if(m.respawn<=0)Object.assign(m,home,{hp:topOf(m),aggro:null,cd:0,charge:0,hit:0,moving:false,
          sear:0,burn:0,stun:0,dazed:0,venom:0,venomNext:0,slow:0,mark:0,markWalk:0,markWait:0,held:0,frozen:0});
        return;
      }
      m.hit=Math.max(0,m.hit-dt);m.cd-=dt;
      for(const k of ['sear','stun','dazed','slow','held','frozen'])if(m[k]>0)m[k]=Math.max(0,m[k]-dt);
      if(m.burn>0) {
        m.burn=Math.max(0,m.burn-dt);m.burnNext-=dt;
        if(m.burnNext<=.001) {
          m.burnNext+=1;
          const p=this.players.find(p=>p.id===m.burnBy);
          if(p)this.hurt(p,m,m.burnHarm,false,undefined,'burn');
          if(m.hp<=0)return;
        }
      }
      if(m.venom>0) {
        m.venom=Math.max(0,m.venom-dt);m.venomNext-=dt;
        if(m.venomNext<=.001) {
          m.venomNext+=1;
          const p=this.players.find(p=>p.id===m.venomBy);
          if(p)this.hurt(p,m,m.venomHarm,false,'venom');
          if(m.hp<=0)return;
        }
      }
      // Bone-melting palm: the marked foe is hurt as it moves, however it was moved.
      if(m.mark>0) {
        m.mark=Math.max(0,m.mark-dt);m.markWait=Math.max(0,m.markWait-dt);
        m.markWalk+=Math.hypot(m.x-m.markX,m.y-m.markY);m.markX=m.x;m.markY=m.y;
        if(m.markWalk>=m.markStep&&m.markWait<=.001) {
          m.markWalk=Math.min(m.markStep,m.markWalk-m.markStep);m.markWait=m.markEvery;
          const p=this.players.find(p=>p.id===m.markBy);
          if(p)this.hurt(p,m,m.markHarm,false,'mark');
          if(m.hp<=0)return;
        }
      }
      const behavior=m.behavior??def.behavior,walks=behavior!=='hold';
      // Raiders march to the Hall. Whatever moved one since its last step, stunned or not, it has
      // not passed a standing gate.
      const raider=!!this.siege&&behavior==='march';
      if(raider&&m.road!==undefined)this.siege.hold(m);
      if(m.sieging&&!this.frozen){m.sieging=false;m.at_gate=null}
      if(m.stun>0||m.held>0||m.frozen>0){m.charge=0;m.moving=false;return}
      // A dummy never moves of its own accord or strikes, and takes nobody's side.
      if(behavior==='dummy'){m.aggro=null;m.charge=0;m.moving=false;return}
      // A frozen field holds every foe as it is; its wounds and timers above still run.
      if(this.frozen){m.moving=false;return}
      // They stop when the Hall has fallen.
      if(raider) {
        if(m.road===undefined)this.siege.enlist(m);
        if(this.siege.phase==='lost'){m.charge=0;m.moving=false;return}
        // A boss in the middle of a special move does nothing else.
        if(this.siege.special(m)){m.charge=0;m.moving=false;return}
      }
      // The hidden cannot be seen or chosen, and a foe on their heels loses them.
      // A raider before a standing gate does not reach the far side of it.
      const targets=this.players.filter(p=>!map.peaceful(p.x,p.y)&&!(p.veil>0)&&!(p.down>0)&&dist(p,home)<177&&!(raider&&this.siege.shut(m,p)));
      if(m.aggro!=null&&this.players.some(p=>p.id===m.aggro&&p.veil>0))m.aggro=null;
      const pace=def.speed*(m.slow>0?1-m.slowBy:1)*dt;
      // Whom it may turn on: the runner nobody, the gate breaker only one close by, and a hero who
      // already has a crowd of raiders on him takes no more.
      const mob=raider&&!!def.crowd;
      const heroes=def.heedless?[]:targets.filter(p=>(!def.stubborn||dist(m,p)<def.sight)&&(!mob||this.siege.room(m,p)));
      const target=heroes.find(p=>p.id===m.aggro)||nearest(m,heroes);
      const x=m.x,y=m.y;
      if(m.charge>0) {
        m.charge-=dt;
        if(m.charge<=0){
          const radius=m.burst?def.burst:def.blow??32;
          this.event('strike',{x,y,radius});
          for(const p of targets) {
            // Ice may have burst from an earlier wound and ended the blow.
            if(m.hp<=0||dist(m,p)>radius||!map.visible(m,p))continue;
            this.wound(p,Math.max(2,Math.round(def.atk*(m.growth??1)*(this.siege?.fury(m)??1)*(m.burst?2:1)-stats(p).def)),m);
          }
          // The same blow falls on the soldiers, the general and the towers beside it.
          if(raider&&m.hp>0)this.siege.defense?.struck(m,radius,Math.round(def.atk*(m.growth??1)*this.siege.fury(m)));
        }
      } else {
        let hero=target&&(dist(m,target)<(def.sight??66)||target.id===m.aggro)&&map.visible(m,target)?target:null;
        // A soldier, the general or a tower, if nearer than any hero it is after.
        const prey=raider?this.preyOf(m,hero):null;
        if(prey)hero=null;
        if(mob)this.siege.claim(m,hero?hero.id:null);
        const quarry=prey||hero;
        if(quarry) {
          if(prey){m.prey=prey.id;m.aggro=null}
          else{m.aggro=hero.id;if(m.prey!=null)m.prey=null}
          m.face=quarry.x>x?1:-1;
          if(dist(m,quarry)-(quarry.body||0)>(def.stand??21)){if(walks)follow(map,m,quarry,pace)}
          else if(m.cd<=0){
            m.burst=!!def.burst && (m.hits=(m.hits||0)+1)%3===0;
            m.charge=m.burst?1.05:.4;m.cd=m.burst?2.3:1.4;
          }
        } else if(raider) {
          // A runner that was struck has not left its march.
          const lured=!def.heedless&&(m.aggro!=null||m.prey!=null);
          m.aggro=m.prey=null;
          this.siege.march(m,pace,lured);
        } else {
          m.aggro=null;
          if(walks&&dist(m,home)>1)follow(map,m,home,pace);
          if(this.tick%20===0)m.hp=Math.min(topOf(m),m.hp+2);
        }
      }
      if(raider)this.siege.hold(m);
      m.moving=dist(m,{x,y})>.1;
    }
    // What of the defense raider `m` turns on, in place of `hero` if that one is farther.
    preyOf(m,hero) {
      const def=monsters[m.kind],sight=def.sight??66,{defense}=this.siege;
      if(!defense||def.heedless||!(sight>0))return null;
      const found=defense.prey(m,sight);
      if(!found||!(found.hp>0)||!this.map.visible(m,found))return null;
      return !hero||dist(m,found)-(found.body||0)<dist(m,hero)?found:null;
    }
    step() {
      this.tick++;
      this.stepping=true;
      for(const p of this.players)this.playerStep(p);
      this.siege?.muster();
      for(const m of this.enemies)this.enemyStep(m);
      if(this.lotuses.length)this.lotusStep();
      this.siege?.step();
      this.stepping=false;
      this.sweep();
    }
  }
  Object.assign(VK,{arcane,openLevel,Game,sects,sectOf,poison,skills,schools,embers,forms,reaver,bloom,skillOf,heaven,palms,den,swords,sworn,army,ranAt,gift,cap,rankOf,topRank,castable,bindsOf,monsters,toughen,quests,newHero,save,refit,stats,gearValue,cost,sale,objective,need,nearest,gap,topOf,follow,dt});
})();
