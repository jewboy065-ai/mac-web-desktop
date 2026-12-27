/* Kit: the shared window layout and controls for the built-in apps (Notes, Reminders, Calendar, Contacts, Mail, Photos,
   Weather, Clock, Maps, App Store, Videos, Shortcuts). Styling lives in css/apps.css.

   const k = Kit.frame(w, {accent:"#ff9f0a", side:true});
   k.side (sidebar), k.title(text, sub), k.tools (toolbar buttons), k.content (the page)                                  */
(function(){
/* ---------- line symbols (24px grid) ---------- */
const P={
  tray:'<path d="M4 13.500l2.400-7.200A2 2 0 0 1 8.300 5h7.400a2 2 0 0 1 1.900 1.300L20 13.500V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13.500h4.500a3.500 3.500 0 0 0 7 0H20"/>',
  calendar:'<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10h16M8.500 3.500v3.500M15.500 3.500v3.500"/>',
  clock:'<circle cx="12" cy="12" r="8.200"/><path d="M12 7.500V12l3 2"/>',
  flag:'<path d="M6 20.500V4.500M6 5c4-2 7.500 2 12 0v8.500c-4.500 2-8-2-12 0"/>',
  flagf:'<path d="M6 20.500V4.500M6 5c4-2 7.500 2 12 0v8.500c-4.500 2-8-2-12 0" fill="currentColor"/>',
  check:'<path d="M5 12.500l4.500 4.500L19 7"/>', checkc:'<circle cx="12" cy="12" r="8.200"/><path d="M8.300 12.300l2.600 2.600 4.900-5.400"/>',
  list:'<path d="M9 6.500h11M9 12h11M9 17.500h11"/><path d="M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01" stroke-width="2.800"/>',
  numlist:'<path d="M10 6.500h10M10 12h10M10 17.500h10M4.500 5l1.200-.8v4.600M4.300 14.800c.5-1.200 2.300-1 2.200.2 0 .8-1.200 1.500-2.200 2.700h2.400"/>',
  checklist:'<circle cx="5.500" cy="7" r="2.300"/><circle cx="5.500" cy="16.500" r="2.300"/><path d="M11 7h9M11 16.500h9"/>',
  star:'<path d="M12 4l2.400 5 5.500.7-4 3.800 1 5.400L12 16.200 7.100 18.900l1-5.400-4-3.800 5.500-.7z"/>',
  heart:'<path d="M12 19.500C5.500 15 3.800 11.800 3.800 9.200A4.200 4.200 0 0 1 12 7.600a4.200 4.200 0 0 1 8.200 1.600c0 2.600-1.700 5.800-8.200 10.300z"/>',
  heartf:'<path d="M12 19.500C5.500 15 3.800 11.800 3.800 9.200A4.200 4.200 0 0 1 12 7.600a4.200 4.200 0 0 1 8.200 1.600c0 2.600-1.700 5.800-8.200 10.300z" fill="currentColor"/>',
  trash:'<path d="M5 7h14M9.500 7V4.500h5V7M6.800 7l.9 11.300a2 2 0 0 0 2 1.700h4.600a2 2 0 0 0 2-1.700L17.200 7M10.300 10.500v6M13.700 10.500v6"/>',
  restore:'<path d="M4.500 12a7.500 7.500 0 1 1 2.200 5.300M4.500 6.500V12H10"/>',
  pin:'<path d="M9 4h6l-.8 6.200 3.300 2.800v1.500h-11V13l3.300-2.800zM12 14.500V20"/>',
  folder:'<path d="M3.500 7.500a2 2 0 0 1 2-2h4l2 2.200h7a2 2 0 0 1 2 2v7.300a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  note:'<rect x="5" y="3.800" width="14" height="16.400" rx="2.600"/><path d="M8.500 8.500h7M8.500 12h7M8.500 15.500h4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', x:'<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',
  search:'<circle cx="10.800" cy="10.800" r="6"/><path d="M15.300 15.300L20 20"/>',
  sidebar:'<rect x="3.500" y="5" width="17" height="14" rx="3.200"/><path d="M9.500 5v14"/>',
  more:'<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>',
  back:'<path d="M14.500 5.500L8 12l6.500 6.500"/>', fwd:'<path d="M9.500 5.500L16 12l-6.500 6.500"/>', down:'<path d="M5.500 9l6.500 6.500L18.500 9"/>',
  compose:'<path d="M12.500 5H7a2.500 2.500 0 0 0-2.500 2.500V17A2.500 2.500 0 0 0 7 19.500h9.500A2.500 2.500 0 0 0 19 17v-5.500M10 14l.7-3.200 7.700-7.700 2.500 2.500-7.700 7.700z"/>',
  share:'<path d="M12 14.500V3.800M8 7.300l4-3.800 4 3.800M7.500 10.500h-1a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5.500a2 2 0 0 0-2-2h-1"/>',
  download:'<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 19.500h14"/>', aa:'<path d="M3 18l4.500-12L12 18M4.600 14h5.800"/><circle cx="17" cy="14.800" r="3.200"/><path d="M20.200 11.500V18"/>',
  phone:'<path d="M7 4.500l2.600.8 1 3.400-1.700 1.500a11 11 0 0 0 5 5l1.500-1.700 3.400 1 .8 2.600c0 1.300-1 2.400-2.400 2.400A12.700 12.700 0 0 1 4.600 6.900C4.600 5.500 5.700 4.500 7 4.500z"/>',
  video:'<rect x="3" y="6.500" width="12" height="11" rx="3"/><path d="M15 11l5.500-3v8L15 13z"/>',
  message:'<path d="M12 5c-4.700 0-8.300 3-8.300 6.700 0 2 1.100 3.900 2.900 5.100-.2 1-.8 2-1.600 2.800 1.700-.2 3.200-.8 4.300-1.600.9.200 1.800.3 2.700.3 4.700 0 8.300-3 8.300-6.600S16.700 5 12 5z"/>',
  mail:'<rect x="3.500" y="5.500" width="17" height="13" rx="2.800"/><path d="M4.500 7.500l7.500 6 7.500-6"/>', send:'<path d="M20 4L3.800 10.500l6.300 2.900L13 20z"/><path d="M20 4l-9.900 9.400"/>',
  photo:'<rect x="3.500" y="5" width="17" height="14" rx="3"/><circle cx="8.800" cy="9.800" r="1.500"/><path d="M4 16.500l4.500-4 3.500 3 3.500-3.500 5 4.500"/>',
  photos:'<rect x="6.500" y="7.500" width="14" height="12" rx="2.600"/><path d="M4 15.500V7a2.500 2.500 0 0 1 2.500-2.500H17"/>',
  camera:'<path d="M4 9a2 2 0 0 1 2-2h2l1.300-2h5.400L16 7h2a2 2 0 0 1 2 2v7.500a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.500" r="3.200"/>',
  info:'<circle cx="12" cy="12" r="8.200"/><path d="M12 11v5M12 8h.01"/>', bell:'<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10.300 20.500h3.400"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2.200M12 18.800V21M3 12h2.200M18.800 12H21M5.600 5.600l1.600 1.600M16.800 16.800l1.600 1.600M5.600 18.400l1.600-1.600M16.800 7.200l1.600-1.600"/>',
  moon:'<path d="M19.500 14.300A8 8 0 0 1 9.700 4.500a8 8 0 1 0 9.800 9.800z"/>',
  wind:'<path d="M3.500 9.500h10a2.500 2.500 0 1 0-2.400-3.200M3.500 13h14a2.700 2.700 0 1 1-2.500 3.600M3.500 16.500h6.500a2 2 0 1 1-1.900 2.600"/>',
  drop:'<path d="M12 4c3.500 4.200 5.500 7 5.500 9.800a5.500 5.500 0 0 1-11 0C6.500 11 8.500 8.200 12 4z"/>', eye:'<path d="M3 12c2.500-4 5.500-6 9-6s6.500 2 9 6c-2.500 4-5.500 6-9 6s-6.500-2-9-6z"/><circle cx="12" cy="12" r="2.600"/>',
  gauge:'<path d="M5.500 17.500a8.300 8.300 0 1 1 13 0M12 13.500l3.500-4"/>', thermo:'<path d="M10 13.800V6a2 2 0 0 1 4 0v7.800a4 4 0 1 1-4 0z"/><path d="M12 9.500V16"/>',
  sunrise:'<path d="M3.500 18.500h17M6.500 15a5.500 5.500 0 0 1 11 0M12 3.500V8M9.500 5.800L12 3.500l2.500 2.300M4 11l1.500 1M20 11l-1.500 1"/>', rain:'<path d="M7.500 14.500a4 4 0 0 1-.4-8 5.300 5.300 0 0 1 10.200 1.200 3.500 3.500 0 0 1 .2 6.800M9 17.500l-1 2.500M12.500 17.500l-1 2.500M16 17.500l-1 2.500"/>',
  globe:'<circle cx="12" cy="12" r="8.200"/><path d="M3.800 12h16.400M12 3.800c2.500 2.300 3.600 5 3.600 8.200s-1.100 5.900-3.600 8.200c-2.500-2.300-3.600-5-3.600-8.200s1.100-5.900 3.600-8.200z"/>',
  alarm:'<circle cx="12" cy="13" r="7"/><path d="M12 9.300V13l2.500 1.600M4.300 6.300L7 4M19.700 6.300L17 4"/>', stopwatch:'<circle cx="12" cy="13.500" r="7"/><path d="M12 13.500l2.800-3M10 3.500h4M12 3.500v3M18 6.500l1.300 1.300"/>',
  timer:'<circle cx="12" cy="12" r="8.200"/><path d="M12 12L8 8M12 3.800v2"/>', play:'<path d="M8 5.200v13.600L19 12z" fill="currentColor"/>', pause:'<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3.600"/>',
  locate:'<path d="M20.500 3.500L3.500 10.600l7.400 2.500 2.500 7.400z"/>', place:'<path d="M12 21c4.500-5 6.500-8.200 6.500-11a6.500 6.500 0 0 0-13 0c0 2.800 2 6 6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  person:'<circle cx="12" cy="8.300" r="3.800"/><path d="M4.800 19.500c.8-3.700 3.600-5.500 7.200-5.500s6.400 1.800 7.200 5.500"/>', bolt:'<path d="M13 3.500L5.500 13.500H11l-1 7 7.500-10H12z"/>',
  bag:'<path d="M6 8.500h12l1 11.500H5zM9 8.500V7a3 3 0 0 1 6 0v1.500"/>', game:'<path d="M8 7.500h8c3 0 4.800 3 4.800 7 0 3-2.300 3.700-4 1.700L15.300 14.500H8.700l-1.500 1.700c-1.700 2-4 1.300-4-1.700 0-4 1.800-7 4.800-7zM8 10v3M6.500 11.500h3M15.500 10.500h.01M17.300 12.500h.01"/>',
  brush:'<path d="M19.500 4.500c-4 1.500-8 5-9.500 8l2 2c3-1.500 6.500-5.500 7.500-10zM9.500 13.500c-2.500 0-3 2-3 3.500 0 1-1 1.500-2 1.500 1 1.200 2.500 1.500 3.500 1.500 2.500 0 4-2 3.500-4.500"/>',
  wrench:'<path d="M19.500 7.500a4.500 4.500 0 0 1-6 5L7 19a2 2 0 0 1-2.800-2.800L10.700 9.800a4.500 4.500 0 0 1 5-6L13 6.500l.7 3 3 .7z"/>', brief:'<rect x="3.500" y="8" width="17" height="11" rx="2.500"/><path d="M9 8V6.500A1.500 1.500 0 0 1 10.500 5h3A1.500 1.500 0 0 1 15 6.500V8M3.500 12.500h17"/>',
  stack:'<rect x="4" y="8.500" width="16" height="11" rx="2.500"/><path d="M6.500 5.800h11M8.500 3.300h7"/>', speaker:'<path d="M4.500 9.500H8l4.500-4v13L8 14.500H4.500zM16 9a4.200 4.200 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>',
  film:'<rect x="3.500" y="5" width="17" height="14" rx="3"/><path d="M8 5v14M16 5v14M3.500 9.700H8M3.500 14.300H8M16 9.700h4.500M16 14.300h4.500"/>', link:'<path d="M10 14a3.800 3.800 0 0 0 5.500 0l3-3a3.900 3.900 0 0 0-5.500-5.500l-1 1M14 10a3.800 3.800 0 0 0-5.500 0l-3 3A3.900 3.900 0 0 0 11 18.500l1-1"/>',
  half:'<circle cx="12" cy="12" r="8.200"/><path d="M12 3.800a8.200 8.200 0 0 1 0 16.400z" fill="currentColor"/>', lock:'<rect x="5.500" y="10.500" width="13" height="9.500" rx="2.500"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>', repeat:'<path d="M5 11V9.500A2.500 2.500 0 0 1 7.500 7H19M16.500 4.500L19 7l-2.500 2.500M19 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5M7.500 19.500L5 17l2.500-2.500"/>'
};
const ic=(n,s,sw)=>'<svg class="kx-sym" width="'+(s||18)+'" height="'+(s||18)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(sw||1.7)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[n]||"")+'</svg>';

/* ---------- window layout ---------- */
function frame(w,o){
  o=o||{};
  w.el.classList.add("kx");if(o.accent)w.el.style.setProperty("--kx-ac",o.accent);if(o.cls)w.el.classList.add(o.cls);
  const inner=o.side?h("div",{class:"kx-side-in"}):null;
  const side=inner?h("div",{class:"kx-side"},h("div",{class:"kx-panel"},h("div",{class:"kx-grab","data-wdrag":""}),inner)):null;
  const ttl=h("b"),sub=h("small"),title=h("div",{class:"kx-title"},ttl,sub);
  const lead=h("div",{class:"kx-lead"}),tools=h("div",{class:"kx-tools"});
  const bar=h("div",{class:"kx-bar","data-wdrag":""},lead,title,h("div",{class:"kx-gap","data-wdrag":""}),tools);
  const content=h("div",{class:"kx-content"});
  if(side){
    lead.append(btn("sidebar","Show or hide the sidebar",()=>{const narrow=w.body.clientWidth<=640;w.body.classList.toggle(narrow?"side-on":"side-off");w.body.classList.remove(narrow?"side-off":"side-on");}));
    /* narrow windows float the sidebar over the page: picking something closes it again */
    side.addEventListener("click",e=>{if(e.target.closest(".kx-it,.kx-tile"))w.body.classList.remove("side-on");});
    content.addEventListener("pointerdown",()=>w.body.classList.remove("side-on"));
  }else w.body.classList.add("no-side");
  if(side)side.querySelector(".kx-grab").addEventListener("dblclick",()=>WM.zoom(w));
  bar.addEventListener("dblclick",e=>{if(e.target===bar||e.target.classList.contains("kx-gap"))WM.zoom(w);});
  const main=h("div",{class:"kx-main"},bar,content);
  w.body.classList.add("kx-body");if(side)w.body.append(side);w.body.append(main);
  return{side:inner,main,bar,lead,tools,content,title(t,s){ttl.textContent=t||"";sub.textContent=s||"";sub.style.display=s?"":"none";}};
}
function btn(icon,title,fn,cls){const b=h("button",{class:"kx-btn"+(cls?" "+cls:""),title,"aria-label":title,html:P[icon]?ic(icon,18):esc(icon)});if(fn)b.addEventListener("click",e=>fn(e,b));return b;}
function pill(label,fn,cls){const b=h("button",{class:"kx-pill"+(cls?" "+cls:"")},label);if(fn)b.addEventListener("click",e=>fn(e,b));return b;}
function group(...kids){return h("div",{class:"kx-group"},kids);}
function seg(opts,cur,fn){const el=h("div",{class:"kx-seg",role:"tablist"});const set=v=>{el.querySelectorAll("button").forEach(b=>{const on=b.dataset.v===String(v);b.classList.toggle("on",on);b.setAttribute("aria-selected",on);});};
  opts.forEach(([v,l])=>el.append(h("button",{"data-v":v,role:"tab",onclick:()=>{set(v);fn(v);}},l)));set(cur);el.set=set;return el;}
function search(ph,fn){const i=h("input",{type:"text",placeholder:ph||"Search",spellcheck:"false",autocomplete:"off","aria-label":ph||"Search"});const x=h("button",{class:"kx-sx",title:"Clear",html:ic("x",11,2.4),onclick:()=>{i.value="";fn&&fn("");i.focus();sync();}});
  const el=h("label",{class:"kx-search"},h("span",{html:ic("search",14,2)}),i,x);const sync=()=>el.classList.toggle("has",!!i.value);i.addEventListener("input",()=>{sync();fn&&fn(i.value.trim());});el.input=i;return el;}
function item(o){const el=h("div",{class:"kx-it"+(o.sel?" sel":""),"data-id":o.id,role:"button",tabindex:"0"},o.dot?h("i",{class:"kx-dot",style:"background:"+o.dot}):o.icon?h("i",{class:"kx-ii",style:o.color?"color:"+o.color:"",html:ic(o.icon,17)}):o.html?h("i",{class:"kx-ii",html:o.html}):null,h("span",null,o.label),o.count!=null&&o.count!==""?h("em",null,String(o.count)):null);
  if(o.fn){el.addEventListener("click",o.fn);el.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target===el)o.fn(e);});}
  if(o.menu)el.addEventListener("contextmenu",e=>{e.preventDefault();e.stopPropagation();OS.showMenu(null,o.menu(),{x:e.clientX,y:e.clientY});});return el;}
const head=(t,add,title)=>h("div",{class:"kx-sh"},h("span",null,t),add?btn("plus",title||"Add",add):null);
const empty=(icon,title,text,action)=>h("div",{class:"kx-empty"},icon?h("div",{class:"kx-ei",html:ic(icon,40,1.3)}):null,h("b",null,title),text?h("p",null,text):null,action||null);
const row=(label,ctl,cls)=>h("label",{class:"kx-row"+(cls?" "+cls:"")},h("span",null,label),ctl);
const toggle=(on,fn)=>{const i=h("input",{type:"checkbox"});i.checked=!!on;i.addEventListener("change",()=>fn(i.checked));return h("span",{class:"tg"},i,h("i"));};
const select=(opts,cur,fn)=>{const s=h("select",{class:"kx-field"},opts.map(([v,l])=>h("option",{value:v},l)));s.value=cur;s.addEventListener("change",()=>fn(s.value));return s;};
const field=(type,val,fn,ph)=>{const i=h(type==="area"?"textarea":"input",{class:"kx-field",type:type==="area"?null:type,placeholder:ph||null,spellcheck:"false",autocomplete:"off"});i.value=val||"";if(fn)i.addEventListener("input",()=>fn(i.value));return i;};

/* ---------- popover: anchored to an element (or a point), one at a time ---------- */
let cur=null;
function closePop(){if(!cur)return;const c=cur;cur=null;c.el.remove();removeEventListener("pointerdown",c.out,true);removeEventListener("keydown",c.key,true);c.onclose&&c.onclose();}
function pop(anchor,content,o){
  o=o||{};closePop();
  const el=h("div",{class:"kx-pop"+(o.cls?" "+o.cls:""),role:"dialog"},content);if(o.width)el.style.width=o.width+"px";
  const win=anchor&&anchor.closest&&anchor.closest(".window");const ac=win&&getComputedStyle(win).getPropertyValue("--kx-ac");if(ac)el.style.setProperty("--kx-ac",ac);
  document.body.append(el);
  const r=anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:anchor.x,right:anchor.x,top:anchor.y,bottom:anchor.y,width:0,height:0};
  const W=el.offsetWidth,H=el.offsetHeight;let l,t;
  if(o.beside){l=r.right+10;if(l+W>innerWidth-8)l=r.left-W-10;t=r.top+r.height/2-H/2;}else{l=r.left+r.width/2-W/2;t=r.bottom+8;if(t+H>innerHeight-8)t=r.top-H-8;}
  el.style.left=Math.round(Math.max(8,Math.min(innerWidth-W-8,l)))+"px";el.style.top=Math.round(Math.max(32,Math.min(innerHeight-H-8,t)))+"px";
  const out=e=>{if(!el.contains(e.target)&&!(e.target.closest&&e.target.closest(".menu")))closePop();};const key=e=>{if(e.key==="Escape"){e.stopPropagation();closePop();}};
  cur={el,out,key,onclose:o.onclose};addEventListener("pointerdown",out,true);addEventListener("keydown",key,true);
  return el;
}
/* centred confirmation / prompt inside a window */
function ask(w,o){
  return new Promise(res=>{
    const inp=o.input!=null?field("text",o.input,null,o.placeholder):null;const done=v=>{sh.remove();res(v);};
    const ok=pill(o.ok||"OK",()=>done(inp?inp.value.trim():true),o.danger?"red":"primary");
    const sh=h("div",{class:"kx-sheet",onclick:e=>{if(e.target===sh)done(null);}},h("div",{class:"kx-dlg",role:"alertdialog"},h("b",null,o.title),o.text?h("p",null,o.text):null,inp,o.extra||null,h("div",{class:"kx-acts"},pill("Cancel",()=>done(null)),ok)));
    sh.addEventListener("keydown",e=>{if(e.key==="Enter"&&(inp||e.target===ok)){e.preventDefault();ok.click();}if(e.key==="Escape"){e.stopPropagation();done(null);}});
    w.body.append(sh);(inp||ok).focus();if(inp)inp.select();
  });
}

/* ---------- rich text: keep a small set of tags, drop every attribute except safe links and checklist classes ---------- */
const OK=new Set(["DIV","P","BR","B","STRONG","I","EM","U","S","STRIKE","DEL","UL","OL","LI","H1","H2","H3","SPAN","BLOCKQUOTE","PRE","CODE","A"]);
const DROP=new Set(["SCRIPT","STYLE","IFRAME","OBJECT","EMBED","SVG","MATH","TEMPLATE","NOSCRIPT","TITLE","META","LINK"]);
function clean(html){
  const doc=new DOMParser().parseFromString("<body>"+String(html||"")+"</body>","text/html");
  (function walk(n){Array.from(n.childNodes).forEach(c=>{
    if(c.nodeType===3)return;if(c.nodeType!==1||DROP.has(c.tagName.toUpperCase())){c.remove();return;}
    walk(c);
    if(!OK.has(c.tagName)){c.replaceWith(...c.childNodes);return;}
    const href=c.tagName==="A"?c.getAttribute("href"):null,cls=(c.getAttribute("class")||"").split(/\s+/).filter(x=>x==="nt-ck"||x==="done").join(" ");
    Array.from(c.attributes).forEach(a=>c.removeAttribute(a.name));if(cls)c.className=cls;
    if(href&&/^(https?:|mailto:|tel:)/i.test(href)){c.setAttribute("href",href);c.setAttribute("target","_blank");c.setAttribute("rel","noopener noreferrer");}
  });})(doc.body);
  return doc.body.innerHTML;
}

/* ---------- dates: local "YYYY-MM-DD" and "YYYY-MM-DDTHH:MM" strings ---------- */
const p2=n=>String(n).padStart(2,"0");
const D={
  day:d=>d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()), stamp:d=>D.day(d)+"T"+p2(d.getHours())+":"+p2(d.getMinutes()),
  parse:s=>{const m=/^(\d+)-(\d+)-(\d+)(?:T(\d+):(\d+))?/.exec(s||"");return m?new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)):null;},
  add:(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,d.getHours(),d.getMinutes()), start:d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()),
  diff:(a,b)=>Math.round((D.start(a)-D.start(b))/864e5),
  time:d=>d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}),
  rel:d=>{const n=D.diff(d,new Date());return n===0?"Today":n===1?"Tomorrow":n===-1?"Yesterday":n>1&&n<7?d.toLocaleDateString("en-US",{weekday:"long"}):d.toLocaleDateString("en-US",{month:"short",day:"numeric",year:d.getFullYear()===new Date().getFullYear()?undefined:"numeric"});}
};
const COLORS=["#ff3b30","#ff9500","#ffcc00","#34c759","#00c7be","#0a84ff","#5856d6","#af52de","#ff2d55","#8e8e93"];
const swatches=(cur,fn)=>{const el=h("div",{class:"kx-sw"});COLORS.forEach(c=>el.append(h("button",{class:c===cur?"on":"",style:"--c:"+c,title:c,onclick:e=>{e.preventDefault();el.querySelectorAll("button").forEach(b=>b.classList.remove("on"));e.currentTarget.classList.add("on");fn(c);}})));return el;};
const hue=s=>{let n=7;for(const c of String(s||""))n=(n*31+c.charCodeAt(0))%360;return n;};
const initials=s=>{const p=String(s||"").trim().split(/\s+/).filter(Boolean);return((p[0]||"?")[0]+(p.length>1?p[p.length-1][0]:"")).toUpperCase();};
const avatar=(name,size)=>h("div",{class:"kx-av",style:"--s:"+(size||36)+"px;--h:"+hue(name)},initials(name));
const id=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const debounce=(f,ms)=>{let t;const g=(...a)=>{clearTimeout(t);t=setTimeout(()=>{t=0;f(...a);},ms);};g.flush=(...a)=>{if(t){clearTimeout(t);t=0;f(...a);}};return g;};
/* subscribe to an OS event only while the window is open (OS.on has no unsubscribe) */
const live=(w,ev,fn)=>OS.on(ev,()=>{if(w.el.isConnected&&!w.__closed)fn();});
const save=(name,data,url)=>{const a=h("a",{href:url||URL.createObjectURL(new Blob([data],{type:"text/plain"})),download:name});document.body.append(a);a.click();a.remove();if(!url)setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
window.Kit={ic,frame,btn,pill,group,seg,search,item,head,empty,row,toggle,select,field,pop,closePop,ask,clean,D,COLORS,swatches,avatar,initials,hue,id,debounce,live,save,p2};
})();
