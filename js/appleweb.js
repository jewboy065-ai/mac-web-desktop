/* Apple's own web apps. Every app here also has a built-in version; which one opens is up to the visitor (View menu).

   Maps, Music, Videos and App Store open Apple's public site through the same proxy Safari uses, and fall back to the
   built-in app when that site or the proxy cannot be reached. The iCloud ones need an Apple Account, so the built-in app
   is the default and the site is one menu item away.   settings.appSource = {id:"apple"|"builtin"}                     */
(function(){
const SITES={
  maps:"https://maps.apple.com/search?center=32.729740%2C-97.325777&span=0.033390%2C0.023306",
  music:"https://music.apple.com/",
  tv:"https://tv.apple.com/",
  appstore:"https://apps.apple.com/",
  mail:"https://www.icloud.com/mail",
  contacts:"https://www.icloud.com/contacts",
  calendar:"https://www.icloud.com/calendar",
  photos:"https://www.icloud.com/photos",
  notes:"https://www.icloud.com/notes",
  reminders:"https://www.icloud.com/reminders",
  findmy:"https://www.icloud.com/find"
};
const PUBLIC=["maps","music","tv","appstore"],failed={};
const wants=id=>{const s=(OS.settings.appSource||{})[id];return s?s==="apple":PUBLIC.includes(id);};
const useApple=id=>wants(id)&&!failed[id];
let seq=0;
for(const id in SITES){
  const old=WM.apps[id]; if(!old) continue;
  const url=SITES[id];
  const reopen=(w,opts)=>{const at={left:w.el.offsetLeft,top:w.el.offsetTop},size={w:w.el.offsetWidth,h:w.el.offsetHeight};WM.close(w);return WM.open(id,Object.assign({},opts,{at,size}));};
  const choose=(w,src)=>{OS.settings.appSource=Object.assign({},OS.settings.appSource,{[id]:src});OS.saveSettings();delete failed[id];if(w)reopen(w);else WM.open(id);};
  const def=Object.assign({},old,{appleWeb:url,
    menus(w,base){
      const m=old.menus&&!useApple(id)?old.menus(w,base):{},on=useApple(id),name=WM.apps[id].name,view=(m.View||base.View).slice();
      view.push("-",on?{label:"Use the Built-in "+name+" App",fn:()=>choose(w,"builtin")}:{label:PUBLIC.includes(id)?"Use Apple’s "+name+" Website":"Use iCloud "+name+" (Apple Account)",fn:()=>choose(w,"apple")});
      return Object.assign({},m,{View:view});
    },
    mount(w,opts){return useApple(id)?site(w,opts):old.mount(w,opts);}
  });
  /* the window frame differs between the two versions, and WM reads it when a window is created */
  [["toolbar",false],["bare",true],["cls",""]].forEach(([k,v])=>Object.defineProperty(def,k,{enumerable:true,get:()=>useApple(id)?v:old[k]}));
  WM.register(def);

  function site(w,opts){
    const tab="aw"+(++seq);
    w.body.style.cssText="position:relative;background:var(--surface);overflow:hidden";
    const view=h("div",{style:"position:absolute;inset:0"}),wait=h("div",{class:"aw-wait"},h("i"),"Opening "+new URL(url).hostname+"…");
    w.body.append(view,wait);
    let frame=null,alive=true,timer=0;
    function fallback(why){
      if(!alive)return;alive=false;failed[id]=true;setTimeout(()=>{delete failed[id];},300000);
      reopen(w,opts);OS.notify({title:WM.apps[id].name,body:why+" Showing the built-in app instead.",icon:id,sound:false,timeout:5000,actions:[{label:"Try Again",fn:()=>{const x=WM.byApp(id)[0];choose(x,"apple");}}]});
    }
    function onMsg(e){
      const d=e.data; if(!d||d.mw!==true||d.tab!==tab||!frame||e.source!==frame.contentWindow) return;
      if(d.type==="loaded"||d.type==="title"&&d.title){clearTimeout(timer);wait.remove();}
      else if(d.type==="ready"){clearTimeout(timer);setTimeout(()=>wait.remove(),6000);}
      else if(d.type==="error"&&wait.isConnected)fallback("Apple’s site could not be loaded.");
    }
    addEventListener("message",onMsg);
    w.onclose=()=>{alive=false;clearTimeout(timer);removeEventListener("message",onMsg);};
    (async()=>{
      const P=window.SafariProxy;
      let st=P&&P.state;
      if(P&&!st.checked){try{st=await P.check();}catch(e){}}
      else await 0;
      if(!alive)return;
      if(!P||!st.ok){fallback("The proxy server is not connected.");return;}
      const base=st.base||location.origin;
      frame=h("iframe",{allow:"fullscreen; clipboard-write; autoplay; geolocation; encrypted-media",referrerpolicy:"no-referrer",title:WM.apps[id].name,style:"position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent"});
      frame.style.colorScheme=OS.schemeDark()?"dark":"light";view.style.colorScheme=frame.style.colorScheme;frame.src=OS.schemeURL(base+"/proxy-frame.html?url="+encodeURIComponent(url))+"#"+tab;
      view.append(frame);
      timer=setTimeout(()=>fallback("Apple’s site is taking too long to load."),25000);
    })();
  }
}
})();
