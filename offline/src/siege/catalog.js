// Everything that can be spawned, in one list: the training panel is built from it. What is
// named in the design but not built yet is here with `ready:false` and the phase that adds it.
(() => {
  const catalogTabs=[
    ['items','Vật phẩm','Items'],['raiders','Giặc cỏ','Raiders'],['elites','Tinh anh','Elites'],['bosses','Đầu lĩnh','Bosses'],
    ['squads','Đội quân','Squads'],['troops','Lính lẻ','Troops'],['generals','Võ tướng','Generals'],
    ['structures','Công trình','Structures'],['waves','Đợt giặc','Waves'],['dummies','Hình nhân','Dummies']
  ].map(([id,vi,en])=>({id,name:[vi,en]}));
  const catalog=[];
  const add=(id,tab,vi,en,phase,more={})=>catalog.push({id,tab,name:[vi,en],phase,ready:false,...more});
  const now=(id,tab,vi,en,more)=>add(id,tab,vi,en,1,{ready:true,...more});

  now('weapon','items','Vũ khí','Weapon',{item:{slot:0},icon:'item0'});
  now('robe','items','Áo','Robe',{item:{slot:1},icon:'item1'});
  now('charm','items','Ngọc','Charm',{item:{slot:2},icon:'item2'});
  now('potion','items','Bình đỏ','Red potion',{item:{give:'potions',n:1},icon:'potion'});
  now('elixir','items','Bình xanh','Blue potion',{item:{give:'elixirs',n:1},icon:'elixir'});
  now('coins','items','Tiền xu (100)','Coins (100)',{item:{give:'coins',n:100},icon:'coin'});
  // Goes straight into the common purse, nothing lies on the ground.
  add('silver','items','Bạc (1000)','Silver (1000)',4,{ready:true,silver:1000,icon:'coin'});
  for(const [id,vi,en] of [['mine','Địa Lôi','Mine'],['fire-powder','Hỏa Dược','Fire powder'],['ice-charm','Băng Phù','Ice charm'],
    ['thunder-charm','Lôi Phù','Thunder charm'],['repair-order','Tu Thành Lệnh','Repair order'],['reinforce-order','Viện Binh Lệnh','Reinforcement order'],
    ['return-charm','Hồi Thành Phù','Return charm'],['haste-charm','Thần Tốc Phù','Haste charm']])add(id,'items',vi,en,6);

  now('fox','raiders','Hồ Ly','Mist fox',{kind:'fox'});
  now('rogue','raiders','Hắc Y','Brigand',{kind:'rogue'});
  add('bandit','raiders','Sơn Tặc','Bandit',2,{ready:true,kind:'bandit'});
  for(const [id,vi,en,kind] of [['runner','Phi Tặc','Runner','runner'],['shield-guard','Thuẫn Tặc','Shield guard'],['archer-raider','Cung Tặc','Archer'],
    ['breaker','Phá Thành Binh','Gate breaker','breaker'],['drummer','Chiến Cổ Binh','Drummer']])add(id,'raiders',vi,en,3,kind&&{ready:true,kind});

  add('war-general','elites','Phản Tướng','War general',5,{ready:true,kind:'war-general'});
  for(const [id,vi,en] of [['assassin','Sát Thủ','Assassin'],['poison-master','Độc Sư','Poison master'],['dark-monk','Tà Tăng','Dark monk'],
    ['sorcerer','Tà Pháp Sư','Sorcerer'],['demon-healer','Tà Y','Demonic healer']])add(id,'elites',vi,en,7);

  now('oni-king','bosses','Quỷ Vương','Oni King',{kind:'boss'});
  [['overlord','Thiết Giáp Bá Vương','Ironclad Overlord'],['patriarch','Huyết Ma Lão Tổ','Blood Patriarch'],
    ['sword-demon','Độc Cô Kiếm Ma','Sword Demon'],['nine-tails','Cửu Vĩ Yêu Hồ','Nine-Tailed Fox'],
    ['black-dragon','Hắc Long Vương','Black Dragon King'],['demon-emperor','Vô Thiên Ma Đế','Demon Emperor'],
    ['puppet-master','Thiên Cơ Khôi Lỗi Sư','Puppet Master'],['bell-tyrant','Kim Chung Cuồng Tăng','Bell Tyrant'],
    ['frost-weaver','Hàn Băng Tiên Tử','Frost Weaver'],['scorpion-queen','Độc Hạt Nữ Vương','Scorpion Queen'],
    ['moon-archer','Xạ Nhật Thần Quân','Moon Archer'],['ash-phoenix','Bất Tử Hỏa Phượng','Ash Phoenix']
  ].forEach(([id,vi,en],i)=>add(id,'bosses',vi,en,i?i<6?8:9:5,!i&&{ready:true,kind:id}));

  for(const [id,vi,en,phase,one,oneEn] of [['infantry','Bộ Binh','Infantry',4],['shields','Thuẫn Binh','Shields',6],['spears','Thương Binh','Spears',6],
    ['archers','Cung Binh','Archers',4],['crossbows','Nỏ Binh','Crossbows',6],['cavalry','Kỵ Binh','Cavalry',6],['healers','Y Binh','Healers',6]]) {
    // `defense`: what is built of it, see `arsenal`. Single soldiers come later than the squads.
    add('squad-'+id,'squads',vi,en,phase,phase===4&&{ready:true,defense:'squad-'+id});
    add('soldier-'+id,'troops',vi+' (1 lính)',en+' (single)',6);
  }

  add('trieu-phong','generals','Triệu Phong','Trieu Phong',4,{ready:true,defense:'trieu-phong'});
  for(const [id,name] of [['thiet-son','Thiết Sơn'],['han-tuyet','Hàn Tuyết'],['xich-viem','Xích Viêm'],['than-tien','Thần Tiễn'],
    ['bach-lien','Bạch Liên'],['loi-chan','Lôi Chấn']])add(id,'generals',name,name.normalize('NFD').replace(/\p{M}/gu,''),6);

  // `fixed`: part of the map, never placed by hand.
  add('clan-hall','structures','Đại Đường','Clan Hall',2,{fixed:true});
  add('entry-gate','structures','Cổng giặc','Entry gate',2,{fixed:true});
  add('wood-gate','structures','Mộc Rào','Wooden gate',4,{ready:true,defense:'wood-gate'});
  add('arrow-tower','structures','Tiễn Tháp','Arrow tower',4,{ready:true,defense:'arrow-tower'});
  for(const [id,vi,en] of [['iron-gate','Thiết Môn','Iron gate'],['vajra-gate','Kim Cang Môn','Reinforced gate'],['fire-tower','Hỏa Tháp','Fire tower'],
    ['frost-tower','Hàn Băng Tháp','Frost tower'],['watchtower','Vọng Lâu','Watchtower']])add(id,'structures',vi,en,6);

  for(let w=1;w<=10;w++)add('stage1-wave'+w,'waves','Màn 1 · đợt '+w,'Stage 1 · wave '+w,5);
  for(let s=2;s<=12;s++)add('stage'+s+'-waves','waves','Màn '+s+' · các đợt','Stage '+s+' · waves',s<7?8:9);
  for(const [id,vi,en] of [['human-wave','Biển người','Human wave'],['lightning-raid','Đột kích chớp nhoáng','Lightning raid'],['iron-wall','Tường sắt','Iron wall'],
    ['siege','Công thành','Siege'],['ambush','Phục kích','Ambush'],['grand-invasion','Đại xâm lăng','Grand invasion']])add(id,'waves',vi,en,7);

  // `group` is one formation of several dummies; a spawn count places that many of them.
  now('dummy','dummies','Một hình nhân','One dummy',{kind:'dummy'});
  now('dummy-line','dummies','Hàng hình nhân','Line of dummies',{kind:'dummy',group:{shape:'line',n:5,gap:30}});
  now('dummy-ring','dummies','Vòng tám hình nhân','Ring of eight',{kind:'dummy',group:{shape:'circle',n:8,radius:55}});
  now('dummy-pack','dummies','Cụm 20 hình nhân','Tight group of 20',{kind:'dummy',group:{shape:'point',n:20,gap:13}});

  Object.assign(VK,{catalog,catalogTabs});
})();
