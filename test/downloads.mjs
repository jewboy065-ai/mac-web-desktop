// Game downloads: nothing is downloaded by default, download page, progress, stop/resume, errors, offline play, update, delete, Minecraft versions, Chess.
// Usage: node test/downloads.mjs [chromium|webkit]
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {boot,sfx} from "./h.mjs";
const which=process.argv[2]||"chromium";const S=sfx(which);const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const OUT=fileURLToPath(new URL("../shots/",import.meta.url));fs.mkdirSync(OUT,{recursive:true});
const reqs=[];
const {b,ctx,page,errs}=await boot(which,{pre:p=>{p.on("request",r=>{const u=new URL(r.url());if(/^\/(games|melon-sandbox)\//.test(u.pathname))reqs.push(u.pathname);});}});
const ev=(f,a)=>page.evaluate(f,a);
const until=(f,a,ms=20000)=>page.waitForFunction(f,a,{timeout:ms}).then(()=>true,()=>false);
const gm=id=>`.window[data-app="${id}"] .gm`;
await ev(()=>Games.ready);

/* ---------- the default ---------- */
let man="";try{man=execFileSync(process.execPath,[fileURLToPath(new URL("../tools/games-manifest.mjs",import.meta.url)),"--check"]).toString().trim();}catch(e){man=String(e.stdout||e).trim();}
ok("games/manifest.json matches the files in games/",/is current/.test(man),man);
/* "webproxy" sits in the Games folder but is a link to a site, so there is nothing to download */
const all=await ev(()=>Object.values(WM.apps).filter(a=>a.cat==="Games"&&a.id!=="webproxy").map(a=>[a.id,Games.can(a.id),Games.state(a.id)]));
ok("Every game can be downloaded and none is by default",all.length>20&&all.every(x=>x[1]&&x[2]==="none"),all.length+" games; "+JSON.stringify(all.filter(x=>!x[1]||x[2]!=="none")));
ok("No Minecraft version is downloaded by default",await ev(()=>["26.2","1.12","1.8","1.5.2"].every(v=>Games.state("minecraft-"+v)==="none"&&Games.size("minecraft-"+v)>1e7)));
ok("Starting the desktop fetches only the list of games",reqs.every(r=>r==="/games/manifest.json"),reqs.join(","));
await ev(()=>{OS.launchpad(true);});await page.locator('#launchpad .lp-item[data-id="@games"]').click();await page.waitForTimeout(500);
ok("Launchpad marks them as not downloaded",await ev(()=>{const i=[...document.querySelectorAll(".lp-fgrid .lp-item")].filter(x=>x.dataset.id!=="webproxy");return i.length>20&&i.every(x=>x.dataset.gm==="none"&&/Not downloaded/.test(x.title));}));
await page.screenshot({path:OUT+"games-folder"+S+".png"});await ev(()=>OS.launchpad(false));

/* ---------- open, download, play ---------- */
reqs.length=0;await ev(()=>{WM.open("game-snake");});await page.waitForSelector(gm("game-snake"));
ok("Opening a game shows its download page with the size",await ev(s=>/Snake/.test(document.querySelector(s).textContent)&&/3 KB/.test(document.querySelector(s+" .gm-l").textContent)&&document.querySelector(s+" .gm-b").textContent==="Download",gm("game-snake")));
await page.waitForTimeout(500);ok("…and does not fetch the game",reqs.length===0&&!await page.$('.window[data-app=game-snake] iframe'),reqs.join(","));
const swHit=page.waitForResponse(r=>/\/games\/arcade\/snake\.html$/.test(r.url())&&r.request().resourceType()==="document",{timeout:15000}).catch(()=>null);
await page.click(gm("game-snake")+" .gm-b");const hit=await swHit;
ok("After the download the game starts by itself",await until(()=>{const f=document.querySelector('.window[data-app=game-snake] iframe');return f&&f.contentDocument&&f.contentDocument.querySelector("canvas");}));
ok("The game is served from the saved copy, not the server",!!hit&&hit.fromServiceWorker());

/* ---------- a bigger game: progress, stop, resume ---------- */
let hold=true;await ctx.route(/\/games\/doom\/doom\.html/,async r=>{if(hold)await new Promise(f=>setTimeout(f,4000));await r.continue().catch(()=>{});});
await ev(()=>{WM.open("doom");});await page.click(gm("doom")+" .gm-b");
ok("A running download shows progress and a Stop button",await until(s=>document.querySelector(s).dataset.s==="busy"&&/ of 6\.1 MB/.test(document.querySelector(s+" .gm-l").textContent)&&document.querySelector(s+" .gm-a").textContent==="Stop",gm("doom")));
await page.click(gm("doom")+" .gm-a");
ok("Stop ends it and leaves nothing behind",await until(async()=>Games.state("doom")==="none"&&!(await caches.has("mw-game-doom"))));
hold=false;
/* many files: stop half way, then resume without fetching the finished ones again */
let n=0,gate=60;await ctx.route(/\/games\/bouncetales\//,async r=>{if(++n>gate)await new Promise(f=>setTimeout(f,60000));await r.continue().catch(()=>{});});
await ev(()=>{WM.open("bouncetales");});await page.click(gm("bouncetales")+" .gm-b");
await until(()=>{const j=Games.job("bouncetales");return j&&j.got>0&&Games.progress("bouncetales")>0;});await page.waitForTimeout(1500);
await page.click(gm("bouncetales")+" .gm-a");
ok("A stopped download can be resumed",await until(s=>Games.state("bouncetales")==="part"&&document.querySelector(s+" .gm-b").textContent==="Resume Download"&&/stopped at \d+%/.test(document.querySelector(s+" .gm-l").textContent),gm("bouncetales")),await ev(s=>document.querySelector(s+" .gm-l").textContent,gm("bouncetales")));
await page.screenshot({path:OUT+"game-download"+S+".png"});
const total=JSON.parse(fs.readFileSync(new URL("../games/manifest.json",import.meta.url))).bouncetales.files.length;
const kept=await ev(async()=>(await(await caches.open("mw-game-bouncetales")).keys()).length);
await page.reload();await page.waitForFunction(()=>window.WM&&window.Games&&window.Siri);await ev(()=>Games.ready);
ok("…also after a reload",kept>10&&await ev(()=>Games.state("bouncetales")==="part"),kept+" files kept");
n=0;gate=1e9;ok("Resuming finishes the game",await ev(()=>Games.install("bouncetales")));
ok("…and fetches only the missing files",n===total-kept,n+" fetched, "+kept+" kept, "+total+" in all");

/* ---------- errors ---------- */
let broken=true;await ctx.route(/\/games\/alleycat\/index\.wasm/,r=>broken?r.fulfill({status:404,body:"no"}):r.continue());
await ev(()=>{WM.open("alleycat");});await page.click(gm("alleycat")+" .gm-b");
ok("A failed download says why and offers to try again",await until(s=>/404/.test(document.querySelector(s+" .gm-l").textContent)&&document.querySelector(s+" .gm-b").textContent==="Try Again",gm("alleycat")),await ev(s=>document.querySelector(s+" .gm-l").textContent,gm("alleycat")));
broken=false;await page.click(gm("alleycat")+" .gm-b");
ok("Trying again works",await until(()=>Games.has("alleycat")&&!!document.querySelector('.window[data-app=alleycat] iframe')));
await ev(()=>WM.list().forEach(w=>WM.close(w)));

/* ---------- kept, and playable without the server ---------- */
await ev(()=>Games.install("doom"));await page.reload();await page.waitForFunction(()=>window.WM&&window.Games&&window.Siri);await ev(()=>Games.ready);
ok("Downloads survive a reload",await ev(()=>["game-snake","doom","alleycat","bouncetales"].every(i=>Games.state(i)==="ready")));
await ctx.route(/\/games\/(?!manifest)/,r=>r.abort());
await ev(()=>{WM.open("doom");});
ok("DOOM starts from the saved copy with the server out of reach",await until(()=>{try{const c=document.querySelector('.window[data-app=doom] iframe').contentDocument.getElementById("screen");const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let k=0;for(let i=0;i<d.length;i+=997)if(d[i])k++;return k>50;}catch(e){return false;}},null,30000));
const rg=await ev(async()=>{const f=document.querySelector('.window[data-app=doom] iframe').contentWindow;const r=await f.fetch("doom.html",{headers:{range:"bytes=0-14"}});return [r.status,(await r.text()).length,r.headers.get("content-range")];});
ok("Byte ranges work for saved files (audio needs them)",rg[0]===206&&rg[1]===15&&/^bytes 0-14\/\d+$/.test(rg[2]),JSON.stringify(rg));
await ctx.unroute(/\/games\/(?!manifest)/);

/* ---------- update ---------- */
await ev(()=>{WM.list().forEach(w=>WM.close(w));const g=Store.get("games",{});g["game-snake"].v="old";Store.set("games",g);WM.open("game-snake");});
ok("A changed game offers an update, and the old version still plays",await until(s=>document.querySelector(s+" .gm-b").textContent==="Update"&&document.querySelector(s+" .gm-a").textContent==="Play This Version",gm("game-snake")));
await page.click(gm("game-snake")+" .gm-b");ok("Updating makes it current",await until(()=>Games.state("game-snake")==="ready"));

/* ---------- delete ---------- */
await ev(()=>{localStorage.setItem("my-save","42");WM.open("settings",{pane:"general/storage"});});
ok("System Settings › General › Storage lists the downloads",await until(()=>[...document.querySelectorAll(".window[data-app=settings] .set-row b")].filter(b=>["DOOM","Bounce Tales","Alley Cat","Snake"].includes(b.textContent)).length===4));
await page.screenshot({path:OUT+"games-storage"+S+".png"});
page.once("dialog",d=>d.accept());await page.locator(".window[data-app=settings] .set-row",{hasText:"DOOM"}).locator("button").click();
ok("Deleting frees the files and keeps saves",await until(async()=>Games.state("doom")==="none"&&!(await caches.has("mw-game-doom"))&&localStorage.getItem("my-save")==="42"));
await ev(()=>WM.list().forEach(w=>WM.close(w)));

/* ---------- Chess and Minecraft ---------- */
ok("Chess has no code on the page before its download",await ev(()=>!window.ChessGame));
await ev(()=>{WM.open("chess");});await page.click(gm("chess")+" .gm-b");
ok("Chess plays after its download",await until(()=>document.querySelectorAll('.window[data-app=chess] .ch-board > *').length>=64)&&await ev(()=>WM.byApp("chess")[0].chess.play("e2","e4")));
await ev(()=>{WM.open("minecraft");});await page.selectOption(".mc-sel","1.8");
ok("The Minecraft launcher offers the version as a download",await until(()=>document.querySelector(".mc-play b").textContent==="DOWNLOAD"&&/17 MB/.test(document.querySelector(".mc-pv").textContent)));
await page.click(".mc-play");await until(()=>Games.progress("minecraft-1.8")>0);await page.screenshot({path:OUT+"minecraft-download"+S+".png"});
ok("When it is done the button says PLAY; other versions are untouched",await until(()=>document.querySelector(".mc-play b").textContent==="PLAY",null,60000)&&await ev(()=>Games.state("minecraft-1.12")==="none"));
await page.click(".mc-play");ok("PLAY opens the downloaded version",await until(()=>{const f=document.querySelector(".mc-frame");return f&&/1\.8\.html$/.test(f.src);}));
await ev(()=>{WM.list().forEach(w=>WM.close(w));WM.open("minecraft-game",{ver:"1.12"});});
ok("A version that is not here cannot be opened around the launcher",await until(()=>!!document.querySelector('.window[data-app=minecraft-game] .gm')&&!document.querySelector(".mc-frame")));

/* ---------- App Store ---------- */
await ev(()=>{WM.list().forEach(w=>WM.close(w));OS.settings.appSource={appstore:"builtin"};WM.open("appstore");});await page.locator('.window[data-app=appstore] .kx-it',{hasText:"Play"}).click();
const row=page.locator(".as-r",{has:page.locator("b",{hasText:/^Tetris$/})});ok("The built-in App Store says Get",await row.locator("button").textContent()==="Get");
await row.locator("button").click();ok("…then Open once it is downloaded",await until(()=>[...document.querySelectorAll(".as-r")].some(r=>r.querySelector("b").textContent==="Tetris"&&r.querySelector("button").textContent==="Open")));
await page.screenshot({path:OUT+"games-appstore"+S+".png"});

const pe=errs.filter(e=>/^PAGEERR/.test(e));ok("No page errors",pe.length===0,pe.slice(0,3).join(" | "));
console.log(which+": "+res.filter(Boolean).length+"/"+res.length+" passed");await b.close();process.exit(res.every(Boolean)?0:1);
