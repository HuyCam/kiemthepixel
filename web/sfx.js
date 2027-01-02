// Skill and hit sounds for a siege. Dev mode loads this; a production build does not.
// A missing or broken clip is silence. Other heroes can be added beside schools 1, 3, 6 and 9.
(() => {
  const VK=globalThis.VK??={};
  const PACKS={
    1:{
      cast:{0:['basic-1','basic-2','basic-3'],4:['w'],6:['q'],8:['e'],9:['c'],10:['r']},
      hit:['hit-1','hit-2','hit-3'],
      blows:new Set([0,6,8,10])
    },
    3:{
      // E is told as skill 3, form 1; R as 96. Hits use the real skill ids.
      cast:{0:['nhan-basic-1','nhan-basic-2','nhan-basic-3'],1:['nhan-q'],2:['nhan-w'],3:['nhan-e'],38:['nhan-c'],96:['nhan-r']},
      needForm:{3:1},
      hit:['nhan-hit-1','nhan-hit-2','nhan-hit-3'],
      blows:new Set([0,1,2,37,96]),
      wait:{0:()=>.13,1:d=>.08+Math.max(0,d-20)/13*.035,37:()=>.16},
      coat:'nhan-coat',lotus:'nhan-lotus',land:'nhan-land'
    },
    6:{
      cast:{0:['monk-basic-1','monk-basic-2','monk-basic-3'],40:['monk-q'],90:['monk-w'],42:['monk-e'],92:['monk-r'],91:['monk-c']},
      hit:['monk-hit-1','monk-hit-2','monk-hit-3'],
      blows:new Set([0,40]),
      wait:{0:()=>.11},
      lands:{42:'monk-eland',92:'monk-land'}
    },
    9:{
      cast:{0:['venom-basic-1','venom-basic-2','venom-basic-3'],70:['venom-q'],73:['venom-w'],72:['venom-e'],32:['venom-r'],31:['venom-c']},
      hit:['venom-hit-1','venom-hit-2','venom-hit-3'],
      blows:new Set([0,70]),
      wait:{0:()=>.12},
      lands:{72:'venom-eland',32:e=>['venom-r1','venom-r2','venom-r3','venom-r4','venom-r5'][e.n]}
    }
  };
  const MOST=3,SAME=.04;
  VK.heavenSfx={names:['basic-1','basic-2','basic-3','q','w','e','r','c','hit-1','hit-2','hit-3']};
  VK.nhanSfx={names:['basic-1','basic-2','basic-3','q','w','lotus','e','r','land','c','coat','hit-1','hit-2','hit-3']};
  VK.monkSfx={names:['basic-1','basic-2','basic-3','q','w','e','eland','r','land','c','hit-1','hit-2','hit-3']};
  VK.venomSfx={names:['basic-1','basic-2','basic-3','q','w','e','eland','r','r1','r2','r3','r4','r5','c','hit-1','hit-2','hit-3']};

  VK.makeSfx=io=>{
    const buffers={};
    const live=[];
    const pending=[];
    const last={basic:'',hit:''};
    const lastHit={};
    let on=false,allowed=false,coat=null,mute96=false;

    const rnd=()=>io.random?io.random():Math.random();
    const pick=(names,kind)=>{
      const pool=names.length>1?names.filter(n=>n!==last[kind]):names;
      const name=pool[Math.floor(rnd()*pool.length)]||names[0];
      if(names.length>1)last[kind]=name;
      return name;
    };
    const pitch=()=>.97+rnd()*.06;
    const ready=state=>on&&allowed&&state.sound&&state.running;
    let storm=null;
    function stopStorm(fade) {
      if(!storm)return;
      const v=storm;storm=null;
      try{v.stop(fade)}catch{}
      const i=live.indexOf(v);if(i>=0)live.splice(i,1);
    }
    function startStorm() {
      stopStorm();
      const buf=buffers.storm;
      if(!buf)return;
      const voice=io.play(buf,1,false);
      if(!voice)return;
      voice.hit=false;voice.loop=false;voice.name='storm';live.push(voice);
      voice.ended=()=>{const i=live.indexOf(voice);if(i>=0)live.splice(i,1);if(storm===voice)storm=null};
      storm=voice;
    }
    function hush() {
      stopStorm();
      for(const v of live)try{v.stop()}catch{}
      live.length=0;pending.length=0;coat=null;mute96=false;
    }
    function speak(name,hit,loop) {
      const buf=buffers[name];
      if(!buf)return null;
      // Inner arts can recast while a long monk clip still rings; replace it so it cannot stack.
      if(!hit&&(name.startsWith('monk-')||name.startsWith('venom-'))) {
        for(let i=live.length-1;i>=0;i--)if(live[i].name===name) {
          try{live[i].stop()}catch{}
          live.splice(i,1);
        }
      }
      const voice=io.play(buf,loop?1:pitch(),loop);
      if(!voice)return null;
      voice.hit=!!hit;voice.loop=!!loop;voice.name=name;live.push(voice);
      voice.ended=()=>{const i=live.indexOf(voice);if(i>=0)live.splice(i,1);if(coat===voice)coat=null};
      return voice;
    }
    function stopCoat(fade) {
      if(!coat)return;
      const v=coat;coat=null;
      try{v.stop(fade)}catch{}
      if(!fade){const i=live.indexOf(v);if(i>=0)live.splice(i,1)}
    }
    function hearHit(e,state,pack) {
      if(!(e.type==='damage'&&e.foe!==undefined&&!e.player&&!e.ally&&pack.blows.has(e.via)))return false;
      if(e.via===96&&mute96)return false;
      if(!ready(state))return false;
      const t=io.now();
      if(lastHit[e.via]!==undefined&&t-lastHit[e.via]<SAME)return false;
      lastHit[e.via]=t;
      const dist=Math.hypot((e.x??0)-(state.x??0),(e.y??0)-(state.y??0));
      const wait=pack.wait?.[e.via]?.(dist)||0;
      const play=()=>{
        if(live.filter(v=>v.hit).length>=MOST)return;
        speak(pick(pack.hit,'hit'),true);
      };
      if(wait>0)pending.push({at:t+wait,play});
      else play();
      return false;
    }

    return {
      setOn(v){on=!!v;if(!on){stopStorm(.25);hush()}},
      allow(){allowed=true},
      hush,
      put(name,buf){buffers[name]=buf||null},
      tick(state={}) {
        const t=io.now();
        for(let i=pending.length-1;i>=0;i--)if(pending[i].at<=t){pending[i].play();pending.splice(i,1)}
        if(!ready(state)||state.paused||!state.siege||state.school!==3||state.down>0||!(state.coat>0))
          stopCoat(ready(state)&&!state.paused&&state.siege&&state.school===3&&!(state.down>0));
        else if(!coat&&PACKS[3].coat)coat=speak(PACKS[3].coat,false,true);
      },
      hear(e,state) {
        if(!state.siege)return false;
        if(e.type==='summonSound'&&state.school===1){
          if(e.clip==='storm-stop'){if(ready(state))stopStorm(.25);return true}
          if(ready(state)){speak(e.clip,false);if(e.clip==='w')startStorm()}
          return true;
        }
        const pack=PACKS[state.school];
        if(!pack||(e.school!==undefined&&e.school!==state.school))return false;
        if(e.type==='cast'&&e.id===state.id&&pack.cast[e.i]&&(pack.needForm?.[e.i]===undefined||e.form===pack.needForm[e.i])) {
          // The beep stays off for this hero's battle casts, even when the clip is missing.
          if(ready(state))speak(pick(pack.cast[e.i],pack.cast[e.i].length>1?'basic':'cast'),false);
          return true;
        }
        if(pack.lotus&&e.type==='burst') {
          if(ready(state))speak(pack.lotus,false);
          return false;
        }
        if(pack.land&&e.type==='blow'&&e.i===96) {
          mute96=true;
          if(ready(state)&&!(state.down>0))speak(pack.land,false);
          return false;
        }
        if(pack.lands&&e.type==='blow'&&pack.lands[e.i]) {
          const clip=typeof pack.lands[e.i]==='function'?pack.lands[e.i](e):pack.lands[e.i];
          if(clip&&ready(state)&&!(state.down>0))speak(clip,false);
          return false;
        }
        hearHit(e,state,pack);
        if(e.type==='death'||e.type==='lost'||e.type==='won'){stopStorm(.25);hush()}
        return false;
      }
    };
  };

  function boot(urls,key) {
    const raw={},sfx=VK.sfx??VK.makeSfx({
      now:()=>performance.now()/1000,
      random:Math.random,
      play(buf,rate,loop) {
        const audio=VK.sfxAudio;
        if(!audio||audio.state!=='running')return null;
        const src=audio.createBufferSource(),gain=audio.createGain();
        src.buffer=buf;src.playbackRate.value=rate;src.loop=!!loop;
        src.connect(gain);gain.connect(audio.destination);
        gain.gain.value=1;
        if(loop) {
          const t=audio.currentTime;
          gain.gain.setValueAtTime(0,t);
          gain.gain.linearRampToValueAtTime(1,t+.3);
        }
        src.start();
        const voice={stop(fade){
          if(fade){
            const t=audio.currentTime,wait=typeof fade==='number'?fade:.5;
            try{
              gain.gain.cancelScheduledValues(t);
              gain.gain.setValueAtTime(gain.gain.value,t);
              gain.gain.linearRampToValueAtTime(0,t+wait);
              src.stop(t+wait);
              return;
            }catch{}
          }
          try{src.stop()}catch{}
        }};
        src.onended=()=>voice.ended?.();
        return voice;
      }
    });
    let ctx=null;const decoded=new Set();
    const names=Object.keys(urls);
    async function decode() {
      if(!ctx)return;
      for(const name of names) {
        if(!raw[name]||decoded.has(name))continue;
        decoded.add(name);
        try{sfx.put(name,await ctx.decodeAudioData(raw[name].slice(0)))}
        catch{sfx.put(name,null)}
      }
    }
    const unlock=sfx.unlock;
    sfx.unlock=async audio=>{ctx=audio;VK.sfxAudio=audio;if(unlock)await unlock(audio);await decode()};
    sfx.load=async()=>{
      await Promise.all(names.map(async name=>{
        try{const res=await fetch(urls[name]);if(res.ok)raw[name]=await res.arrayBuffer()}catch{}
      }));
      await decode();
    };
    VK.sfx=sfx;
    sfx.load();
    return sfx;
  }

  VK.bootHeavenSfx=urls=>boot(urls);
  VK.bootNhanSfx=urls=>{
    const mapped=Object.fromEntries(Object.entries(urls).map(([n,u])=>['nhan-'+n,u]));
    if(!VK.sfx)VK.bootHeavenSfx({});
    const sfx=VK.sfx,raw={};let ctx=null;const decoded=new Set();
    const decode=async()=>{
      const audio=VK.sfxAudio;if(!audio)return;
      ctx=audio;
      for(const name of Object.keys(mapped)) {
        if(!raw[name]||decoded.has(name))continue;
        decoded.add(name);
        try{sfx.put(name,await ctx.decodeAudioData(raw[name].slice(0)))}
        catch{sfx.put(name,null)}
      }
    };
    const unlock=sfx.unlock,load=sfx.load;
    sfx.unlock=async audio=>{await unlock?.(audio);await decode()};
    sfx.load=async()=>{
      await load?.();
      await Promise.all(Object.entries(mapped).map(async([name,url])=>{
        try{const res=await fetch(url);if(res.ok)raw[name]=await res.arrayBuffer()}catch{}
      }));
      await decode();
    };
    sfx.load();
  };
  VK.bootMonkSfx=urls=>{
    const mapped=Object.fromEntries(Object.entries(urls).map(([n,u])=>['monk-'+n,u]));
    if(!VK.sfx)VK.bootHeavenSfx({});
    const sfx=VK.sfx,raw={};let ctx=null;const decoded=new Set();
    const decode=async()=>{
      const audio=VK.sfxAudio;if(!audio)return;
      ctx=audio;
      for(const name of Object.keys(mapped)) {
        if(!raw[name]||decoded.has(name))continue;
        decoded.add(name);
        try{sfx.put(name,await ctx.decodeAudioData(raw[name].slice(0)))}
        catch{sfx.put(name,null)}
      }
    };
    const unlock=sfx.unlock,load=sfx.load;
    sfx.unlock=async audio=>{await unlock?.(audio);await decode()};
    sfx.load=async()=>{
      await load?.();
      await Promise.all(Object.entries(mapped).map(async([name,url])=>{
        try{const res=await fetch(url);if(res.ok)raw[name]=await res.arrayBuffer()}catch{}
      }));
      await decode();
    };
    sfx.load();
  };
  VK.bootVenomSfx=urls=>{
    const mapped=Object.fromEntries(Object.entries(urls).map(([n,u])=>['venom-'+n,u]));
    if(!VK.sfx)VK.bootHeavenSfx({});
    const sfx=VK.sfx,raw={};let ctx=null;const decoded=new Set();
    const decode=async()=>{
      const audio=VK.sfxAudio;if(!audio)return;
      ctx=audio;
      for(const name of Object.keys(mapped)) {
        if(!raw[name]||decoded.has(name))continue;
        decoded.add(name);
        try{sfx.put(name,await ctx.decodeAudioData(raw[name].slice(0)))}
        catch{sfx.put(name,null)}
      }
    };
    const unlock=sfx.unlock,load=sfx.load;
    sfx.unlock=async audio=>{await unlock?.(audio);await decode()};
    sfx.load=async()=>{
      await load?.();
      await Promise.all(Object.entries(mapped).map(async([name,url])=>{
        try{const res=await fetch(url);if(res.ok)raw[name]=await res.arrayBuffer()}catch{}
      }));
      await decode();
    };
    sfx.load();
  };
})();
