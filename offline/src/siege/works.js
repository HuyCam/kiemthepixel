// Better gates and the other towers. Dev only, loaded after defense.js.
(() => {
  const {arm,defenseLandings:landings}=VK,{away,dummy}=VK.defenseTools;
  // A fire pot and an ice shard reach every raider this near to where they come down.
  const SPLASH=45,BURN={harm:10,time:3},ICE={by:.4,time:2};

  // Gates of one family by `tier`: a higher one may go up over a standing lower one, see defense.js.
  arm('iron-gate',{cls:'gate',price:300,name:['Thiết Môn','Iron gate'],family:'wood-gate',tier:2,hp:12000,guard:.2,
    purpose:['Cổng bọc sắt, chắc gấp nhiều lần mộc rào.','An iron-bound gate, far tougher than the wooden one.']});
  arm('vajra-gate',{cls:'gate',price:800,name:['Kim Cang Môn','Reinforced gate'],family:'wood-gate',tier:3,hp:25000,guard:.3,
    purpose:['Cổng đồng chân đá, chắc nhất trong các loại cổng.','A bronze gate on stone feet, the strongest of all.']});
  arm('fire-tower',{cls:'tower',price:600,name:['Hỏa Tháp','Fire tower'],hp:1200,atk:40,range:170,every:2,body:12,land:'firepot',
    purpose:['Ném hũ lửa, đốt cả đám giặc đứng gần nhau.','Throws fire pots that set bunched raiders alight.']});
  arm('frost-tower',{cls:'tower',price:600,name:['Hàn Băng Tháp','Frost tower'],hp:1200,atk:15,range:170,every:1.5,body:12,land:'icebreak',
    purpose:['Bắn băng làm chậm cả đám giặc.','Shoots ice that slows a whole knot of raiders.']});
  arm('watchtower',{cls:'tower',price:200,name:['Vọng Lâu','Watchtower'],hp:900,body:12,lookout:{radius:220,more:1.25},
    purpose:['Không bắn, nhưng giúp tháp và lính ở gần bắn xa hơn.','Does not shoot; towers and soldiers nearby reach farther.']});

  // What both do where they come down, also when the raider they were thrown at has fallen.
  const splash=(land,via,after)=>landings[land]=(defense,s)=>{
    const at={x:s.tx,y:s.ty},{game,siege}=defense;
    for(const m of game.enemies) {
      if(!(m.hp>0)||dummy(m)||away(at,m)>SPLASH)continue;
      siege.smite(m,s.amount,via,s.by);
      if(m.hp>0)after(defense,m);
    }
    game.event(land,{x:at.x,y:at.y,radius:SPLASH});
  };
  splash('firepot','fire',(defense,m)=>defense.scorch(m,BURN.harm,BURN.time));
  splash('icebreak','tower',(defense,m)=>defense.chill(m,ICE.by,ICE.time));
})();
