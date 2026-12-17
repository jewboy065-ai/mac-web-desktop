/* Shared game window: embeds a game by URL (or a bundled local build) in an iframe on a letterboxed 16:9 stage with a fullscreen button.
   Direct iframe first (allow="fullscreen; pointer-lock; autoplay; gamepad"); if the site forbids framing (X-Frame-Options / CSP frame-ancestors)
   it loads through the Scramjet proxy (proxy-frame.html). The Direct/Proxy button (bottom-left on hover) switches by hand.
   GameWin.register({id,name,url|file,w,h,hint,alias}) */
(function(){
const GW=window.GameWin={games:{}};
const ALLOW="fullscreen; pointer-lock; autoplay; gamepad";
GW.register=function(g){
  GW.games[g.id]=g;
  const GW_W=g.w||1000,GW_CT=28; /* classic macOS look: 28px title bar, the game fills the whole window (16:9 content, so no black bars) */
  WM.register({id:g.id,name:g.name,w:GW_W,h:Math.round(GW_W*9/16)+GW_CT,aspect:16/9,chromeTop:GW_CT,cls:"gamewin",cat:"Games",
  menus:(w,base)=>({__order:["File","View","Window","Help"],
    File:[{label:"Close Window",fn:()=>WM.close(w),key:"\u2318W"}],
    View:[{label:document.fullscreenElement?"Exit Full Screen":"Enter Full Screen",fn:()=>w.gw&&w.gw.toggleFullscreen(),key:"\u2303\u2318F"},"-",{label:"Reload "+g.name,fn:()=>w.gw&&w.gw.reload&&w.gw.reload()}]}),
  mount(w){
    w.body.style.cssText="flex-direction:column;background:#000;position:relative;overflow:hidden";
    const hint=h("div",{class:"doom-hint"},g.hint||"Click to play \u00B7 Esc releases the mouse");
    const fs=h("button",{class:"sr-fs",title:"Fullscreen",onclick:()=>toggleFs()},"\u26F6");
    const mode=h("button",{class:"sr-mode",title:"Switch between loading the site directly and through the proxy",style:g.file?"display:none":"",onclick:()=>{const nm=w.gw.mode==="direct"?"proxy":"direct";Store.set("gwMode",nm);load(nm);}},"");
    const miss=h("div",{class:"sr-missing",style:"display:none"},h("b",null,g.name+" is not installed"),h("span",null,"Put the web build in "+String(g.file||"").replace(/[^/]*$/,"")+" ("+String(g.file||"").split("/").pop()+")."));
    const stage=h("div",{class:"sr-stage"},hint,fs,mode,miss);w.body.append(stage);
    let fr=null;
    const fit=()=>{if(!fr)return;const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;const k=Math.min(W/16,H/9);fr.style.width=Math.floor(16*k)+"px";fr.style.height=Math.floor(9*k)+"px";};
    new ResizeObserver(fit).observe(stage);
    function toggleFs(){if(document.fullscreenElement){document.exitFullscreen();return;}(stage.requestFullscreen||stage.webkitRequestFullscreen).call(stage);}
    w.gw={mode:"",frame:null,reason:"",installed:()=>!g.file||ok,toggleFullscreen:toggleFs,game:g};
    w.gw.reload=()=>load(w.gw.mode||"direct");
    if(g.alias)w[g.alias]=w.gw;
    let ok=!g.file;
    async function frameable(){try{const r=await fetch(g.url,{cache:"no-store"});const xf=(r.headers.get("x-frame-options")||"").toLowerCase(),csp=r.headers.get("content-security-policy")||"";
      if(xf&&xf!=="allowall")return "X-Frame-Options: "+xf;if(/frame-ancestors/i.test(csp)&&!/frame-ancestors[^;]*\*/i.test(csp))return "CSP "+(csp.match(/frame-ancestors[^;]*/i)||[""])[0];}catch(e){}return "";}
    async function load(m){
      if(fr){fr.remove();fr=null;}let src=g.file||g.url;
      if(m==="proxy"&&!g.file){try{await SafariProxy.check();}catch(e){}
        if(SafariProxy.state&&SafariProxy.state.ok)src=(SafariProxy.state.base||location.origin)+"/"+(SafariProxy.state.frame||"proxy-frame.html")+"?url="+encodeURIComponent(g.url)+"#game";
        else{m="direct";w.gw.reason="proxy server not available, loading directly";}}
      fr=h("iframe",{class:"sr-frame",title:g.name,tabindex:"0",allow:ALLOW,referrerpolicy:"no-referrer",src});
      stage.prepend(fr);w.gw.frame=fr;w.gw.mode=m;mode.textContent=m==="direct"?"Direct":"Proxy";fit();
    }
    if(g.file)fetch(g.file,{method:"HEAD",cache:"no-store"}).then(r=>{ok=r.ok;if(ok)load("direct");else miss.style.display="flex";}).catch(()=>{miss.style.display="flex";});
    else frameable().then(why=>{w.gw.reason=why;load(why?"proxy":(Store.get("gwMode","direct")==="proxy"?"proxy":"direct"));});
    stage.addEventListener("mousedown",()=>{try{fr&&fr.focus();}catch(e){}hint.classList.add("hide");});
    w.onclose=()=>{try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}try{if(fr)fr.src="about:blank";}catch(e){}};
  }});
};
})();
