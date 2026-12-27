/* Shared game window: embeds a game by URL (or a bundled local build) in an iframe on a letterboxed 16:9 stage with a fullscreen button.
   Direct iframe first (allow="fullscreen; pointer-lock; autoplay; gamepad"); if the site forbids framing (X-Frame-Options / CSP frame-ancestors)
   it loads through the Scramjet proxy (proxy-frame.html). The Direct/Proxy button (bottom-left on hover) switches by hand.
   A game with a file is downloaded first (js/games.js shows the download page and then starts it from this browser's storage).
   GameWin.register({id,name,url|file,w,h,hint,alias}) */
(function(){
const GW=window.GameWin={games:{}};
const ALLOW="fullscreen; pointer-lock; autoplay; gamepad";
/* ---- performance ----
   Render scale: the game is laid out smaller and scaled up with CSS, so it draws fewer pixels (big win on low-end GPUs).
   Off (Native) by default; pick Balanced/Performance in View if a game runs slowly. */
const lowEnd=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
GW.scale=()=>Store.get("gwScale",1); /* Native by default: some games (Melon Sandbox) lay out wrongly when scaled */
GW.scaleFor=g=>g&&g.noscale?1:GW.scale();
GW.setScale=v=>{Store.set("gwScale",v);WM.wins.forEach(w=>{if(w.gw&&w.gw.applyScale)w.gw.applyScale();});};
const isGame=w=>w&&w.gw&&w.def&&w.def.cls==="gamewin";
/* Game mode: while a game is the front window, switch off the expensive blur/animations on everything else. */
function perfSync(){
  let front=null;WM.wins.forEach(w=>{if(isGame(w)&&!w.minimized&&WM.focused===w)front=w;});
  document.documentElement.classList.toggle("gaming",!!front);
  WM.wins.forEach(w=>{if(!isGame(w))return;
    if(w.minimized&&!w.gw._fl){w.gw._fl=1;flushSave(w);}if(!w.minimized)w.gw._fl=0;
    if(w.gw.frame)w.gw.frame.style.visibility=w.minimized?"hidden":""; /* hidden iframes stop rendering */
    if(w.gw.frame)w.gw.frame.style.display=w.minimized?"none":"";
    if(!w.minimized&&w.gw.suspended)w.gw.reload();});
}
/* games that expose __flushSave (ULTRAKILL) get their save written out before we hide, unload or close them */
function flushSave(w){try{const f=w.gw&&w.gw.frame&&w.gw.frame.contentWindow;if(f&&f.__flushSave)return f.__flushSave();}catch(e){}return Promise.resolve();}
GW.flushSave=flushSave;
function suspendOthers(except){
  WM.wins.forEach(w=>{if(w!==except&&isGame(w)&&w.minimized&&!w.gw.suspended)w.gw.suspend();});
}
setTimeout(()=>{if(window.WM){WM.on("focus",perfSync);WM.on("change",perfSync);}},0);
GW.register=function(g){
  GW.games[g.id]=g;
  const GW_W=g.w||1000,GW_CT=28; /* classic macOS look: 28px title bar, the game fills the whole window (16:9 content, so no black bars) */
  WM.register({id:g.id,name:g.name,w:GW_W,h:Math.round(GW_W*9/16)+GW_CT,aspect:16/9,chromeTop:GW_CT,freeTile:true,greenFull:true,cls:"gamewin",cat:"Games",
  menus:(w,base)=>({__order:["File","View","Window","Help"],
    File:[{label:"Close Window",fn:()=>WM.close(w),key:"\u2318W"},...(g.file?["-",...Games.menu(g.id,w)]:[])],
    View:[{label:w&&w.fullscreen?"Exit Full Screen":"Enter Full Screen",fn:()=>w.gw&&w.gw.toggleFullscreen(),key:"\u2303\u2318F"},"-",
      ...[["Native resolution",1],["Balanced (75%)",.75],["Performance (50%)",.5]].map(([l,v])=>({label:(Math.abs(GW.scale()-v)<.01?"\u2713 ":"    ")+l,fn:()=>GW.setScale(v)})),"-",
      {label:"Reload "+g.name,fn:()=>w.gw&&w.gw.reload&&w.gw.reload()}]}),
  mount(w){if(g.file)Games.gate(w,g.id,()=>play(w));else play(w);}});
  function play(w){
    w.body.style.cssText="flex-direction:column;background:#000;position:relative;overflow:hidden";
    const hint=h("div",{class:"doom-hint"},g.hint||"Click to play \u00B7 Esc releases the mouse");
    const fs=h("button",{class:"sr-fs",title:"Fullscreen",onclick:()=>toggleFs()},"\u26F6");
    const mode=h("button",{class:"sr-mode",title:"Switch between loading the site directly and through the proxy",style:g.file?"display:none":"",onclick:()=>{const nm=w.gw.mode==="direct"?"proxy":"direct";Store.set("gwMode",nm);load(nm);}},"");
    const miss=h("div",{class:"sr-missing",style:"display:none"},h("b",null,g.name+" is not installed"),h("span",null,"Put the web build in "+String(g.file||"").replace(/[^/]*$/,"")+" ("+String(g.file||"").split("/").pop()+")."));
    const stage=h("div",{class:"sr-stage"},hint,fs,mode,miss);w.body.append(stage);
    let fr=null;
    const fit=()=>{if(!fr)return;const k=GW.scaleFor(g),p=(100/k)+"%";fr.style.width=p;fr.style.height=p;fr.style.transformOrigin="0 0";fr.style.transform=k<1?"scale("+k+")":"";}; /* the game fills the whole window, whatever its shape (half-screen, full screen, resized) */
    new ResizeObserver(fit).observe(stage);
    function toggleFs(){WM.fullscreen(w);}
    w.gw={mode:"",frame:null,reason:"",installed:()=>!g.file||ok,toggleFullscreen:toggleFs,game:g};
    w.gw.reload=()=>{w.gw.suspended=false;sus.style.display="none";load(w.gw.mode||"direct");};
    w.gw.applyScale=fit;
    /* free the iframe (and its GPU/JS memory) of a minimized game when another game opens; it reloads when restored */
    const sus=h("div",{class:"sr-missing",style:"display:none;cursor:pointer",onclick:()=>w.gw.reload()},h("b",null,g.name+" was paused"),h("span",null,"Unloaded to save memory while minimized. Click to resume."));
    stage.append(sus);
    w.gw.suspend=async()=>{await flushSave(w);w.gw.suspended=true;if(fr){try{fr.src="about:blank";}catch(e){}fr.remove();fr=null;w.gw.frame=null;}sus.style.display="flex";};
    suspendOthers(w);
    if(g.alias)w[g.alias]=w.gw;
    let ok=!g.file,ct='';
    async function frameable(){try{const r=await fetch(g.url,{cache:"no-store"});const xf=(r.headers.get("x-frame-options")||"").toLowerCase(),csp=r.headers.get("content-security-policy")||"";
      if(xf&&xf!=="allowall")return "X-Frame-Options: "+xf;if(/frame-ancestors/i.test(csp)&&!/frame-ancestors[^;]*\*/i.test(csp))return "CSP "+(csp.match(/frame-ancestors[^;]*/i)||[""])[0];}catch(e){}return "";}
    async function load(m){
      if(fr){fr.remove();fr=null;}let src=(g.remote&&g.url===g.remote)?g.remote:(g.file||g.url);
      if(m==="proxy"&&!g.file){try{await SafariProxy.check();}catch(e){}
        if(SafariProxy.state&&SafariProxy.state.ok)src=(SafariProxy.state.base||location.origin)+"/"+(SafariProxy.state.frame||"proxy-frame.html")+"?url="+encodeURIComponent(g.url)+"#game";
        else{m="direct";w.gw.reason="proxy server not available, loading directly";}}
      fr=h("iframe",{class:"sr-frame",title:g.name,tabindex:"0",allow:ALLOW,referrerpolicy:"no-referrer",src});
      stage.prepend(fr);w.gw.frame=fr;w.gw.mode=m;mode.textContent=m==="direct"?"Direct":"Proxy";fit();
    }
    /* g.remote: a server that has the build (e.g. when this copy is a static site with no /melon-sandbox route) */
    const useRemote=()=>{if(!g.remote){miss.style.display="flex";return;}ok=true;g.url=g.remote;load("direct");};
    const rec=(Store.get("games",{})[g.id])||{};
    if(g.file&&!rec.http&&!rec.stream){ok=true;load("direct");}
    else if(g.file)fetch(g.file,{method:"HEAD",cache:"no-store"}).then(r=>{ct=r.headers.get("content-type")||"";ok=r.ok&&!/json/.test(ct);if(ok)load("direct");else useRemote();}).catch(useRemote);
    else frameable().then(why=>{w.gw.reason=why;load(why?"proxy":(Store.get("gwMode","direct")==="proxy"?"proxy":"direct"));});
    stage.addEventListener("mousedown",()=>{try{fr&&fr.focus();}catch(e){}hint.classList.add("hide");});
    w.onclose=()=>{flushSave(w).then(()=>{try{if(fr)fr.src="about:blank";}catch(e){}});setTimeout(perfSync,200);};
  }
};
})();
