/* Virtual Machine: free in-browser x86 PC emulator (v86, BSD-2) — runs entirely in your browser tab */
(function(){
const CDN="https://cdn.jsdelivr.net/npm/v86@0.5.494/";
const BIOS="assets/v86/bios/"; /* the npm package ships no bios/ folder, so the BIOS files are bundled here */
const IMG="https://i.copy.sh/";
const OSES=[
 {id:"linux",name:"Linux (Buildroot)",desc:"Tiny Linux with a shell — boots in seconds",kind:"bzimage",url:IMG+"buildroot-bzimage68.bin",mem:128,cmd:"tsc=reliable mitigations=off random.trust_cpu=on",size:"~5 MB"},
 {id:"kolibri",name:"KolibriOS",desc:"Small graphical desktop OS, very fast",kind:"fda",url:IMG+"kolibri.img",mem:64,size:"~1.4 MB"},
 {id:"dsl",name:"Linux 4 (live ISO)",desc:"Live Linux CD (text mode)",kind:"cdrom",url:IMG+"linux4.iso",mem:128,size:"~7 MB"},
 {id:"freedos",name:"FreeDOS",desc:"Classic DOS",kind:"fda",url:IMG+"freedos722.img",mem:32,size:"~1 MB"},
 {id:"win95",name:"Windows 95",desc:"Boots from a hosted disk image; downloads only what it needs. First boot takes a minute or two",kind:"hda",url:IMG+"windows95-v3/.img",hsize:471859200,chunk:262144,mem:64,size:"streams"},
 {id:"win98",name:"Windows 98",desc:"Hosted disk image, cold boot (slow the first time)",kind:"hda",url:IMG+"windows98/.img",hsize:314572800,chunk:262144,mem:128,size:"streams"},
 {id:"reactos",name:"ReactOS",desc:"Free Windows-compatible OS (XP-era look). Heavy: needs ~512 MB",kind:"hda",url:IMG+"reactos-v3/.img",hsize:734003200,chunk:1048576,mem:512,acpi:true,size:"streams"}
];
let libP=null;
function loadLib(){if(window.V86||window.V86Starter)return Promise.resolve();
  return libP||(libP=new Promise((res,rej)=>{const s=document.createElement("script");s.src=CDN+"build/libv86.js";s.onload=res;s.onerror=()=>{libP=null;rej(new Error("Couldn't download the emulator (v86) — check your connection or a content blocker."));};document.head.append(s);}));}
WM.register({id:"vm",name:"Virtual Machine",w:860,h:620,toolbar:true,cat:"Utilities",mount(w){
  let emu=null,cur=null;
  w.body.style.cssText="flex-direction:column;background:#0b0b0d;position:relative;overflow:hidden";
  const scr=h("div",{class:"vm-screen"},h("div"),h("canvas"));
  const pick=h("div",{class:"vm-pick"});
  const stat=h("div",{class:"vm-stat"},"Ready");
  const bar=h("div",{class:"vm-bar"});
  const btn=(t,fn)=>h("button",{class:"btn vm-b",onclick:fn},t);
  const bStop=btn("Stop",()=>stop()),bPause=btn("Pause",()=>{if(!emu)return;if(emu.is_running()){emu.stop();bPause.textContent="Resume";}else{emu.run();bPause.textContent="Pause";}}),bShot=btn("Fullscreen",()=>{(scr.requestFullscreen||scr.webkitRequestFullscreen||(()=>{})).call(scr);}),bCad=btn("Ctrl+Alt+Del",()=>emu&&emu.keyboard_send_scancodes([0x1d,0x38,0xe0,0x53,0xe0,0xd3,0xb8,0x9d]));
  bar.append(bStop,bPause,bCad,bShot,stat);
  w.body.append(pick,scr,bar);
  const file=h("input",{type:"file",accept:".iso,.img,.bin,.dsk",style:"display:none",onchange:e=>{const f=e.target.files[0];if(f)boot({id:"custom",name:f.name,kind:/\.iso$/i.test(f.name)?"cdrom":/\.bin$/i.test(f.name)?"bzimage":"fda",file:f,mem:256});}});
  OSES.forEach(o=>pick.append(h("div",{class:"vm-card",onclick:()=>boot(o)},h("div",{class:"vm-t"},o.name),h("div",{class:"vm-d"},o.desc),h("div",{class:"vm-s"},o.size+" download"))));
  pick.append(h("div",{class:"vm-card alt",onclick:()=>file.click()},h("div",{class:"vm-t"},"Open disk image…"),h("div",{class:"vm-d"},"Boot your own .iso / .img from this computer"),h("div",{class:"vm-s"},"Stays in your browser")),file);
  pick.append(h("div",{class:"vm-note"},"Free and open source (v86). Runs a 32-bit x86 PC inside this tab — no account, nothing is uploaded. Click the screen to type; the mouse is captured while it's focused."));
  function ui(running){pick.style.display=running?"none":"";scr.style.display=running?"":"none";bar.style.display=running?"":"none";}
  function setStat(t,err){stat.textContent=t;stat.classList.toggle("err",!!err);}
  function stop(){try{emu&&emu.destroy();}catch(e){}emu=null;cur=null;ui(false);$("canvas",scr)&&$("canvas",scr).getContext&&0;bPause.textContent="Pause";}
  async function boot(o){
    ui(true);setStat("Loading emulator…");cur=o;
    try{await loadLib();}catch(e){setStat(e.message,true);return;}
    const V=window.V86||window.V86Starter;
    const src=o.kind==="hda"?null:(o.file?{buffer:await o.file.arrayBuffer()}:{url:o.url,async:false});
    const cfg={wasm_path:CDN+"build/v86.wasm",memory_size:o.mem*1024*1024,vga_memory_size:8*1024*1024,screen_container:scr,
      bios:{url:BIOS+"seabios.bin"},vga_bios:{url:BIOS+"vgabios.bin"},autostart:true};
    if(o.kind==="hda"){cfg.hda={url:o.url,size:o.hsize,async:true,fixed_chunk_size:o.chunk,use_parts:true};if(o.acpi)cfg.acpi=true;}else if(o.kind==="cdrom")cfg.cdrom=src;else if(o.kind==="fda")cfg.fda=src;else{cfg.bzimage=src;cfg.cmdline=o.cmd||"tsc=reliable";}
    try{emu=new V(cfg);}catch(e){setStat("Failed to start: "+e.message,true);return;}
    setStat("Downloading "+o.name+"…");
    emu.add_listener("download-progress",e=>{if(e.file_name&&e.total)setStat("Downloading "+e.file_name.split("/").pop()+" — "+Math.round(e.loaded/e.total*100)+"%");});
    emu.add_listener("download-error",e=>{setStat("Couldn't download "+(e.file_name||"image").split("/").pop()+". The image host may be blocked or offline.",true);});
    emu.add_listener("emulator-ready",()=>setStat(o.name+" — running"));
    emu.add_listener("emulator-started",()=>setStat(o.name+" — running"));
  }
  ui(false);
  w.onclose=()=>{try{emu&&emu.destroy();}catch(e){}};
}});
})();
