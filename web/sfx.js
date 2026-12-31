// Skill and hit sounds for a siege. Dev mode loads this; a production build does not.
// A missing or broken clip is silence. Other heroes can be added beside school 1.
(() => {
  const VK=globalThis.VK??={};
  const PACKS={
    1:{
      cast:{0:['basic-1','basic-2','basic-3'],4:['w'],6:['q'],8:['e'],9:['c'],10:['r']},
      hit:['hit-1','hit-2','hit-3'],
      blows:new Set([0,6,8,10])
    }
  };
  const MOST=3,SAME=.04;
  VK.heavenSfx={names:['basic-1','basic-2','basic-3','q','w','e','r','c','hit-1','hit-2','hit-3']};

  VK.makeSfx=io=>{
    const buffers={};
    const live=[];
    const last={basic:'',hit:''};
    const lastHit={};
    let on=false,allowed=false;

    const rnd=()=>io.random?io.random():Math.random();
    const pick=(names,kind)=>{
      const pool=names.length>1?names.filter(n=>n!==last[kind]):names;
      const name=pool[Math.floor(rnd()*pool.length)]||names[0];
      if(names.length>1)last[kind]=name;
      return name;
    };
    const pitch=()=>.97+rnd()*.06;
    function hush() {
      for(const v of live)try{v.stop()}catch{}
      live.length=0;
    }
    function speak(name,hit) {
      const buf=buffers[name];
      if(!buf)return;
      const voice=io.play(buf,pitch());
      if(!voice)return;
      voice.hit=!!hit;live.push(voice);
      voice.ended=()=>{const i=live.indexOf(voice);if(i>=0)live.splice(i,1)};
    }

    return {
      setOn(v){on=!!v;if(!on)hush()},
      allow(){allowed=true},
      hush,
      put(name,buf){buffers[name]=buf||null},
      hear(e,state) {
        if(!state.siege)return false;
        const pack=PACKS[state.school];
        if(!pack||(e.school!==undefined&&e.school!==state.school))return false;
        if(e.type==='cast'&&e.id===state.id&&pack.cast[e.i]) {
          // The beep stays off for this hero's battle casts, even when the clip is missing.
          if(on&&allowed&&state.sound&&state.running)speak(pick(pack.cast[e.i],pack.cast[e.i].length>1?'basic':'cast'),false);
          return true;
        }
        if(e.type==='damage'&&e.foe!==undefined&&!e.player&&!e.ally&&pack.blows.has(e.via)) {
          if(!(on&&allowed&&state.sound&&state.running))return false;
          const t=io.now();
          if(lastHit[e.via]!==undefined&&t-lastHit[e.via]<SAME)return false;
          lastHit[e.via]=t;
          if(live.filter(v=>v.hit).length>=MOST)return false;
          speak(pick(pack.hit,'hit'),true);
        }
        if(e.type==='death'||e.type==='lost'||e.type==='won')hush();
        return false;
      }
    };
  };

  VK.bootHeavenSfx=urls=>{
    const raw={},sfx=VK.makeSfx({
      now:()=>performance.now()/1000,
      random:Math.random,
      play(buf,rate) {
        const audio=VK.sfxAudio;
        if(!audio||audio.state!=='running')return null;
        const src=audio.createBufferSource(),gain=audio.createGain();
        src.buffer=buf;src.playbackRate.value=rate;
        src.connect(gain);gain.connect(audio.destination);src.start();
        const voice={stop(){try{src.stop()}catch{}}};
        src.onended=()=>voice.ended?.();
        return voice;
      }
    });
    let ctx=null;const decoded=new Set();
    async function decode() {
      if(!ctx)return;
      for(const name of VK.heavenSfx.names) {
        if(!raw[name]||decoded.has(name))continue;
        decoded.add(name);
        try{sfx.put(name,await ctx.decodeAudioData(raw[name].slice(0)))}
        catch{sfx.put(name,null)}
      }
    }
    sfx.unlock=async audio=>{ctx=audio;VK.sfxAudio=audio;await decode()};
    sfx.load=async()=>{
      await Promise.all(VK.heavenSfx.names.map(async name=>{
        try{const res=await fetch(urls[name]);if(res.ok)raw[name]=await res.arrayBuffer()}catch{}
      }));
      await decode();
    };
    VK.sfx=sfx;
    sfx.load();
  };
})();
