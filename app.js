// app.js — Simulateur StuART WS2812B (sans hardware / sans OSC)
(() => {
  const LS_KEY = "stuart_ws2812b_sim_state_v1";

  const defaultState = {
    hostname: "WS2812B-SIM",
    version: "StuART_WS2812B-0-b16-rbg (SIM)",
    network: { ipIsole: "192.168.4.10", portIsole: 8889, ipControl: "192.168.4.20", portControl: 8888 },
    pix: {
      numPixels: 60, program: 0, upTime: 1000, downTime: 1000,
      programTimeDelay: 20, deltaSelectedPix: 1,
      colorUp: "#ff0000", colorDown: "#0000ff",
      tstrob: 0, strobDuration: 50, strobHoldRatio: 50
    },
    memories: ["mem01.json", "mem02.json", "scene_test.json"],
    slots: {}
  };

  function loadState(){
    try{
      const raw = localStorage.getItem(LS_KEY);
      if(!raw) return structuredClone(defaultState);
      const s = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...s,
        network: { ...defaultState.network, ...(s.network||{}) },
        pix: { ...defaultState.pix, ...(s.pix||{}) }
      };
    }catch(e){
      return structuredClone(defaultState);
    }
  }

  let state = loadState();
  function save(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); }

  function okText(t){ return Promise.resolve(new Response(t||"OK",{status:200})); }
  function okJson(o){ return Promise.resolve(new Response(JSON.stringify(o),{status:200})); }

  async function handle(url){
    const u = new URL(url, location.origin);
    const p = u.pathname;

    if(p==="/getDynamicData") return okJson(state);

    if(p==="/setNumPixels"){ state.pix.numPixels=parseInt(u.searchParams.get("value"))||state.pix.numPixels; save(); return okText(); }
    if(p==="/program"){ state.pix.program=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }
    if(p==="/setColorUp"){ state.pix.colorUp=u.searchParams.get("value"); save(); return okText(); }
    if(p==="/setColorDown"){ state.pix.colorDown=u.searchParams.get("value"); save(); return okText(); }
    if(p==="/setUpTime"){ state.pix.upTime=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }
    if(p==="/setDownTime"){ state.pix.downTime=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }
    if(p==="/setProgramTimeDelay"){ state.pix.programTimeDelay=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }
    if(p==="/setDeltaSelectedPix"){ state.pix.deltaSelectedPix=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }
    if(p==="/setTstrob"){ state.pix.tstrob=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }
    if(p==="/setStrobDuration"){ state.pix.strobDuration=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }
    if(p==="/setStrobHoldRatio"){ state.pix.strobHoldRatio=parseInt(u.searchParams.get("value"))||0; save(); return okText(); }

    if(p==="/recordMemory"){
      const s = u.searchParams.get("slot");
      state.slots[s] = JSON.parse(JSON.stringify(state.pix));
      save(); return okText("RECORDED "+s);
    }
    if(p==="/recallMemory"){
      const s = u.searchParams.get("slot");
      if(state.slots[s]){ state.pix = {...state.pix, ...state.slots[s]}; save(); return okText("RECALLED "+s); }
      return okText("EMPTY");
    }

    if(p==="/deleteMemory"){
      const m = u.searchParams.get("menuMemoryValue");
      state.memories = state.memories.filter(x=>x!==m);
      save(); return okText("DELETED");
    }

    if(p==="/sendNetworkConfig"){
      state.network.ipIsole = u.searchParams.get("ipIsole");
      state.network.portIsole = parseInt(u.searchParams.get("portIsole"));
      state.network.ipControl = u.searchParams.get("ipControl");
      state.network.portControl = parseInt(u.searchParams.get("portControl"));
      save(); return okText();
    }

    if(p==="/setHostname"){ state.hostname=u.searchParams.get("hn"); save(); return okText(); }
    if(p==="/autostart") return okText();
    if(p==="/restartAP") return okText();

    return null;
  }

  const realFetch = window.fetch;
  window.fetch = (url,opts)=> handle(url).then(r=>r||realFetch(url,opts));

  const RX = XMLHttpRequest;
  window.XMLHttpRequest = function(){
    const x = new RX();
    const send = x.send;
    x.send = function(){
      handle(x._url).then(r=>{
        if(!r) return send.apply(x,arguments);
        r.text().then(t=>{
          x.status=200; x.readyState=4; x.responseText=t;
          if(x.onload) x.onload();
        });
      });
    };
    const open = x.open;
    x.open = function(m,u){ x._url=u; return open.apply(x,arguments); };
    return x;
  };

  window.STUART_WS2812B_SIM = {
    getState:()=>JSON.parse(JSON.stringify(state)),
    reset:()=>{ state=JSON.parse(JSON.stringify(defaultState)); save(); location.reload(); }
  };
})();