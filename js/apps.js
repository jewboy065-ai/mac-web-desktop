/* Finder, Notes, Calculator, Settings, Launchpad */
(function(){
/* ---------- fake file system ---------- */
const f=(name,kind,extra)=>Object.assign({name,kind:kind||"file"},extra);
const FSroot={name:"Macintosh HD",kind:"dir",kids:[
 f("Applications","dir",{kids:[]}),
 f("Users","dir",{kids:[f("you","dir",{kids:[
   f("Desktop","dir",{kids:[f("Welcome.txt","file",{text:"Welcome to macOS Web Desktop!\n\nOpen Messages, FaceTime or Phone, share your ID with a friend, and call them peer-to-peer."}),f("Screenshot.png","image")]}),
   f("Documents","dir",{kids:[f("Trip plan.txt","file",{text:"Day 1: Golden Gate\nDay 2: Big Sur drive"}),f("Budget.numbers"),f("Projects","dir",{kids:[f("website","dir",{kids:[f("index.html")]}),f("todo.txt","file",{text:"- ship it"})]})]}),
   f("Downloads","dir",{kids:[f("installer.dmg"),f("photo-001.jpg","image"),f("notes.pdf")]}),
   f("Pictures","dir",{kids:[f("Golden Gate.jpg","image"),f("Beach.jpg","image"),f("Friends.png","image")]}),
   f("Music","dir",{kids:[f("Playlist.m3u")]})]})]}),
 f("System","dir",{kids:[]}),f("Library","dir",{kids:[]})]};
window.FS={root:FSroot,
  get(path){const parts=path.split("/").filter(Boolean);let n=FSroot;for(const p of parts){const k=(n.kids||[]).find(x=>x.name===p);if(!k)return null;n=k;}return n;},
  search(q){const out=[];(function walk(n,p){(n.kids||[]).forEach(k=>{const kp=p+"/"+k.name;if(k.name.toLowerCase().includes(q))out.push({name:k.name,path:kp,dir:k.kind==="dir",parent:p||"/"});walk(k,kp);});})(FSroot,"");return out.slice(0,6);}};
const HOME="/Users/you";

WM.register({id:"finder",name:"Finder",w:900,h:580,toolbar:true,mount(w,opts){
  let path=(opts&&opts.path)||"__apps",hist=[path],hi=0,sel=null,view=Store.get("finView","icons"),zoom=+Store.get("finZoom",64),q="";
  const SV='<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">';
  const IC={icons:SV+'<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>',
    list:SV+'<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><circle cx="2.8" cy="4" r=".6"/><circle cx="2.8" cy="8" r=".6"/><circle cx="2.8" cy="12" r=".6"/></svg>',
    columns:SV+'<rect x="1.8" y="2.5" width="12.4" height="11" rx="1.6"/><path d="M6 2.5v11M10 2.5v11"/></svg>',
    gallery:SV+'<rect x="2" y="2.5" width="12" height="7" rx="1.4"/><path d="M3 12.5h2M7 12.5h2M11 12.5h2"/></svg>',
    group:SV+'<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><path d="M2 11h12M2 14h8"/></svg>',
    share:SV+'<path d="M8 10V2M5 4.5L8 2l3 2.5M4 7H3.5v7h9V7H12"/></svg>',
    tag:SV+'<path d="M2 2h6l6 6-6 6-6-6z"/><circle cx="5.2" cy="5.2" r=".8"/></svg>',
    more:SV+'<circle cx="3" cy="8" r=".9"/><circle cx="8" cy="8" r=".9"/><circle cx="13" cy="8" r=".9"/></svg>',
    search:SV+'<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>',
    recents:SV+'<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/></svg>',
    apps:SV+'<path d="M8 2l1.5 3.2L13 6l-2.5 2.4.6 3.6L8 10.4 4.9 12l.6-3.6L3 6l3.5-.8z"/></svg>',
    desk:SV+'<rect x="1.8" y="2.5" width="12.4" height="8" rx="1.4"/><path d="M5.5 13.5h5M8 10.5v3"/></svg>',
    doc:SV+'<path d="M4 1.8h5l3 3V14H4z"/><path d="M9 1.8V5h3"/></svg>',
    down:SV+'<circle cx="8" cy="8" r="6"/><path d="M8 4.5v6M5.5 8.2L8 10.7l2.5-2.5"/></svg>',
    pics:SV+'<rect x="1.8" y="2.5" width="12.4" height="11" rx="1.6"/><circle cx="5.5" cy="6" r="1.2"/><path d="M2 12l4-3.5 3 2.5 2-1.5 3 2.5"/></svg>',
    music:SV+'<path d="M6 12V3.5l7-1.5v8.5"/><circle cx="4.5" cy="12" r="1.6"/><circle cx="11.5" cy="10.5" r="1.6"/></svg>',
    cloud:SV+'<path d="M4.5 12.5a3 3 0 0 1-.4-6A4 4 0 0 1 12 6.5a3 3 0 0 1-.5 6z"/></svg>',
    disk:SV+'<rect x="1.8" y="5" width="12.4" height="6" rx="1.4"/><circle cx="12" cy="8" r=".6"/></svg>',
    air:SV+'<circle cx="8" cy="9" r="1"/><path d="M5.2 6.2a4 4 0 0 1 5.6 0M3 4a7 7 0 0 1 10 0"/></svg>',
    eject:SV+'<path d="M8 3l5 6H3zM3 12h10"/></svg>'};
  const HOME="/Users/you";
  const places=[["Favorites",[["AirDrop","__air","air"],["Recents","__recents","recents"],["Applications","__apps","apps"],["Desktop",HOME+"/Desktop","desk"],["Documents",HOME+"/Documents","doc"],["Downloads",HOME+"/Downloads","down"],["Pictures",HOME+"/Pictures","pics"],["Music",HOME+"/Music","music"]]],
    ["iCloud",[["iCloud Drive","__icloud","cloud"]]],["Locations",[["Macintosh HD","/","disk"]]]];
  const side=h("div",{class:"sidebar fin-side"});
  places.forEach(([t,items])=>{side.append(h("h5",null,t));items.forEach(p=>side.append(h("div",{class:"sb-item","data-p":p[1],onclick:()=>goto(p[1])},h("span",{class:"sb-ic",html:IC[p[2]]}),p[0])));});
  const grid=h("div",{class:"fin-grid"}),pbar=h("div",{class:"fin-pathbar"}),status=h("div",{class:"fin-status"}),stText=h("span",null,"");
  const zoomEl=h("input",{type:"range",min:32,max:112,value:zoom,class:"fin-zoom",title:"Icon size",oninput:e=>{zoom=+e.target.value;Store.set("finZoom",zoom);grid.style.setProperty("--fz",zoom+"px");}});
  status.append(stText,zoomEl);
  const back=h("button",{class:"btn",html:Icons.sym("back",14,1.8),onclick:()=>{if(hi>0){hi--;path=hist[hi];render();}}}),fwd=h("button",{class:"btn",html:Icons.sym("fwd",14,1.8),onclick:()=>{if(hi<hist.length-1){hi++;path=hist[hi];render();}}});
  const ttl=h("div",{class:"title",style:"font-weight:600"},"Applications");
  w.custom.append(back,fwd,ttl);w.custom.style.gap="8px";
  const seg=h("div",{class:"fin-seg"});
  ["icons","list","columns","gallery"].forEach(v=>seg.append(h("button",{"data-v":v,title:"as "+v,html:IC[v],onclick:()=>{view=v;Store.set("finView",v);render();}})));
  const mk=(ic,t,fn)=>h("button",{class:"btn",title:t,html:IC[ic],onclick:fn});
  const srch=h("input",{class:"fin-search",placeholder:"Search",oninput:e=>{q=e.target.value.toLowerCase();render(true);}});
  const srchBox=h("label",{class:"fin-sbox"},h("span",{html:IC.search}),srch);
  w.tools.append(seg,mk("group","Group",e=>OS.showMenu(e.currentTarget,[{label:"None",check:true},{label:"Kind"},{label:"Date Modified"}])),mk("share","Share",()=>OS.notify({title:"Share",body:"Sharing isn't available in the web desktop.",icon:"finder",sound:false,timeout:2200})),mk("tag","Tags",()=>0),mk("more","More",e=>OS.showMenu(e.currentTarget,[{label:"New Folder",fn:newFolder},{label:"Get Info",fn:()=>sel&&OS.notify({title:sel.name,body:sel.kind==="dir"?"Folder":"Document",icon:"finder",sound:false,timeout:2200})}])),srchBox);
  w.body.append(side,h("div",{class:"fin-main"},grid,pbar,status));
  w.body.classList.add("fin-body");
  const extra={};
  function newFolder(){const n=FS.get(path);if(!n||!n.kids)return;let nm="untitled folder",i=2;while(n.kids.find(k=>k.name===nm))nm="untitled folder "+i++;n.kids.push({name:nm,kind:"dir",kids:[]});render();}
  function kidsOf(){
    const apps=Object.values(WM.apps).filter(a=>a.id!=="launchpad").sort((a,b)=>a.name.localeCompare(b.name));
    if(path==="__apps")return apps.map(a=>({name:a.name+".app",kind:"app",id:a.id}));
    if(path==="__recents"){const out=[];(function walk(n){(n.kids||[]).forEach(k=>{if(k.kind!=="dir")out.push(k);else walk(k);});})(FS.root);return out.slice(0,24);}
    if(path==="__air"||path==="__icloud")return [];
    const n=FS.get(path);return n&&n.kids?n.kids:null;}
  function titleOf(){return path==="__apps"?"Applications":path==="__recents"?"Recents":path==="__air"?"AirDrop":path==="__icloud"?"iCloud Drive":path==="/"?"Macintosh HD":path.split("/").pop();}
  function crumbs(){
    pbar.innerHTML="";
    const parts=path.startsWith("__")?[["Macintosh HD",null],[titleOf(),path]]:[["Macintosh HD","/"]].concat(path.split("/").filter(Boolean).map((p,i,a)=>[p,"/"+a.slice(0,i+1).join("/")]));
    if(path==="__apps")parts.splice(0,2,["Macintosh HD","/"],["Applications","__apps"]);
    parts.forEach((p,i)=>{if(i)pbar.append(h("span",{class:"sep"},"›"));const last=i===parts.length-1;pbar.append(h("span",{class:"fin-crumb"+(last?" last":""),onclick:()=>p[1]&&goto(p[1])},h("span",{class:"cb-ic",html:i===0?IC.disk:(p[1]&&/Documents|Desktop|Downloads|Pictures|Music|Applications/.test(p[0])?(p[0]==="Applications"?IC.apps:IC.doc):IC.doc)}),p[0]));});
  }
  function goto(p){path=p;sel=null;hist=hist.slice(0,hi+1);hist.push(p);hi=hist.length-1;render();}
  function iconFor(k){return k.kind==="app"?Icons.app(k.id):k.kind==="dir"?Icons.app("folder"):k.kind==="image"?Icons.app("image"):Icons.app("file");}
  function openIt(k,base){
    if(k.kind==="app")WM.open(k.id);else if(k.kind==="dir")goto((base==="/"?"":base)+"/"+k.name);
    else if(k.kind==="image"||/\.pdf$/i.test(k.name)){const WP=OS.WALLPAPERS||[];const fp=/\.pdf$/i.test(k.name)?"assets/docs/notes.pdf":(/Golden/i.test(k.name)&&WP[0]?WP[0].file:["assets/photos/pink-flowers.jpg","assets/photos/pink-dahlia.jpg","assets/photos/cherry-blossom.jpg"][Math.abs([...k.name].reduce((x,c)=>x+c.charCodeAt(0),0))%3]);window.PreviewApp?PreviewApp.open(fp,k.name):0;}
    else if(k.text!=null){const n=Store.get("notes",[]);n.unshift({id:Date.now(),text:k.name.replace(/\.txt$/,"")+"\n"+k.text,ts:Date.now()});Store.set("notes",n);WM.open("notes");OS.emit("notes");}
    else OS.notify({title:k.name,body:"Quick Look isn't available for this file.",icon:"finder",sound:false,timeout:2500});}
  function render(keepSearch){
    if(!keepSearch&&!arguments[0]){q="";srch.value="";}
    ttl.textContent=titleOf();crumbs();
    $$(".sb-item",side).forEach(s=>s.classList.toggle("sel",s.dataset.p===path));
    $$("button",seg).forEach(b=>b.classList.toggle("on",b.dataset.v===view));
    back.disabled=hi<=0;fwd.disabled=hi>=hist.length-1;
    let kids=kidsOf();grid.innerHTML="";grid.className="fin-grid v-"+view;grid.style.setProperty("--fz",zoom+"px");
    zoomEl.style.visibility=view==="icons"||view==="gallery"?"visible":"hidden";
    if(!kids){grid.append(h("div",{class:"empty"},"Folder not found"));stText.textContent="";return;}
    if(q)kids=kids.filter(k=>k.name.toLowerCase().includes(q));
    const base=path.startsWith("__")?HOME:path;
    stText.textContent=(sel&&kids.includes(sel)?"1 of "+kids.length+" selected, ":kids.length+" item"+(kids.length===1?"":"s")+", ")+"38.45 GB available";
    if(!kids.length){grid.append(h("div",{class:"empty"},q?"No results":"This folder is empty"));return;}
    const pick=(it,k)=>{$$(".fin-it,.fin-row",grid).forEach(x=>x.classList.remove("sel"));it.classList.add("sel");sel=k;stText.textContent="1 of "+kids.length+" selected, 38.45 GB available";if(view==="gallery")pv(k);};
    function pv(k){const box=$(".fin-gpv",grid);if(box)box.innerHTML=iconFor(k)+"<b>"+k.name+"</b><span>"+(k.kind==="dir"?"Folder":k.kind==="app"?"Application":"Document")+"</span>";}
    if(view==="list"){
      grid.append(h("div",{class:"fin-row hd"},h("span",null,"Name"),h("span",null,"Date Modified"),h("span",null,"Size"),h("span",null,"Kind")));
      kids.forEach((k,i)=>{const kind=k.kind==="dir"?"Folder":k.kind==="app"?"Application":k.kind==="image"?"Image":"Document";
        const r=h("div",{class:"fin-row"+(i%2?" alt":"")},h("span",{class:"nm"},h("i",{html:iconFor(k)}),k.name),h("span",null,"Today at 9:41 AM"),h("span",null,k.kind==="dir"?"--":k.kind==="app"?"48.2 MB":"12 KB"),h("span",null,kind));
        r.addEventListener("click",()=>pick(r,k));r.addEventListener("dblclick",()=>openIt(k,base));grid.append(r);});
      return;}
    if(view==="columns"){
      grid.className="fin-grid v-columns";const col=h("div",{class:"fin-col"});
      kids.forEach(k=>{const r=h("div",{class:"fin-row c"},h("span",{class:"nm"},h("i",{html:iconFor(k)}),k.name),k.kind==="dir"?h("span",{class:"chev"},"›"):"");
        r.addEventListener("click",()=>pick(r,k));r.addEventListener("dblclick",()=>openIt(k,base));col.append(r);});
      grid.append(col);
      const prev=h("div",{class:"fin-colpv"},h("div",{class:"hint"},"Select an item"));grid.append(prev);
      col.addEventListener("click",()=>{if(sel)prev.innerHTML="",prev.append(h("div",{class:"big",html:iconFor(sel)}),h("b",null,sel.name),h("span",null,sel.kind==="dir"?"Folder":sel.kind==="app"?"Application":"Document"));});
      return;}
    if(view==="gallery"){grid.append(h("div",{class:"fin-gpv"},h("div",{class:"hint"},"Select an item to preview")));}
    const wrap=view==="gallery"?h("div",{class:"fin-strip"}):grid;
    kids.forEach(k=>{
      const it=h("div",{class:"fin-it"},h("div",{class:"fin-ic",html:iconFor(k)}),h("div",{class:"fin-nm"},k.name));
      it.addEventListener("click",()=>pick(it,k));it.addEventListener("dblclick",()=>openIt(k,base));wrap.append(it);});
    if(wrap!==grid)grid.append(wrap);
  }
  grid.addEventListener("click",e=>{if(e.target===grid){$$(".fin-it,.fin-row",grid).forEach(x=>x.classList.remove("sel"));sel=null;render.call(null,true);}});
  w.goto=goto;w.onopen=o=>{if(o&&o.path)goto(o.path);};
  render();
}});

/* ---------- Notes ---------- */
WM.register({id:"notes",name:"Notes",w:760,h:500,mount(w){
  let notes=Store.get("notes",null);if(!notes||!notes.length)notes=[{id:1,text:"Welcome to Notes\nNotes are saved in this browser (localStorage). Try the Liquid Glass slider in System Settings › Appearance.",ts:Date.now()}];
  let cur=notes[0].id;
  const list=h("div",{class:"nt-list"}),ed=h("textarea",{class:"nt-ed",placeholder:"Start typing…",spellcheck:"false"});
  const save=()=>Store.set("notes",notes);
  const add=h("button",{class:"btn",html:Icons.sym("compose",15,1.6),title:"New note",onclick:()=>{const n={id:Date.now(),text:"",ts:Date.now()};notes.unshift(n);cur=n.id;save();render();ed.focus();}});
  const del=h("button",{class:"btn",html:Icons.sym("trashc",15,1.6),title:"Delete",onclick:()=>{notes=notes.filter(n=>n.id!==cur);if(!notes.length)notes=[{id:Date.now(),text:"",ts:Date.now()}];cur=notes[0].id;save();render();}});
  w.tools.append(del,add);w.def.title="Notes";
  const ttl=$(".title",w.tb);
  w.body.append(list,ed);
  function render(){list.innerHTML="";notes.sort((a,b)=>b.ts-a.ts).forEach(n=>{const lines=n.text.split("\n");list.append(h("div",{class:"nt-it"+(n.id===cur?" sel":""),onclick:()=>{cur=n.id;render();}},h("b",null,lines[0]||"New Note"),h("span",null,new Date(n.ts).toLocaleDateString()+" "+(lines[1]||"No additional text"))));});
    const n=notes.find(x=>x.id===cur);ed.value=n?n.text:"";}
  ed.addEventListener("input",()=>{const n=notes.find(x=>x.id===cur);if(!n)return;n.text=ed.value;n.ts=Date.now();save();const it=$(".nt-it.sel",list);if(it){const lines=n.text.split("\n");it.firstChild.textContent=lines[0]||"New Note";it.lastChild.textContent=new Date(n.ts).toLocaleDateString()+" "+(lines[1]||"No additional text");}});
  OS.on("notes",()=>{if(w.el.isConnected){notes=Store.get("notes",notes);cur=notes[0].id;render();}});
  render();
}});

/* ---------- Calculator ---------- */
WM.register({id:"calculator",name:"Calculator",w:300,h:470,bare:true,mount(w){
  w.el.style.minWidth="260px";
  let cur="0",acc=null,op=null,fresh=true;
  const disp=h("div",{class:"disp"},"0");
  const fmt=n=>{if(!isFinite(n))return"Error";let s=String(+n.toPrecision(12));if(s.includes("e"))return s;const[a,b]=s.split(".");return a.replace(/\B(?=(\d{3})+(?!\d))/g,",")+(b?"."+b:"");};
  const show=()=>{const t=cur==="Error"?cur:fmt(parseFloat(cur.replace(/,/g,"")))+(cur.endsWith(".")?".":"");disp.textContent=cur.includes(".")&&!cur.endsWith(".")&&/0$/.test(cur)?cur:t;disp.style.fontSize=(disp.textContent.length>9?32:46)+"px";};
  const calc=(a,b,o)=>o==="+"?a+b:o==="−"?a-b:o==="×"?a*b:o==="÷"?(b===0?NaN:a/b):b;
  const press=k=>{
    if(/\d/.test(k)){if(fresh||cur==="0"||cur==="Error"){cur=k;fresh=false;}else if(cur.replace(/[-.]/g,"").length<12)cur+=k;}
    else if(k==="."){if(fresh){cur="0.";fresh=false;}else if(!cur.includes("."))cur+=".";}
    else if(k==="AC"){cur="0";acc=null;op=null;fresh=true;}
    else if(k==="±"){cur=cur.startsWith("-")?cur.slice(1):(cur==="0"?cur:"-"+cur);}
    else if(k==="%"){cur=String(parseFloat(cur)/100);fresh=true;}
    else if("+−×÷".includes(k)){const v=parseFloat(cur);if(op&&!fresh){acc=calc(acc,v,op);cur=String(acc);}else acc=v;op=k;fresh=true;}
    else if(k==="="){if(op!==null){const v=parseFloat(cur);acc=calc(acc,v,op);cur=isFinite(acc)?String(acc):"Error";op=null;fresh=true;}}
    show();
    ab.textContent=cur==="0"&&acc===null?"AC":"C";
  };
  const ab=h("button",{class:"fn"},"AC");
  const keys=[[ab,"AC"],["±","fn"],["%","fn"],["÷","op"],"7","8","9",["×","op"],"4","5","6",["−","op"],"1","2","3",["+","op"],["0","z"],".",["=","op"]];
  const pad=h("div",{class:"calc"},disp);
  keys.forEach(k=>{let b;if(Array.isArray(k)){if(k[0] instanceof Node){b=k[0];}else b=h("button",{class:k[1]},k[0]);}else b=h("button",null,k);if(!b.onclick)b.addEventListener("click",()=>press(b.textContent));pad.append(b);});
  ab.addEventListener("click",()=>press("AC"));
  w.body.append(pad);
  w.el.addEventListener("keydown",e=>{const m={"*":"×","/":"÷","-":"−","Enter":"=","Escape":"AC"};const k=m[e.key]||e.key;if(/^[\d.+%=]$|^[×÷−]$|^AC$/.test(k)){e.preventDefault();press(k);}});
  w.el.tabIndex=0;
}});

WM.register({id:"launchpad",name:"Launchpad",w:300,h:200,mount(w){setTimeout(()=>{WM.close(w);OS.launchpad(true);},0);}});
})();
