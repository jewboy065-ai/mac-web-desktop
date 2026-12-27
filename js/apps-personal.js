/* Notes, Reminders, Calendar, Contacts and Mail. Everything is stored in this browser (localStorage "mw.*"). */
(function(){
const K=Kit,{D,ic}=K;

/* ==================== Notes ====================
   mw.notes      [{id,text,html?,ts,folder?,pin?}]   text stays the plain-text source of truth for widgets, Siri and device linking
   mw.notesTrash same shape + del (time deleted), emptied after 30 days
   mw.noteFolders [{id,name}]                                                                                              */
WM.register({id:"notes",name:"Notes",w:980,h:620,bare:true,cls:"kx",mount(w,opts){
  const k=K.frame(w,{side:true,accent:"#e0a100",cls:"nt"});
  let notes=load(),bin=Store.get("notesTrash",[]).filter(n=>Date.now()-n.del<2592e6),folders=Store.get("noteFolders",[]);
  let folder="all",q="",cur=null;
  function load(){const n=Store.get("notes",null);return Array.isArray(n)&&n.length?n:[{id:1,text:"Welcome to Notes\nNotes are saved in this browser. Use the checklist and Aa buttons to format, pin the ones you need, and sort them into folders.",ts:Date.now()}];}
  const write=()=>{Store.set("notes",notes);Store.set("notesTrash",bin);Store.set("noteFolders",folders);};
  const inBin=()=>folder==="bin";
  const find=id=>(inBin()?bin:notes).find(n=>n.id===id);
  const visible=()=>(inBin()?bin:notes).filter(n=>folder==="all"||inBin()||n.folder===folder).filter(n=>!q||n.text.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.ts-a.ts);

  const list=h("div",{class:"nt-list"}),when=h("div",{class:"nt-when"}),ed=h("div",{class:"nt-ed",contenteditable:"true",role:"textbox","aria-multiline":"true","aria-label":"Note text",spellcheck:"false","data-ph":"Start typing…"});
  const page=h("div",{class:"nt-page"},when,ed),none=K.empty("note","No Note Selected","Choose a note or create a new one.");
  k.content.append(list,page,none);
  const keep=b=>{b.addEventListener("mousedown",e=>e.preventDefault());return b;};   // toolbar clicks must not drop the text selection
  const cmd=(c,v)=>{ed.focus();document.execCommand(c,false,v);changed();};
  const closest=sel=>{const s=getSelection();let n=s&&s.anchorNode;n=n&&(n.nodeType===1?n:n.parentElement);const m=n&&n.closest(sel);return m&&ed.contains(m)?m:null;};
  function checklist(){ed.focus();const ul=closest("ul");if(ul){if(ul.classList.contains("nt-ck")){ul.classList.remove("nt-ck");document.execCommand("insertUnorderedList");}else ul.classList.add("nt-ck");}else{document.execCommand("insertUnorderedList");const n=closest("ul");if(n)n.classList.add("nt-ck");}changed();}
  function bullets(){ed.focus();const ul=closest("ul.nt-ck");if(ul){ul.classList.remove("nt-ck");changed();}else cmd("insertUnorderedList");}
  const fmt=keep(K.btn("aa","Format",(e,b)=>{
    const line=(l,tag,cls)=>keep(h("button",{class:"nt-f "+cls,onclick:()=>{cmd("formatBlock",tag);K.closePop();}},l));
    const st=(l,c,t)=>keep(h("button",{title:t,style:{bold:"font-weight:800",italic:"font-style:italic",underline:"text-decoration:underline",strikeThrough:"text-decoration:line-through"}[c],onclick:()=>cmd(c)},l));
    K.pop(b,[h("div",{class:"nt-fs"},st("B","bold","Bold"),st("I","italic","Italic"),st("U","underline","Underline"),st("S","strikeThrough","Strikethrough")),line("Title","h1","t"),line("Heading","h2","h"),line("Body","div","b"),h("hr"),
      keep(h("button",{class:"nt-f",onclick:()=>{bullets();K.closePop();}},"•  Bulleted List")),keep(h("button",{class:"nt-f",onclick:()=>{cmd("insertOrderedList");K.closePop();}},"1.  Numbered List"))],{width:196,cls:"nt-fmt"});
  }));
  const ck=keep(K.btn("checklist","Checklist",checklist));
  const more=K.btn("more","More",(e,b)=>{const n=find(cur);if(!n)return;OS.showMenu(b,inBin()?[{label:"Recover Note",fn:()=>recover(n)},{label:"Delete Permanently",fn:()=>remove(n)}]:menuFor(n));});
  const add=K.btn("compose","New note",()=>create(),"btn");
  k.tools.append(K.group(ck,fmt),K.group(more,add),K.search("Search notes",v=>{q=v;draw(true);}));

  function menuFor(n){return[{label:n.pin?"Unpin Note":"Pin Note",fn:()=>{n.pin=!n.pin;write();draw();}},{label:"Move to",sub:[{label:"Notes",fn:()=>move(n,"")},...folders.map(f=>({label:f.name,fn:()=>move(n,f.id)}))]},"-",
    {label:"Copy Text",fn:()=>navigator.clipboard&&navigator.clipboard.writeText(n.text).catch(()=>{})},{label:"Export as Text…",fn:()=>K.save((n.text.split("\n")[0]||"Note").replace(/[\\/:*?"<>|]/g,"").slice(0,60)+".txt",n.text)},"-",{label:"Delete",fn:()=>remove(n)}];}
  function move(n,f){if(f)n.folder=f;else delete n.folder;write();draw();}
  function create(){flush();if(inBin())folder="all";q="";const n={id:K.id(),text:"",ts:Date.now()};if(folder!=="all")n.folder=folder;notes.unshift(n);cur=n.id;write();draw();show();ed.focus();}
  function remove(n){flush();if(inBin()){bin=bin.filter(x=>x!==n);}else{notes=notes.filter(x=>x!==n);if(n.text.trim())bin.unshift(Object.assign({},n,{del:Date.now(),pin:false}));}const v=visible();cur=v[0]?v[0].id:null;write();draw();show();OS.emit("notes:changed");}
  function recover(n){bin=bin.filter(x=>x!==n);const c=Object.assign({},n);delete c.del;notes.unshift(c);folder="all";cur=c.id;write();draw();show();}

  const toHTML=t=>String(t||"").split("\n").map(l=>"<div>"+(l?esc(l):"<br>")+"</div>").join("");
  const toText=()=>ed.innerText.replace(/\u00a0/g," ").replace(/\n{3,}/g,"\n\n").replace(/\n+$/,"");
  let dirty=false;
  /* saved on every change, so nothing is lost when the tab closes; only redrawing the list waits for a pause */
  const redraw=K.debounce(()=>{OS.emit("notes:changed");draw();},180);
  const persist=()=>{const n=dirty&&find(cur);dirty=false;if(!n)return;n.html=K.clean(ed.innerHTML);n.text=toText();n.ts=Date.now();write();redraw();};
  const flush=()=>{persist();redraw.flush();};
  function changed(){dirty=true;ed.classList.toggle("blank",!ed.textContent&&!ed.querySelector("li"));persist();}
  ed.addEventListener("input",()=>{if(ed.firstChild&&ed.firstChild.nodeType===3)document.execCommand("formatBlock",false,"div");changed();});
  ed.addEventListener("paste",e=>{e.preventDefault();document.execCommand("insertText",false,(e.clipboardData||window.clipboardData).getData("text/plain"));});
  ed.addEventListener("keyup",e=>{if(e.key==="Enter"){const li=closest("li.done");if(li&&!li.textContent.trim()){li.classList.remove("done");changed();}}});
  ed.addEventListener("click",e=>{const li=e.target.closest(".nt-ck>li");if(li&&e.clientX<li.getBoundingClientRect().left+2){li.classList.toggle("done");changed();return;}const a=e.target.closest("a[href]");if(a&&(e.metaKey||e.ctrlKey))window.open(a.href,"_blank","noopener");});
  try{document.execCommand("defaultParagraphSeparator",false,"div");}catch(e){}

  function show(){
    const n=find(cur);page.style.display=n?"":"none";none.style.display=n?"none":"";[ck,fmt].forEach(b=>b.disabled=!n||inBin());more.disabled=!n;if(!n)return;
    ed.innerHTML=n.html?K.clean(n.html):toHTML(n.text);ed.contentEditable=String(!inBin());ed.classList.toggle("blank",!n.text.trim());
    const d=new Date(n.ts);when.textContent=d.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})+" at "+D.time(d);page.scrollTop=0;
  }
  const bucket=n=>{const a=-D.diff(new Date(n.ts),new Date());return n.pin&&!inBin()?"Pinned":a<=0?"Today":a===1?"Yesterday":a<7?"Previous 7 Days":a<30?"Previous 30 Days":new Date(n.ts).toLocaleDateString("en-US",{month:"long",year:"numeric"});};
  function draw(pick){
    k.side.innerHTML="";const count=f=>notes.filter(n=>n.folder===f).length;
    const go=(id)=>{flush();folder=id;const v=visible();cur=v[0]?v[0].id:null;draw();show();};
    k.side.append(K.head("On This Mac",async()=>{const name=await K.ask(w,{title:"New Folder",input:"New Folder",ok:"Create"});if(name){const f={id:"f"+K.id(),name};folders.push(f);write();go(f.id);}},"New folder"),
      K.item({icon:"folder",label:"All Notes",count:notes.length,sel:folder==="all",fn:()=>go("all")}),
      ...folders.map(f=>K.item({icon:"folder",label:f.name,count:count(f.id),sel:folder===f.id,fn:()=>go(f.id),menu:()=>[{label:"Rename Folder…",fn:async()=>{const v=await K.ask(w,{title:"Rename Folder",input:f.name,ok:"Rename"});if(v){f.name=v;write();draw();}}},{label:"Delete Folder",fn:()=>{notes.forEach(n=>{if(n.folder===f.id)delete n.folder;});folders=folders.filter(x=>x!==f);write();go("all");}}]})),
      K.item({icon:"trash",label:"Recently Deleted",count:bin.length||"",sel:inBin(),fn:()=>go("bin")}));
    const v=visible();if(pick&&!v.some(n=>n.id===cur)){flush();cur=v[0]?v[0].id:null;show();}
    list.innerHTML="";const groups=new Map();v.forEach(n=>{const b=bucket(n);groups.has(b)?groups.get(b).push(n):groups.set(b,[n]);});
    if(groups.has("Pinned")){const p=groups.get("Pinned");groups.delete("Pinned");put("Pinned",p);}groups.forEach((ns,b)=>put(b,ns));
    function put(b,ns){list.append(h("h6",null,b));ns.forEach(n=>{const ls=n.text.split("\n").map(s=>s.trim()).filter(Boolean),d=new Date(n.ts),f=folders.find(x=>x.id===n.folder);
      const el=h("div",{class:"nt-it"+(n.id===cur?" sel":""),onclick:()=>{if(cur===n.id)return;flush();cur=n.id;draw();show();}},h("b",null,ls[0]||"New Note"),h("span",null,h("time",null,D.diff(d,new Date())===0?D.time(d):d.toLocaleDateString("en-US",{month:"numeric",day:"numeric",year:"2-digit"})),ls[1]||"No additional text"),f&&folder==="all"?h("small",{html:ic("folder",12)+esc(f.name)}):null);
      el.addEventListener("contextmenu",e=>{e.preventDefault();e.stopPropagation();OS.showMenu(null,inBin()?[{label:"Recover Note",fn:()=>recover(n)},{label:"Delete Permanently",fn:()=>remove(n)}]:menuFor(n),{x:e.clientX,y:e.clientY});});list.append(el);});}
    if(!v.length)list.append(h("div",{class:"kx-none"},q?"No results":inBin()?"Nothing here":"No notes"));
    const F=folders.find(f=>f.id===folder);k.title(inBin()?"Recently Deleted":F?F.name:"All Notes",v.length+(v.length===1?" note":" notes"));
  }
  K.live(w,"notes",()=>{notes=load();if(!find(cur))cur=(visible()[0]||{}).id;draw();show();});
  w.onclose=()=>{flush();w.__closed=true;K.closePop();};w.onopen=o=>{if(o&&o.create)create();};
  cur=(visible()[0]||{}).id;draw();show();if(opts&&opts.create)create();
}});

/* ==================== Reminders ====================
   mw.reminders [{id,t,d,list?,due?,flag?,note?,doneAt?,told?}]   due = "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM"
   mw.remLists  [{id,name,c}]                                                                               */
const R={
  all:()=>Store.get("reminders",null)||[{id:1,t:"Try the Liquid Glass slider in Settings › Appearance",d:false}],
  lists:()=>Store.get("remLists",null)||[{id:"main",name:"Reminders",c:"#0a84ff"}],
  save(v){Store.set("reminders",v);OS.emit("reminders");}, saveLists(v){Store.set("remLists",v);OS.emit("reminders");},
  overdue:r=>!r.d&&r.due&&(r.due.length>10?D.parse(r.due)<new Date():r.due<D.day(new Date())),
  label(r){const d=D.parse(r.due);return D.rel(d)+(r.due.length>10?", "+D.time(d):"");}
};
/* "Call mom tomorrow 5pm" -> {t:"Call mom", due:"…T17:00"} */
const DAYS=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
function parseDue(s){
  let t=" "+s+" ",day=null,hm=null,m;
  if(m=/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)\s/i.exec(t)){const H=+m[1]%12+(/p/i.test(m[3])?12:0);if(+m[1]<=12&&+(m[2]||0)<60){hm=[H,+(m[2]||0)];t=t.replace(m[0]," ");}}
  else if(m=/\sat\s+(\d{1,2}):(\d{2})\s/i.exec(t)){if(+m[1]<24&&+m[2]<60){hm=[+m[1],+m[2]];t=t.replace(m[0]," ");}}
  const now=new Date();
  if(m=/\s(?:on\s+)?(today|tonight|tomorrow)\s/i.exec(t)){day=/tomorrow/i.test(m[1])?D.add(now,1):now;if(/tonight/i.test(m[1])&&!hm)hm=[20,0];t=t.replace(m[0]," ");}
  else if(m=/\s(?:on\s+|next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s/i.exec(t)){let n=(DAYS.indexOf(m[1].toLowerCase())-now.getDay()+7)%7;if(!n)n=7;day=D.add(now,n);t=t.replace(m[0]," ");}
  else if(m=/\sin\s+(\d{1,3})\s+(minute|min|hour|day|week)s?\s/i.exec(t)){const n=+m[1],u=m[2].toLowerCase();t=t.replace(m[0]," ");const d=new Date(+now+n*({minute:6e4,min:6e4,hour:36e5}[u]||0));if(u==="day"||u==="week")day=D.add(now,n*(u==="week"?7:1));else return{t:t.trim().replace(/\s+/g," "),due:D.stamp(d)};}
  if(!day&&hm){day=now;if(new Date(now.getFullYear(),now.getMonth(),now.getDate(),hm[0],hm[1])<=now)day=D.add(now,1);}
  t=t.trim().replace(/\s+/g," ");return day&&t?{t,due:D.day(day)+(hm?"T"+K.p2(hm[0])+":"+K.p2(hm[1]):"")}:{t:s.trim(),due:""};
}
WM.register({id:"reminders",name:"Reminders",w:860,h:600,bare:true,cls:"kx",mount(w){
  const k=K.frame(w,{side:true,accent:"#0a84ff",cls:"rm"});let view="all",q="",rs=R.all(),lists=R.lists(),showDone=Store.get("remShowDone",false);
  const today=()=>D.day(new Date());
  const SMART={today:["Today","calendar","#0a84ff",r=>!r.d&&r.due&&r.due.slice(0,10)<=today()],sched:["Scheduled","clock","#ff3b30",r=>!r.d&&r.due],all:["All","tray","#737c8d",r=>!r.d],flag:["Flagged","flagf","#ff9500",r=>!r.d&&r.flag],done:["Completed","check","#8e8e93",r=>r.d]};
  const lid=r=>lists.some(l=>l.id===r.list)?r.list:lists[0].id;const save=()=>R.save(rs);
  const smart=()=>SMART[view];const L=()=>lists.find(l=>l.id===view);
  const body=h("div",{class:"rm-page"});k.content.append(body);
  const doneBtn=K.btn("eye","Show or hide completed",()=>{showDone=!showDone;Store.set("remShowDone",showDone);draw();});
  k.tools.append(K.group(doneBtn,K.btn("plus","New reminder",()=>{if(view==="done"){view="all";draw();}$(".rm-new input",body).focus();})));
  const sb=K.search("Search",v=>{q=v;draw(false,true);});
  function listForm(l){const o={name:l?l.name:"",c:l?l.c:K.COLORS[Math.floor(Math.random()*8)]};const sw=K.swatches(o.c,c=>o.c=c);K.ask(w,{title:l?"Edit List":"New List",input:o.name||"New List",ok:l?"Save":"Create",extra:sw}).then(n=>{if(!n)return;if(l){l.name=n;l.c=o.c;}else{l={id:"l"+K.id(),name:n,c:o.c};lists.push(l);view=l.id;}R.saveLists(lists);draw();});}
  function drawSide(){
    k.side.innerHTML="";k.side.append(sb);const g=h("div",{class:"rm-tiles"});
    Object.keys(SMART).forEach(id=>{const s=SMART[id];g.append(h("button",{class:"kx-tile"+(view===id?" sel":"")+(id==="done"?" wide":""),"data-id":id,style:"--c:"+s[2],onclick:()=>{view=id;draw();}},h("i",{html:ic(s[1],15,2.2)}),h("b",null,String(rs.filter(s[3]).length)),h("span",null,s[0])));});
    k.side.append(g,K.head("My Lists",()=>listForm(),"Add list"),...lists.map(l=>K.item({dot:l.c,label:l.name,count:rs.filter(r=>!r.d&&lid(r)===l.id).length||"",sel:view===l.id,fn:()=>{view=l.id;draw();},menu:()=>[{label:"Edit List…",fn:()=>listForm(l)},{label:"Delete List",disabled:lists.length<2,fn:async()=>{const n=rs.filter(r=>lid(r)===l.id).length;if(await K.ask(w,{title:"Delete “"+l.name+"”?",text:n?n+(n===1?" reminder":" reminders")+" in this list will be deleted too.":"This list is empty.",ok:"Delete",danger:true})){rs=rs.filter(r=>lid(r)!==l.id);lists=lists.filter(x=>x!==l);if(view===l.id)view="all";R.saveLists(lists);save();draw();}}}]})));
  }
  function details(r,anchor){
    const upd=()=>{delete r.told;save();draw();};const has=()=>!!r.due,timed=()=>!!r.due&&r.due.length>10;
    const dt=K.field("date",r.due?r.due.slice(0,10):"",v=>{if(v){r.due=v+(timed()?r.due.slice(10):"");upd();}}),tm=K.field("time",timed()?r.due.slice(11):"",v=>{if(v&&has()){r.due=r.due.slice(0,10)+"T"+v;upd();}});
    const note=K.field("area",r.note,v=>{r.note=v;save();draw();},"Notes");
    const tr=K.row("Time",h("span",{class:"kx-in"},tm,K.toggle(timed(),on=>{if(on){r.due=(r.due||today()).slice(0,10)+"T09:00";dt.value=r.due.slice(0,10);tm.value="09:00";dr.querySelector(".tg input").checked=true;}else if(r.due)r.due=r.due.slice(0,10);upd();})));
    const dr=K.row("Date",h("span",{class:"kx-in"},dt,K.toggle(has(),on=>{r.due=on?today():"";dt.value=r.due;if(!on){tm.value="";tr.querySelector(".tg input").checked=false;}upd();})));
    K.pop(anchor,[h("b",{class:"kx-pt"},r.t||"Reminder"),note,dr,tr,K.row("Flag",K.toggle(r.flag,on=>{r.flag=on;upd();})),K.row("List",K.select(lists.map(l=>[l.id,l.name]),lid(r),v=>{r.list=v;upd();})),h("div",{class:"kx-acts"},K.pill("Delete",()=>{rs=rs.filter(x=>x!==r);K.closePop();save();draw();},"red"),K.pill("Done",()=>K.closePop(),"primary"))],{width:290,beside:true});
  }
  function line(r){
    const l=lists.find(x=>x.id===lid(r));const t=h("input",{class:"rm-t",value:r.t,spellcheck:"false","aria-label":"Reminder"});
    t.addEventListener("change",()=>{const v=t.value.trim();if(v)r.t=v;else rs=rs.filter(x=>x!==r);save();draw();});t.addEventListener("keydown",e=>{if(e.key==="Enter")t.blur();});
    const c=h("button",{class:"rm-c"+(r.d?" on":""),style:"--c:"+l.c,title:r.d?"Mark as not completed":"Mark as completed",role:"checkbox","aria-checked":String(!!r.d),onclick:()=>{r.d=!r.d;r.doneAt=r.d?Date.now():0;c.classList.toggle("on",r.d);save();setTimeout(()=>{if(w.el.isConnected)draw();},r.d&&!showDone&&view!=="done"?420:0);}});
    const info=K.btn("info","Details",(e,b)=>details(r,b),"rm-i");
    const meta=[];if(!L()&&view!=="done"&&!(view==="all"&&lists.length>1))meta.push(h("span",null,l.name));if(r.due)meta.push(h("span",{class:R.overdue(r)?"late":""},R.label(r)));if(r.d&&r.doneAt)meta.push(h("span",null,"Completed "+D.rel(new Date(r.doneAt))));
    const el=h("div",{class:"rm-it"+(r.d?" done":""),"data-id":r.id},c,h("div",{class:"rm-b"},t,r.note?h("p",null,r.note):null,meta.length?h("small",null,meta):null),r.flag?h("i",{class:"rm-f",html:ic("flagf",14)}):null,info);
    el.addEventListener("contextmenu",e=>{if(e.target.matches("input:focus"))return;e.preventDefault();e.stopPropagation();const set=(d)=>()=>{r.due=d;delete r.told;save();draw();};OS.showMenu(null,[{label:"Due Today",fn:set(today())},{label:"Due Tomorrow",fn:set(D.day(D.add(new Date(),1)))},{label:"Remove Due Date",disabled:!r.due,fn:set("")},"-",{label:r.flag?"Remove Flag":"Flag",fn:()=>{r.flag=!r.flag;save();draw();}},{label:"Show Details",fn:()=>details(r,info)},"-",{label:"Delete",fn:()=>{rs=rs.filter(x=>x!==r);save();draw();}}],{x:e.clientX,y:e.clientY});});
    return el;
  }
  function draw(focus,keep){
    if(!keep)drawSide();const s=smart(),l=L();if(!s&&!l){view="all";return draw();}
    const color=l?l.c:s[2],ok=r=>(l?lid(r)===l.id:true)&&(!q||(r.t+" "+(r.note||"")).toLowerCase().includes(q.toLowerCase()));
    const open=rs.filter(r=>ok(r)&&(l?!r.d:s[3](r))),done=view!=="done"&&showDone?rs.filter(r=>ok(r)&&r.d):[];
    k.title(q?"Results":"");doneBtn.classList.toggle("on",showDone);doneBtn.disabled=view==="done";
    const top=body.scrollTop;body.innerHTML="";body.style.setProperty("--c",color);body.append(h("h1",{style:"color:"+color},l?l.name:s[0],h("span",null,String(open.length))));
    if(view==="sched"||view==="today"){open.sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:0);let last="";open.forEach(r=>{const g=r.due.slice(0,10)<today()?"Overdue":D.rel(D.parse(r.due));if(g!==last&&!(view==="today"&&g==="Today"&&!last)){body.append(h("h6",null,g));}last=g;body.append(line(r));});}
    else if(view==="done")open.sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).forEach(r=>body.append(line(r)));
    else if(view==="all"&&lists.length>1)lists.forEach(x=>{const g=open.filter(r=>lid(r)===x.id);if(g.length)body.append(h("h6",{style:"color:"+x.c},x.name),...g.map(line));});
    else open.forEach(r=>body.append(line(r)));
    if(view!=="done"){
      const inp=h("input",{class:"rm-t",placeholder:"New Reminder",spellcheck:"false","aria-label":"New reminder"}),hint=h("small");
      const read=()=>parseDue(inp.value);inp.addEventListener("input",()=>{const p=read();hint.textContent=p.due?"Due "+R.label(p):"";});
      const commit=()=>{const p=read();if(!p.t)return false;const r={id:K.id(),t:p.t,d:false,list:l?l.id:lists[0].id};if(p.due)r.due=p.due;else if(view==="today"||view==="sched")r.due=today();if(view==="flag")r.flag=true;rs.push(r);save();return true;};
      inp.addEventListener("keydown",e=>{if(e.key==="Enter"&&commit())draw(true);if(e.key==="Escape"){inp.value="";inp.blur();}});
      body.append(h("div",{class:"rm-it rm-new"},h("i",{class:"rm-c",style:"--c:"+color}),h("div",{class:"rm-b"},inp,hint)));if(focus)inp.focus();
      if(!open.length&&!done.length)body.append(h("div",{class:"kx-none"},q?"No results":view==="today"?"Nothing due today. Try “Call Sam tomorrow 5pm”.":"No reminders. Try “Call Sam tomorrow 5pm”."));
    }else if(!open.length)body.append(h("div",{class:"kx-none"},"No completed reminders"));else body.append(K.pill("Clear Completed",async()=>{if(await K.ask(w,{title:"Clear completed reminders?",text:"They will be deleted for good.",ok:"Clear",danger:true})){rs=rs.filter(r=>!r.d);save();draw();}}));
    if(done.length)body.append(h("h6",null,"Completed"),...done.map(line));body.scrollTop=focus?1e9:top;
  }
  K.live(w,"reminders:ext",()=>{rs=R.all();lists=R.lists();draw();});w.onclose=()=>{w.__closed=true;K.closePop();};
  draw();
}});

/* ==================== Calendar ====================
   mw.events [{id,t,s,e,all?,cal,loc?,note?,alert?,told?}]  s/e = "YYYY-MM-DDTHH:MM" (all-day: "YYYY-MM-DD", e inclusive)
   mw.cals   [{id,name,c,off?}]                                                                                          */
const C={
  all:()=>Store.get("events",[]), cals:()=>Store.get("cals",null)||[{id:"home",name:"Home",c:"#0a84ff"},{id:"work",name:"Work",c:"#34c759"},{id:"family",name:"Family",c:"#ff9500"}],
  save(v){Store.set("events",v);OS.emit("events");}
};
WM.register({id:"calendar",name:"Calendar",w:1060,h:680,bare:true,cls:"kx",mount(w,opts){
  const k=K.frame(w,{side:true,accent:"#ff3b30",cls:"cal"});let ev=C.all(),cals=C.cals(),view=Store.get("calView","month"),at=D.start(new Date()),mini=new Date(at),remOn=Store.get("calRem",true);
  const HOUR=48,seg=K.seg([["day","Day"],["week","Week"],["month","Month"]],view,v=>{view=v;Store.set("calView",v);draw();});
  const step=n=>{at=view==="month"?new Date(at.getFullYear(),at.getMonth()+n,1):D.add(at,n*(view==="week"?7:1));mini=new Date(at);draw();};
  k.tools.append(seg,K.group(K.btn("back","Previous",()=>step(-1)),K.pill("Today",()=>{at=D.start(new Date());mini=new Date(at);draw();},"flat"),K.btn("fwd","Next",()=>step(1))),K.btn("plus","New event",(e,b)=>{const d=new Date(),day=view==="month"&&(at.getMonth()!==d.getMonth()||at.getFullYear()!==d.getFullYear())?at:view==="day"?at:d;const s=new Date(day.getFullYear(),day.getMonth(),day.getDate(),Math.min(22,d.getHours()+1));edit(null,{s:D.stamp(s),e:D.stamp(new Date(+s+36e5))},b);}));
  const cal=id=>cals.find(c=>c.id===id)||cals[0],save=()=>C.save(ev);
  /* every visible item touching a day, including dated reminders */
  function on(day){const key=D.day(day);const out=ev.filter(e=>!cal(e.cal).off&&e.s.slice(0,10)<=key&&key<=endDay(e)).map(e=>({e,all:!!e.all||e.s.slice(0,10)!==endDay(e),c:cal(e.cal).c,t:e.t,s:e.s}));
    if(remOn)R.all().filter(r=>r.due&&r.due.slice(0,10)===key).forEach(r=>out.push({r,all:r.due.length<11,c:"#8e8e93",t:r.t,s:r.due,done:r.d}));
    return out.sort((a,b)=>(b.all-a.all)||(a.s<b.s?-1:a.s>b.s?1:0));}
  const endDay=e=>{const x=e.e.slice(0,10);return !e.all&&e.e.slice(11)==="00:00"&&x>e.s.slice(0,10)?D.day(D.add(D.parse(x),-1)):x;};  // an event ending at midnight does not spill into the next day
  function edit(e,init,anchor){
    const o=Object.assign({t:"",cal:(cals.find(c=>!c.off)||cals[0]).id,all:false,loc:"",note:"",alert:""},e||init);const isNew=!e;
    const t=K.field("text",o.t,v=>o.t=v,"New Event");t.classList.add("big");const err=h("small",{class:"kx-err"});
    const sd=K.field("date",o.s.slice(0,10),v=>{if(!v)return;const len=D.diff(D.parse(o.e),D.parse(o.s));o.s=v+o.s.slice(10);o.e=D.day(D.add(D.parse(v),len))+o.e.slice(10);ed.value=o.e.slice(0,10);}),st=K.field("time",o.s.slice(11),v=>{if(!v||o.all)return;const len=D.parse(o.e)-D.parse(o.s);o.s=o.s.slice(0,10)+"T"+v;o.e=D.stamp(new Date(+D.parse(o.s)+Math.max(9e5,len)));ed.value=o.e.slice(0,10);et.value=o.e.slice(11);});
    const ed=K.field("date",o.e.slice(0,10),v=>{if(v)o.e=v+o.e.slice(10);}),et=K.field("time",o.e.slice(11),v=>{if(v&&!o.all)o.e=o.e.slice(0,10)+"T"+v;});
    const all=K.toggle(o.all,v=>{o.all=v;if(v){o.s=o.s.slice(0,10);o.e=o.e.slice(0,10);}else{o.s+="T09:00";o.e+="T10:00";st.value="09:00";et.value="10:00";}st.style.display=et.style.display=v?"none":"";});st.style.display=et.style.display=o.all?"none":"";
    const done=()=>{if(o.e<o.s||(!o.all&&o.e===o.s)){err.textContent="The end must be after the start.";return;}if(!o.t.trim())o.t="New Event";delete o.told;if(isNew)ev.push(Object.assign({id:K.id()},o));else Object.assign(e,o,{told:0});save();K.closePop();draw();};
    K.pop(anchor,[t,K.field("text",o.loc,v=>o.loc=v,"Add Location"),K.row("All-day",all),K.row("Starts",h("span",{class:"kx-in"},sd,st)),K.row("Ends",h("span",{class:"kx-in"},ed,et)),K.row("Calendar",K.select(cals.map(c=>[c.id,c.name]),o.cal,v=>o.cal=v)),K.row("Alert",K.select([["","None"],["0","At time of event"],["5","5 minutes before"],["15","15 minutes before"],["60","1 hour before"],["1440","1 day before"]],String(o.alert),v=>o.alert=v)),K.field("area",o.note,v=>o.note=v,"Add Notes"),err,
      h("div",{class:"kx-acts"},isNew?K.pill("Cancel",()=>K.closePop()):K.pill("Delete",()=>{ev=ev.filter(x=>x!==e);save();K.closePop();draw();},"red"),K.pill(isNew?"Add":"Save",done,"primary"))],{width:318,beside:true,cls:"cal-pop"}).addEventListener("keydown",x=>{if(x.key==="Enter"&&x.target.tagName==="INPUT"){x.preventDefault();done();}});
    t.focus();if(!isNew)t.select();
  }
  const openItem=(x,el)=>{if(x.r){WM.open("reminders");return;}edit(x.e,null,el);};
  function chip(x,cls){const el=h("div",{class:"cal-i "+(cls||"")+(x.all?" all":"")+(x.done?" done":""),style:"--c:"+x.c,title:x.t,onclick:e=>{e.stopPropagation();openItem(x,el);},ondblclick:e=>e.stopPropagation()},x.all?null:h("i"),h("span",null,x.t),x.all||cls==="blk"?null:h("time",null,D.time(D.parse(x.s)).replace(":00","")));return el;}

  function month(){
    const y=at.getFullYear(),m=at.getMonth(),first=new Date(y,m,1),start=D.add(first,-first.getDay()),weeks=Math.ceil((first.getDay()+new Date(y,m+1,0).getDate())/7);
    const g=h("div",{class:"cal-mon",style:"--w:"+weeks});"Sun Mon Tue Wed Thu Fri Sat".split(" ").forEach(d=>g.append(h("div",{class:"wdh"},d)));
    for(let i=0;i<weeks*7;i++){const d=D.add(start,i),items=on(d),isT=D.diff(d,new Date())===0,room=weeks>5?2:3;
      const c=h("div",{class:"dc"+(d.getMonth()!==m?" out":"")+(d.getDay()%6===0?" we":""),"data-day":D.day(d),ondblclick:()=>edit(null,{s:D.day(d)+"T09:00",e:D.day(d)+"T10:00"},c)},h("span",{class:"n"+(isT?" today":"")},(d.getDate()===1&&!isT?d.toLocaleDateString("en-US",{month:"short"})+" ":"")+d.getDate()));
      const show=items.length>room?room-1:items.length;items.slice(0,show).forEach(x=>c.append(chip(x)));if(items.length>show)c.append(h("button",{class:"more",onclick:e=>{e.stopPropagation();at=d;mini=new Date(d);view="day";seg.set("day");draw();}},(items.length-show)+" more…"));
      g.append(c);}
    k.content.append(g);
  }
  /* side-by-side columns for overlapping timed events */
  function lanes(items){const min=s=>{const d=D.parse(s);return d.getHours()*60+d.getMinutes();};const a=items.map(x=>{const s=min(x.s),e=x.e?Math.max(s+22,x.e.e.slice(0,10)>x.s.slice(0,10)?1440:min(x.e.e)):s+22;return{x,s,e};}).sort((p,q)=>p.s-q.s||q.e-p.e);let grp=[],end=-1;const fin=()=>{const n=Math.max(1,...grp.map(o=>o.l+1));grp.forEach(o=>o.n=n);};
    a.forEach(o=>{if(o.s>=end){fin();grp=[];end=-1;}let l=0;while(grp.some(g=>g.l===l&&g.e>o.s))l++;o.l=l;grp.push(o);end=Math.max(end,o.e);});fin();return a;}
  function timeGrid(days){
    const now=new Date(),headr=h("div",{class:"tg-h"},h("div",{class:"gut"})),allr=h("div",{class:"tg-a"},h("div",{class:"gut"},"all-day")),grid=h("div",{class:"tg-g",style:"--hr:"+HOUR+"px"}),gut=h("div",{class:"gut"});
    for(let i=1;i<24;i++)gut.append(h("span",{style:"top:"+i*HOUR+"px"},new Date(2020,0,1,i).toLocaleTimeString("en-US",{hour:"numeric"})));grid.append(gut);
    days.forEach(d=>{const isT=D.diff(d,now)===0,items=on(d);
      headr.append(h("div",{class:"hd"+(isT?" today":""),onclick:()=>{if(view==="week"){at=d;mini=new Date(d);view="day";seg.set("day");draw();}}},d.toLocaleDateString("en-US",{weekday:days.length>1?"short":"long"})+" ",h("b",null,String(d.getDate()))));
      const al=h("div",{class:"al",ondblclick:()=>edit(null,{s:D.day(d),e:D.day(d),all:true},al)});items.filter(x=>x.all).forEach(x=>al.append(chip(x)));allr.append(al);
      const col=h("div",{class:"col"+(isT?" today":""),"data-day":D.day(d)});
      lanes(items.filter(x=>!x.all)).forEach(o=>{const el=chip(o.x,"blk");el.style.cssText+=";top:"+o.s/60*HOUR+"px;height:"+(Math.min(1440,o.e)-o.s)/60*HOUR+"px;left:calc("+o.l/o.n*100+"% + 1px);width:calc("+100/o.n+"% - 4px)";if(o.e-o.s>=45)el.append(h("small",null,D.time(D.parse(o.x.s))+(o.x.e&&o.x.e.loc?" · "+o.x.e.loc:"")));if(o.x.e)drag(el,o.x.e);col.append(el);});
      if(isT)col.append(h("div",{class:"nowl",style:"top:"+(now.getHours()*60+now.getMinutes())/60*HOUR+"px"}));
      draft(col,d);grid.append(col);});
    const sc=h("div",{class:"tg-s"},grid),box=h("div",{class:"cal-t",style:"--n:"+days.length},headr,allr,sc);k.content.append(box);box.style.setProperty("--sb",sc.offsetWidth-sc.clientWidth+"px");sc.scrollTop=keepTop!=null?keepTop:Math.max(0,((days.some(d=>D.diff(d,now)===0)?now.getHours():9)-2)*HOUR);sc.addEventListener("scroll",()=>keepTop=sc.scrollTop);
  }
  let keepTop=null;const snap=y=>Math.max(0,Math.min(1440,Math.round(y/HOUR*4)*15)),mk=(d,m)=>D.stamp(new Date(d.getFullYear(),d.getMonth(),d.getDate(),0,m));
  function draft(col,d){col.addEventListener("pointerdown",e=>{if(e.button||e.target!==col)return;const r=col.getBoundingClientRect(),a=Math.floor((e.clientY-r.top)/HOUR*2)*30;let b=a+60,moved=false;const el=h("div",{class:"cal-i blk ghost",style:"--c:"+cal((cals.find(c=>!c.off)||cals[0]).id).c},h("span",null,"New Event"));const put=()=>{el.style.top=Math.min(a,b)/60*HOUR+"px";el.style.height=Math.max(15,Math.abs(b-a))/60*HOUR+"px";};
      const mv=x=>{if(!moved&&Math.abs(x.clientY-e.clientY)<5)return;if(!moved){moved=true;col.append(el);}b=snap(x.clientY-r.top);put();};
      const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);if(!moved)return;const lo=Math.min(a,b),hi=Math.max(lo+15,Math.max(a,b));edit(null,{s:mk(d,lo),e:mk(d,hi)},el);const t=setInterval(()=>{if(!$(".cal-pop")){clearInterval(t);el.remove();}},200);};addEventListener("pointermove",mv);addEventListener("pointerup",up);});
    col.addEventListener("dblclick",e=>{if(e.target!==col)return;const a=Math.min(1380,Math.floor((e.clientY-col.getBoundingClientRect().top)/HOUR*2)*30);edit(null,{s:mk(d,a),e:mk(d,a+60)},{x:e.clientX,y:e.clientY});});}
  function drag(el,e){el.addEventListener("pointerdown",x=>{if(x.button)return;const y0=x.clientY,top=el.offsetTop;let moved=false,col=el.parentElement;const mv=p=>{if(!moved&&Math.hypot(p.clientY-y0,p.clientX-x.clientX)<5)return;moved=true;el.classList.add("moving");el.style.top=snap(top+p.clientY-y0)/60*HOUR+"px";const over=document.elementsFromPoint(p.clientX,p.clientY).find(n=>n.classList&&n.classList.contains("col")&&w.el.contains(n));if(over&&over!==col){col=over;over.append(el);}};
      const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);if(!moved)return;const len=D.parse(e.e)-D.parse(e.s),s=D.parse(mk(D.parse(col.dataset.day),Math.min(1425,snap(el.offsetTop))));e.s=D.stamp(s);e.e=D.stamp(new Date(+s+len));e.told=0;el.addEventListener("click",c=>{c.stopImmediatePropagation();},{capture:true,once:true});save();setTimeout(draw,0);};addEventListener("pointermove",mv);addEventListener("pointerup",up);});}
  function drawSide(){
    k.side.innerHTML="";k.side.append(K.head("Calendars",()=>{let c="#af52de";K.ask(w,{title:"New Calendar",input:"New Calendar",ok:"Create",extra:K.swatches(c,v=>c=v)}).then(n=>{if(n){cals.push({id:"c"+K.id(),name:n,c});Store.set("cals",cals);draw();}});},"Add calendar"));
    const box=(c,name,onv,fn,menu)=>{const el=h("div",{class:"kx-it cal-c"+(onv?" on":""),style:"--c:"+c,role:"checkbox","aria-checked":String(onv),tabindex:"0",onclick:fn},h("i",{class:"cb",html:ic("check",11,3.4)}),h("span",null,name));if(menu)el.addEventListener("contextmenu",e=>{e.preventDefault();e.stopPropagation();OS.showMenu(null,menu,{x:e.clientX,y:e.clientY});});return el;};
    cals.forEach(c=>k.side.append(box(c.c,c.name,!c.off,()=>{c.off=!c.off;Store.set("cals",cals);draw();},[{label:"Edit Calendar…",fn:()=>{let col=c.c;K.ask(w,{title:"Edit Calendar",input:c.name,ok:"Save",extra:K.swatches(col,v=>col=v)}).then(n=>{if(n){c.name=n;c.c=col;Store.set("cals",cals);draw();}});}},{label:"Delete Calendar",disabled:cals.length<2,fn:async()=>{const n=ev.filter(e=>e.cal===c.id).length;if(await K.ask(w,{title:"Delete “"+c.name+"”?",text:n?n+(n===1?" event":" events")+" will be deleted too.":"This calendar has no events.",ok:"Delete",danger:true})){ev=ev.filter(e=>e.cal!==c.id);cals=cals.filter(x=>x!==c);Store.set("cals",cals);save();draw();}}}])));
    k.side.append(box("#8e8e93","Reminders",remOn,()=>{remOn=!remOn;Store.set("calRem",remOn);draw();}),h("div",{class:"kx-gap"}));
    const y=mini.getFullYear(),m=mini.getMonth(),f=new Date(y,m,1),st=D.add(f,-f.getDay()),g=h("div",{class:"cal-mini"},h("div",{class:"mh"},h("b",null,mini.toLocaleDateString("en-US",{month:"long",year:"numeric"})),K.btn("back","Previous month",()=>{mini=new Date(y,m-1,1);drawSide();}),K.btn("fwd","Next month",()=>{mini=new Date(y,m+1,1);drawSide();})));
    "SMTWTFS".split("").forEach(d=>g.append(h("small",null,d)));for(let i=0;i<42;i++){const d=D.add(st,i),isT=D.diff(d,new Date())===0;g.append(h("button",{class:(d.getMonth()!==m?"out":"")+(isT?" today":"")+(D.diff(d,at)===0&&view!=="month"?" at":"")+(on(d).length?" has":""),onclick:()=>{at=d;mini=new Date(d);draw();}},String(d.getDate())));}
    k.side.append(g);
  }
  function draw(){
    K.closePop();drawSide();k.content.innerHTML="";const ws=D.add(at,-at.getDay()),we=D.add(ws,6);
    k.title(view==="week"&&ws.getMonth()!==we.getMonth()?ws.toLocaleDateString("en-US",{month:"short",year:ws.getFullYear()!==we.getFullYear()?"numeric":undefined})+" – "+we.toLocaleDateString("en-US",{month:"short",year:"numeric"}):view==="day"?at.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}):at.toLocaleDateString("en-US",{month:"long",year:"numeric"}));
    if(view==="month")month();else timeGrid(view==="day"?[at]:Array.from({length:7},(_,i)=>D.add(ws,i)));
  }
  const iv=setInterval(()=>{const l=$(".nowl",k.content);if(l){const n=new Date();l.style.top=(n.getHours()*60+n.getMinutes())/60*HOUR+"px";}},30000);
  K.live(w,"reminders",()=>{if(remOn)draw();});w.onclose=()=>{w.__closed=true;clearInterval(iv);K.closePop();};
  draw();
}});

/* ---------- reminders + event alerts, while the desktop is open ---------- */
function alerts(){
  if(document.hidden&&!window.Notification)return;const now=new Date();
  const rs=R.all();let ch=false;
  rs.forEach(r=>{if(r.d||!r.due||r.told)return;const t=D.parse(r.due);if(r.due.length<11)t.setHours(9);const late=now-t;if(late<0)return;r.told=1;ch=true;if(late>432e5)return;
    OS.notify({title:"Reminder",body:r.t,icon:"reminders",sticky:true,actions:[{label:"Later",fn:()=>upd(r.id,x=>{x.due=D.stamp(new Date(Date.now()+36e5));delete x.told;})},{label:"Complete",cls:"primary",fn:()=>upd(r.id,x=>{x.d=true;x.doneAt=Date.now();})}]});});
  if(ch){Store.set("reminders",rs);OS.emit("reminders:ext");}
  const ev=C.all();let ce=false;ev.forEach(e=>{if(e.told||e.alert===""||e.alert==null)return;const s=D.parse(e.s);if(e.all)s.setHours(9);if(now<s-e.alert*6e4)return;e.told=1;ce=true;if(now-s>18e5)return;OS.notify({title:e.t,body:(e.all?"All day":D.time(s))+(e.loc?" · "+e.loc:""),icon:"calendar",timeout:12000,onclick:()=>WM.open("calendar")});});
  if(ce)Store.set("events",ev);
}
function upd(id,f){const rs=R.all(),r=rs.find(x=>x.id===id);if(!r)return;f(r);R.save(rs);OS.emit("reminders:ext");}
setInterval(()=>{if(window.OS&&OS.notify)alerts();},15000);

/* ==================== Contacts ====================  mw.contacts [{id,name,phone,email,id2,company?,note?,fav?}]   id2 = Messages/FaceTime ID on this site */
WM.register({id:"contacts",name:"Contacts",w:820,h:560,bare:true,cls:"kx",mount(w){
  const k=K.frame(w,{side:true,accent:"#0a84ff",cls:"ct"});let cs=Store.get("contacts",[]),cur="me",q="",editing=false;
  const save=()=>Store.set("contacts",cs);const sb=K.search("Search",v=>{q=v;list();});const box=h("div");k.side.append(sb,box);
  k.tools.append(K.btn("plus","New contact",()=>{const n={id:K.id(),name:"",phone:"",email:"",id2:""};cs.push(n);cur=n.id;editing=true;draw();}));
  const me=()=>({id:"me",name:OS.userName(),id2:window.Comms&&Comms.myId||"",email:window.Account&&Account.user&&Account.user.email||""});
  function list(){
    box.innerHTML="";const row=c=>{const el=h("div",{class:"kx-it ct-r"+(c.id===cur?" sel":""),role:"button",tabindex:"0",onclick:()=>{if(editing)finish();cur=c.id;draw();}},K.avatar(c.name||"?",28),h("span",null,c.name||"New Contact",c.id==="me"?h("small",null,"My Card"):null),c.fav?h("em",{html:ic("star",13)}):null);return el;};
    const m=cs.filter(c=>!q||[c.name,c.phone,c.email,c.company].join(" ").toLowerCase().includes(q.toLowerCase())).sort((a,b)=>(a.name||"~").localeCompare(b.name||"~"));
    if(!q)box.append(row(me()));const f=m.filter(c=>c.fav);if(f.length&&!q){box.append(K.head("Favorites"),...f.map(row));}
    let last="";m.forEach(c=>{const L=/^[a-z]/i.test(c.name)?c.name[0].toUpperCase():"#";if(L!==last){box.append(K.head(L));last=L;}box.append(row(c));});if(!m.length)box.append(h("div",{class:"kx-none"},q?"No results":"Add a contact with +"));
  }
  function finish(){editing=false;const c=cs.find(x=>x.id===cur);if(c&&![c.name,c.phone,c.email,c.id2,c.company].some(v=>(v||"").trim())){cs=cs.filter(x=>x!==c);cur="me";}else if(c&&!c.name.trim())c.name=c.company||c.email||c.phone||"No Name";save();}
  function draw(){
    list();k.content.innerHTML="";const c=cur==="me"?me():cs.find(x=>x.id===cur);if(!c){cur="me";return draw();}k.title(cur==="me"?"My Card":"");
    const page=h("div",{class:"ct-p"});k.content.append(page);
    if(editing){
      const f=(key,l,type)=>{const i=K.field(type||"text",c[key],v=>{c[key]=v;save();if(key==="name")list();},l);i.addEventListener("keydown",e=>{if(e.key==="Enter"&&type!=="area"){finish();draw();}});return K.row(l,i,"wide");};
      page.append(h("div",{class:"ct-h"},K.avatar(c.name||"?",96)),h("div",{class:"ct-card"},f("name","Name"),f("company","Company"),f("phone","Phone","tel"),f("email","Email","email"),f("id2","Messages ID"),f("note","Notes","area")),h("div",{class:"kx-acts"},K.pill("Delete Contact",async()=>{if(await K.ask(w,{title:"Delete “"+(c.name||"this contact")+"”?",ok:"Delete",danger:true})){cs=cs.filter(x=>x!==c);cur="me";editing=false;save();draw();}},"red"),K.pill("Done",()=>{finish();draw();},"primary")));
      if(!c.name)$("input",page).focus();return;}
    const act=(i,l,on,fn)=>h("button",{class:"ct-a",disabled:!on,onclick:fn},h("i",{html:ic(i,20)}),l);
    const open=u=>{const a=h("a",{href:u});document.body.append(a);a.click();a.remove();};
    page.append(...[h("div",{class:"ct-h"},K.avatar(c.name,96),h("h1",null,c.name),c.company?h("p",null,c.company):null),
      cur==="me"?null:h("div",{class:"ct-as"},act("message","message",c.id2,()=>WM.open("messages",{convo:c.id2})),act("phone","call",c.id2||c.phone,()=>c.id2?Comms.startCall(c.id2,"audio"):open("tel:"+c.phone.replace(/[^\d+*#]/g,""))),act("video","video",c.id2,()=>Comms.startCall(c.id2,"video")),act("mail","mail",c.email,()=>WM.open("mail",{to:c.email}))),
      h("div",{class:"ct-card"},[["phone",c.phone],["email",c.email],["Messages, FaceTime and Phone ID",c.id2],["notes",c.note]].filter(x=>x[1]).map(([l,v])=>h("div",{class:"ct-f"},h("small",null,l),h("div",null,v)))),
      cur==="me"?h("p",{class:"ct-n"},"Share your ID so friends can message or call you from this site. Your name comes from System Settings."):h("div",{class:"kx-acts"},K.pill(c.fav?"Remove from Favorites":"Add to Favorites",()=>{c.fav=!c.fav;save();draw();}),K.pill("Edit",()=>{editing=true;draw();},"primary"))].filter(Boolean));
    if(!$(".ct-f",page))$(".ct-card",page).replaceWith(h("p",{class:"ct-n"},cur==="me"?"Your ID appears here once you are connected.":"No details yet. Choose Edit to add some."));
  }
  K.live(w,"profile",()=>{if(cur==="me"&&!editing)draw();});w.onclose=()=>{if(editing)finish();w.__closed=true;};
  draw();
}});

/* ==================== Mail ====================
   A web page cannot receive mail by itself, so this is an honest composer: drafts are kept here and Send hands the message to
   the visitor's own mail app or webmail.  mw.mailDrafts [{id,to,subj,body,ts,sent?}]                                       */
const WEBMAIL=[["Gmail","https://mail.google.com/mail/?view=cm&fs=1&to={to}&su={s}&body={b}","https://mail.google.com/"],["Outlook","https://outlook.live.com/mail/0/deeplink/compose?to={to}&subject={s}&body={b}","https://outlook.live.com/mail/"],["Yahoo Mail","https://compose.mail.yahoo.com/?to={to}&subject={s}&body={b}","https://mail.yahoo.com/"]];
WM.register({id:"mail",name:"Mail",w:980,h:600,bare:true,cls:"kx",mount(w,opts){
  const k=K.frame(w,{side:true,accent:"#0a84ff",cls:"ml"});let ms=Store.get("mailDrafts",[]),box="draft",cur=null,q="";
  const BOX={inbox:["Inbox","tray",()=>[]],draft:["Drafts","note",()=>ms.filter(m=>!m.sent)],sent:["Sent","send",()=>ms.filter(m=>m.sent)]};
  const list=h("div",{class:"nt-list"}),page=h("div",{class:"ml-page"});k.content.append(list,page);const save=()=>Store.set("mailDrafts",ms);
  k.tools.append(K.group(K.btn("trash","Delete",()=>{if(!cur)return;ms=ms.filter(m=>m.id!==cur);cur=null;save();draw();}),K.btn("compose","New message",()=>compose())),K.search("Search",v=>{q=v;draw();}));
  function compose(to){const m={id:K.id(),to:to||"",subj:"",body:"",ts:Date.now()};ms.unshift(m);box="draft";cur=m.id;save();draw();const f=$(to?".ml-s":".ml-to",page);if(f)f.focus();}
  const valid=t=>t.split(/[,;]\s*/).filter(Boolean).every(a=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.trim()))&&!!t.trim();
  function send(m,tpl){
    if(!valid(m.to)){const e=$(".kx-err",page);e.textContent="Enter a valid email address in the To field.";$(".ml-to",page).focus();return;}
    const E=encodeURIComponent,to=m.to.split(/[,;]\s*/).filter(Boolean).map(s=>E(s.trim())).join(",");
    if(tpl)window.open(tpl.replace("{to}",to).replace("{s}",E(m.subj)).replace("{b}",E(m.body)),"_blank","noopener");else{const a=h("a",{href:"mailto:"+to+"?subject="+E(m.subj)+"&body="+E(m.body.replace(/\n/g,"\r\n"))});document.body.append(a);a.click();a.remove();}
    m.sent=Date.now();m.ts=Date.now();box="sent";save();draw();
  }
  function draw(){
    k.side.innerHTML="";k.side.append(K.head("Mailboxes"),...Object.keys(BOX).map(b=>K.item({icon:BOX[b][1],color:"var(--kx-ac)",label:BOX[b][0],count:BOX[b][2]().length||"",sel:box===b,fn:()=>{box=b;const l=BOX[b][2]();cur=l[0]?l[0].id:null;draw();}})),K.head("Webmail"),...WEBMAIL.map(m=>K.item({icon:"globe",label:m[0],fn:()=>window.open(m[2],"_blank","noopener")})));
    const l=BOX[box][2]().filter(m=>!q||(m.to+m.subj+m.body).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.ts-a.ts);k.title(BOX[box][0],box==="inbox"?"":l.length+(l.length===1?" message":" messages"));list.style.display=box==="inbox"?"none":"";list.innerHTML="";
    l.forEach(m=>{const d=new Date(m.ts);list.append(h("div",{class:"nt-it"+(m.id===cur?" sel":""),onclick:()=>{cur=m.id;draw();}},h("b",null,m.to||"No Recipient"),h("em",null,m.subj||"No Subject"),h("span",null,h("time",null,D.diff(d,new Date())===0?D.time(d):D.rel(d)),m.body||"No content")));});if(!l.length)list.append(h("div",{class:"kx-none"},q?"No results":box==="sent"?"Nothing sent yet":"No drafts"));
    page.innerHTML="";
    if(box==="inbox"){page.append(K.empty("mail","Your inbox lives with your mail provider","This desktop can write messages and hand them to your mail app, but it can’t receive mail. Open your provider to read it.",h("div",{class:"kx-acts c"},WEBMAIL.map(m=>K.pill("Open "+m[0],()=>window.open(m[2],"_blank","noopener"))))));return;}
    const m=ms.find(x=>x.id===cur);if(!m){page.append(K.empty("mail","No Message Selected",null,K.pill("New Message",()=>compose(),"primary")));return;}
    const upd=key=>v=>{m[key]=v;m.ts=Date.now();save();refresh();};const refresh=K.debounce(()=>{const it=$(".nt-it.sel",list);if(it){it.children[0].textContent=m.to||"No Recipient";it.children[1].textContent=m.subj||"No Subject";}},120);
    if(m.sent){page.append(h("div",{class:"ml-read"},h("h1",null,m.subj||"No Subject"),h("p",null,"To: "+m.to),h("p",{class:"ml-hand"},"Handed to your mail app "+D.rel(new Date(m.sent)).toLowerCase()+" at "+D.time(new Date(m.sent))+". This desktop can’t confirm delivery."),h("div",{class:"ml-b"},m.body)));return;}
    const ids="ml"+m.id,to=K.field("text",m.to,upd("to"),"name@example.com");to.classList.add("ml-to");to.setAttribute("list",ids);const s=K.field("text",m.subj,upd("subj"));s.classList.add("ml-s");const b=K.field("area",m.body,upd("body"),"Write your message…");b.classList.add("ml-body");
    page.append(h("div",{class:"ml-c"},h("datalist",{id:ids},Store.get("contacts",[]).filter(c=>c.email).map(c=>h("option",{value:c.email},c.name))),h("label",{class:"ml-f"},h("span",null,"To:"),to),h("label",{class:"ml-f"},h("span",null,"Subject:"),s),b,h("div",{class:"ml-foot"},h("small",{class:"kx-err"}),h("div",{class:"kx-acts"},K.pill("Send with…",(e,x)=>OS.showMenu(x,WEBMAIL.map(p=>({label:p[0],fn:()=>send(m,p[1])})))),K.pill("Send",()=>send(m),"primary")))));
  }
  w.onopen=o=>{if(o&&o.to)compose(o.to);};w.onclose=()=>{ms=ms.filter(m=>m.to||m.subj||m.body);save();};
  if(opts&&opts.to)compose(opts.to);else{const d=BOX.draft[2]();cur=d[0]?d[0].id:null;draw();}
}});
/* today's timeline for the desktop calendar widget */
window.CalendarApp={today(){const now=new Date(),key=D.day(now),cs=C.cals();
  return C.all().filter(e=>{const c=cs.find(x=>x.id===e.cal)||cs[0];return !c.off&&e.s.slice(0,10)<=key&&key<=e.e.slice(0,10)&&(e.all||D.parse(e.e)>now);}).map(e=>({t:e.t,s:e.s,c:(cs.find(x=>x.id===e.cal)||cs[0]).c,when:e.all||e.s.slice(0,10)<key?"All day":D.time(D.parse(e.s))}))
    .concat(R.all().filter(r=>!r.d&&r.due&&r.due.slice(0,10)===key).map(r=>({t:r.t,s:r.due,c:"#8e8e93",when:r.due.length>10?D.time(D.parse(r.due)):"Reminder"}))).sort((a,b)=>a.s<b.s?-1:1);}};
window.Reminders={parse:parseDue,add(text){const p=parseDue(text);if(!p.t)return null;const rs=R.all(),r={id:K.id(),t:p.t,d:false};if(p.due)r.due=p.due;rs.push(r);R.save(rs);OS.emit("reminders:ext");return Object.assign({label:p.due?R.label(p):""},r);}};
})();
