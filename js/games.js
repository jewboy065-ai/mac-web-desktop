/* Games are not on this Mac until they are downloaded. Each one shows a download page the first time it is opened; the files are
   saved in this browser (Cache Storage, one cache per game) and played from there through games-sw.js. A stopped download carries on
   where it left off, and an updated game only fetches the files that changed. Deleting a game never touches its saves.

   Games.has(id) · Games.state(id) · Games.install(id) · Games.stop(id) · Games.remove(id) · Games.gate(w,id,start) · Games.tag(el,id)
   The file list is games/manifest.json (made by tools/games-manifest.mjs).                                                       */
(function(){
const PRE="mw-game-",MELON="melonplayground";
const base=()=>new URL("./",document.baseURI).href;
const url=p=>base()+p.split("/").map(encodeURIComponent).join("/");
const store=()=>{try{return window.caches&&navigator.serviceWorker?caches:null;}catch(e){return null;}}; /* missing on plain http:// addresses */
const recs=()=>Store.get("games",{}),rec=id=>recs()[id]||null;
const setRec=(id,r)=>{const a=recs();if(r)a[id]=r;else delete a[id];Store.set("games",a);};
const jobs={};let list={},listErr=false;

/* ---------- change notices: fn runs while el is on the page ---------- */
const watchers=new Set();let raf=0;
function changed(){if(raf)return;raf=setTimeout(()=>{raf=0;watchers.forEach(x=>{if(x.el.isConnected){x.seen=true;x.fn();}else if(x.seen||Date.now()-x.t>5000)watchers.delete(x);});},60);}
const watch=(el,fn)=>{watchers.add({el,fn,t:Date.now()});};

const fmt=n=>n<1e6?Math.max(1,Math.round(n/1e3))+" KB":n<1e7?(n/1e6).toFixed(1)+" MB":n<1e9?Math.round(n/1e6)+" MB":(n/1e9).toFixed(2)+" GB";
const G=window.Games={fmt,watch};
G.can=id=>!!list[id]||!!rec(id)||id===MELON;
G.size=id=>{const r=rec(id);return (list[id]&&list[id].size)||(r&&r.size)||0;};
G.has=id=>{const r=rec(id);return !!(r&&r.done);};
G.stale=id=>{const r=rec(id);return !!(r&&r.done&&list[id]&&r.v&&r.v!==list[id].v);};
/* none | part (stopped half way) | busy | ready | update */
G.state=id=>jobs[id]?"busy":G.has(id)?(G.stale(id)?"update":"ready"):rec(id)?"part":"none";
G.progress=id=>{const j=jobs[id];if(j)return j.total?Math.min(1,j.got/j.total):0;const r=rec(id);return r&&!r.done&&r.size?Math.min(1,(r.got||0)/r.size):0;};
G.job=id=>jobs[id]||null;
G.installed=()=>Object.keys(recs()).filter(G.has);
G.name=id=>{const m=/^minecraft-(.+)$/.exec(id);return m&&id!=="minecraft-game"?"Minecraft "+m[1]:WM.apps[id]?WM.apps[id].name:id;};
G.icon=id=>Icons.app(/^minecraft-/.test(id)?"minecraft":id);

/* ---------- the list ---------- */
async function loadList(){
  try{const r=await fetch(base()+"games/manifest.json",{cache:"no-cache"});if(!r.ok)throw new Error("HTTP "+r.status);list=await r.json();listErr=false;}catch(e){listErr=true;}
  changed();return !listErr;
}
/* the browser can throw saved files away when the disk is full, and "Clear local data" forgets the records: make the two agree */
async function tidy(){
  const c=store();if(!c)return;const keys=await c.keys();
  Object.entries(recs()).forEach(([id,r])=>{if(!r.http&&!r.stream&&!jobs[id]&&!keys.includes(PRE+id))setRec(id,null);});
  for(const k of keys)if(k.startsWith(PRE)&&!rec(k.slice(PRE.length)))await c.delete(k);
}
G.ready=Promise.all([loadList(),tidy().catch(()=>{})]).then(changed);

/* ---------- the worker that serves saved files ---------- */
const regs={};
function worker(scope){
  if(!store())return Promise.resolve(false);
  return regs[scope]||(regs[scope]=(async()=>{
    try{
      const at=base()+scope;
      for(const r of await navigator.serviceWorker.getRegistrations())if(r.scope.startsWith(at)&&r.scope!==at)await r.unregister(); /* a game's own worker from an earlier visit */
      const r=await navigator.serviceWorker.register(base()+"games-sw.js",{scope:at});
      const s=r.active||r.waiting||r.installing;if(r.active)return true;
      return await new Promise(res=>{const t=setTimeout(()=>res(false),6000);s.addEventListener("statechange",()=>{if(s.state==="activated"){clearTimeout(t);res(true);}});if(s.state==="activated"){clearTimeout(t);res(true);}});
    }catch(e){delete regs[scope];return false;}
  })());
}
G.prepare=id=>worker(id===MELON?"melon-sandbox/":"games/");
/* a downloaded text file, for games that run in the page itself (Chess) */
G.text=async p=>{const c=store();if(c){const r=await c.match(url(p));if(r)return r.text();}const r=await fetch(url(p));if(!r.ok)throw new Error("HTTP "+r.status);return r.text();};

/* ---------- downloading ---------- */
/* three files at a time over all games, so the rest of the desktop keeps its connections */
let slots=3;const queue=[];
const take=()=>slots>0?(slots--,Promise.resolve()):new Promise(r=>queue.push(r));
const give=()=>{const n=queue.shift();if(n)n();else slots++;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function getFile(id,j,cache,[path,,hash],need){
  for(let n=0;;n++){
    let got=0;await take();
    try{
      if(j.ctl.signal.aborted)throw new DOMException("stopped","AbortError");
      const r=await fetch(url(path),{signal:j.ctl.signal,cache:cache?"no-store":"no-cache"}); /* saved below, so no second copy in the HTTP cache */
      if(!r.ok){if(!need)return 0;throw Object.assign(new Error("The server answered "+r.status+" for "+path.split("/").pop()+"."),{fatal:r.status<500});}
      const type=r.headers.get("content-type")||"";
      if(/text\/html/.test(type)&&!/\.html?$/.test(path)){if(!need)return 0;throw Object.assign(new Error(path.split("/").pop()+" is missing from the server."),{fatal:true});}
      const parts=[],rd=r.body.getReader();
      for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;j.got+=value.length;changed();}
      if(cache){const hd={"content-type":type||"application/octet-stream","content-length":String(got)};if(hash)hd["x-mw-hash"]=hash;await cache.put(url(path),new Response(new Blob(parts,{type}),{headers:hd}));
        j.kept+=got;const r0=rec(id);if(r0&&!r0.done)setRec(id,Object.assign(r0,{got:j.kept}));} /* so a closed tab knows how far it came */
      return got;
    }catch(e){
      j.got-=got;if(e.name==="AbortError"||e.name==="QuotaExceededError"||e.fatal||n>=2)throw e;
    }finally{give();}
    await wait(700*(n+1));
  }
}
/* Melon Sandbox is fetched through the server's mirror, so its files are read off its own page */
async function melonFiles(j){
  const page="melon-sandbox/index.html",r=await fetch(url(page),{signal:j.ctl.signal,cache:"no-cache"}).catch(e=>{if(e.name==="AbortError")throw e;return null;});
  const html=r&&r.ok&&/html/.test(r.headers.get("content-type")||"")?await r.text():"";
  if(!/createUnityInstance|\.loader\.js/.test(html))return null;
  const dir=(/buildUrl\s*=\s*["']([^"']+)["']/.exec(html)||[0,"Build"])[1].replace(/\/$/,""),s=new Set();
  for(const m of html.matchAll(/buildUrl\s*\+\s*["']\/?([^"']+)["']/g))s.add(dir+"/"+m[1]);
  for(const m of html.matchAll(/["'(]((?:Build|TemplateData)\/[^"')?#\s]+\.[a-z0-9.]+)["')]/gi))s.add(m[1]);
  if(![...s].some(x=>x.startsWith(dir+"/")))return null;
  return [[page,0,""],...[...s].map(x=>["melon-sandbox/"+x,0,""])];
}
const tell=e=>e.name==="QuotaExceededError"?"There isn’t enough space left for this game in your browser. Delete a game you don’t play, then try again.":e instanceof TypeError?"The connection was lost. Try again to carry on where it stopped.":String(e.message||e);

G.install=function(id){
  if(jobs[id])return jobs[id].p;
  if(G.has(id)&&!G.stale(id))return Promise.resolve(true);
  const j=jobs[id]={got:0,kept:0,total:G.size(id),ctl:new AbortController()};delete G.errors[id];changed();
  j.p=(async()=>{
    try{
      if(id!==MELON&&!list[id]&&!await loadList())throw new Error("The list of games could not be loaded. Check your connection.");
      const g=list[id];if(id!==MELON&&!g)throw new Error("This game is not on the server.");
      let files=g?g.files:null,v=g?g.v:"";
      if(!files){files=await melonFiles(j);if(!files){ /* a copy of the site without the mirror plays it from the publisher's side instead */
        const m=window.GameWin&&GameWin.games[id],up=m&&m.remote&&new URL(m.remote).origin!==location.origin&&await fetch(m.remote,{method:"HEAD",signal:j.ctl.signal}).then(r=>r.ok,e=>{if(e.name==="AbortError")throw e;return false;});
        if(!up)throw new Error("The game’s server could not be reached. Try again later.");
        setRec(id,{done:1,stream:1,at:Date.now(),size:0});return true;}
        await Promise.all(files.map(async f=>{const r=await fetch(url(f[0]),{method:"HEAD",signal:j.ctl.signal}).catch(()=>null);f[1]=r&&r.ok?+(r.headers.get("content-length")||0):0;}));}
      j.total=files.reduce((a,f)=>a+f[1],0);
      const c=store();setRec(id,{size:j.total,v,got:0}); /* also for an update: half old, half new files must not be played */
      const cache=c?await c.open(PRE+id):null;
      let todo=files;
      if(cache){ /* keep what is already here and unchanged */
        const have=await Promise.all(files.map(async f=>{const r=f[2]&&await cache.match(url(f[0]));return !!r&&r.headers.get("x-mw-hash")===f[2];}));
        todo=files.filter((f,i)=>!have[i]);files.forEach((f,i)=>{if(have[i])j.got=j.kept+=f[1];});
        const left=j.total-j.got;try{const e=await navigator.storage.estimate();if(e.quota&&e.quota-e.usage<left*1.05)throw new DOMException("full","QuotaExceededError");}catch(e){if(e.name==="QuotaExceededError")throw e;}
        try{navigator.storage.persist&&navigator.storage.persist().catch(()=>{});}catch(e){}
      }
      changed();
      let bad=null;await Promise.all(todo.map(f=>getFile(id,j,cache,f,!!f[2]||/index\.html$|\/Build\//.test(f[0])).catch(e=>{if(!bad||bad.name==="AbortError"&&e.name!=="AbortError")bad=e;j.ctl.abort();})));
      if(bad)throw bad;
      if(cache){const want=new Set(files.map(f=>url(f[0])));for(const q of await cache.keys())if(!want.has(q.url))await cache.delete(q);}
      setRec(id,{done:1,v,size:j.total||j.got,at:Date.now(),http:cache?0:1});
      delete jobs[id];changed();return true;
    }catch(e){
      const r=rec(id);if(r&&!r.done){if(j.kept>0&&store())setRec(id,Object.assign(r,{got:j.kept}));else{setRec(id,null);const c=store();if(c)await c.delete(PRE+id).catch(()=>{});}}
      if(e.name!=="AbortError")G.errors[id]=tell(e);
      return false;
    }finally{delete jobs[id];changed();}
  })();
  return j.p;
};
G.errors={};
G.stop=id=>{if(jobs[id])jobs[id].ctl.abort();};
G.remove=async function(id){
  G.stop(id);if(jobs[id])await jobs[id].p;
  const mc=/^minecraft-(.+)$/.exec(id);WM.list().filter(w=>mc?w.id==="minecraft-game"&&w.mcVer===mc[1]:w.id===id).forEach(w=>WM.close(w));
  const c=store();if(c)await c.delete(PRE+id).catch(()=>{});setRec(id,null);delete G.errors[id];changed();
};
G.removeAll=async()=>{const c=store();if(c)for(const k of await c.keys())if(k.startsWith(PRE))await c.delete(k);Store.set("games",{});changed();};
/* start a download that reports when it is finished, wherever the person has gone by then */
G.get=async function(id,front){
  const ok=await G.install(id);if(!ok||(front&&front()))return ok;
  OS.notify({title:G.name(id)+" is ready",body:"Downloaded and ready to play.",icon:/^minecraft-/.test(id)?"minecraft":id,onclick:()=>/^minecraft-/.test(id)?WM.open("minecraft"):WM.open(id)});return ok;
};
G.confirmRemove=function(w,id){
  const t="Delete “"+G.name(id)+"”?",b="This frees "+fmt(G.size(id)||1000)+". Your saved progress is kept, and you can download the game again.";
  if(w&&window.Kit)return Kit.ask(w,{title:t,text:b,ok:"Delete",danger:true}).then(y=>y&&G.remove(id));
  return Promise.resolve(confirm(t+"\n"+b)).then(y=>y&&G.remove(id));
};
/* menu entries shared by every place that lists a game */
G.menu=(id,w)=>{const s=G.state(id);return s==="busy"?[{label:"Stop Download",fn:()=>G.stop(id)}]:s==="ready"||s==="update"?[...(s==="update"?[{label:"Update",fn:()=>G.get(id)}]:[]),{label:"Delete Download…",fn:()=>G.confirmRemove(w,id)}]:[{label:s==="part"?"Resume Download":"Download",fn:()=>G.get(id)},...(s==="part"?[{label:"Delete Partial Download",fn:()=>G.remove(id)}]:[])];};

/* ---------- the download page inside a game's window ---------- */
G.gate=function(w,id,start){
  const go=async()=>{pg.remove();w.body.classList.remove("gm-on");await G.prepare(id);if(!w.el.isConnected)return;start();if(WM.focused===w)WM.focus(w);};
  const pg=h("div",{class:"gm"});
  if(G.has(id)&&!G.stale(id)){w.body.append(pg);go();return;}
  const bar=h("i"),line=h("p",{class:"gm-l"}),main=h("button",{class:"gm-b"}),alt=h("button",{class:"gm-a"}),prog=h("div",{class:"gm-p",role:"progressbar","aria-valuemin":"0","aria-valuemax":"100"},bar);
  pg.append(h("div",{class:"gm-bg",html:G.icon(id)}),h("div",{class:"gm-c"},h("div",{class:"gm-i",html:G.icon(id)}),h("h2",null,G.name(id)),line,prog,h("div",{class:"gm-r"},main,alt)));
  let want=false;
  const get=()=>{want=true;G.get(id,()=>w.el.isConnected&&!w.minimized&&WM.focused===w).then(ok=>{if(ok&&w.el.isConnected&&!w.minimized&&WM.focused===w&&pg.isConnected)go();});};
  function draw(){
    if(!pg.isConnected)return;const s=G.state(id),n=G.size(id),p=G.progress(id),j=G.job(id),er=G.errors[id];
    pg.dataset.s=s;bar.style.width=(p*100).toFixed(1)+"%";prog.setAttribute("aria-valuenow",Math.round(p*100));line.classList.toggle("err",!!er&&s!=="busy");
    const T=(m,mf,a,af)=>{main.style.display=m?"":"none";main.textContent=m||"";main.onclick=mf;alt.style.display=a?"":"none";alt.textContent=a||"";alt.onclick=af;};
    if(s==="busy"){line.textContent=j.total?fmt(j.got)+" of "+fmt(j.total):"Starting…";T("",null,"Stop",()=>G.stop(id));}
    else if(s==="ready"){line.textContent="Downloaded";T("Play",go);}
    else if(s==="update"){line.textContent=er||"A newer version is available.";T("Update",get,"Play This Version",go);}
    else if(s==="part"){line.textContent=er||"Download stopped at "+Math.round(p*100)+"%";T("Resume Download",get,"Delete",()=>G.remove(id));if(er)main.textContent="Try Again";}
    else{line.textContent=er||(n?fmt(n)+" · Download it once, then play any time":"Download it once, then play any time");T(er?"Try Again":"Download",get);}
  }
  w.body.classList.add("gm-on");w.body.append(pg);watch(pg,draw);draw();G.ready.then(draw);
};
/* a cloud beside the name until the game is here, and a ring on the icon while it downloads (styles: css/apps.css) */
G.tag=function(el,id){
  if(!WM.apps[id]||WM.apps[id].cat!=="Games")return el;
  const f=()=>{const s=G.can(id)?G.state(id):"ready";el.dataset.gm=s;if(s==="busy")el.style.setProperty("--gp",(G.progress(id)*100).toFixed(1)+"%");el.title=s==="none"?"Not downloaded"+(G.size(id)?" · "+fmt(G.size(id)):""):s==="part"?"Download stopped":s==="busy"?"Downloading…":"";};
  f();watch(el,f);return el;
};

/* ---------- Chess: runs in the page itself, so its code is fetched with the download ---------- */
WM.register({id:"chess",name:"Chess",w:900,h:660,cat:"Games",
menus:(w,b)=>w&&window.Games.has("chess")?{__order:["File","Edit","View","Window","Help"],File:[{label:"Close Window",fn:()=>WM.close(w),key:"⌘W"},"-",...G.menu("chess",w)]}:{},
mount(w){G.gate(w,"chess",async()=>{
  try{if(!window.ChessGame){const s=h("script");s.text=await G.text("games/chess/chess.js")+"\n//# sourceURL=games/chess/chess.js";document.head.append(s);s.remove();}
    if(w.el.isConnected)ChessGame.mount(w);}catch(e){w.body.append(h("div",{class:"stub"},h("h2",null,"Chess could not start"),h("p",null,String(e.message||e))));}
});}});
})();
