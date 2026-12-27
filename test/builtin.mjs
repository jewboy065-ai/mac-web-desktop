// The built-in apps (js/kit.js, js/apps-personal.js, js/apps-everyday.js) and the Apple site switch and fallback (js/appleweb.js).
// Usage: node test/builtin.mjs [chromium|webkit]      Weather, map tiles and place search are answered by the test, not the network.
import {boot} from "./h.mjs";
const which=process.argv[2]||"chromium";const res=[];
const ok=(n,p,d="")=>{res.push(!!p);console.log((p?"PASS ":"FAIL ")+n+(d?"  — "+d:""));};
const iso=d=>d.toISOString().slice(0,16),day0=new Date();day0.setUTCHours(0,0,0,0);const rng=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const wx=u=>{const n=(new URL(u).searchParams.get("latitude")||"0").split(",").length;const one={utc_offset_seconds:0,current:{time:iso(new Date()),temperature_2m:61,relative_humidity_2m:50,apparent_temperature:59,is_day:1,precipitation:0,weather_code:2,wind_speed_10m:7,wind_direction_10m:200,wind_gusts_10m:12,surface_pressure:1015,pressure_msl:1015,dew_point_2m:45,cloud_cover:40,visibility:16000},
  hourly:{time:rng(240,i=>iso(new Date(+day0+i*36e5))),temperature_2m:rng(240,()=>60),weather_code:rng(240,()=>2),is_day:rng(240,()=>1),precipitation_probability:rng(240,()=>10),visibility:rng(240,()=>16000)},
  daily:{time:rng(10,i=>iso(new Date(+day0+i*864e5)).slice(0,10)),weather_code:rng(10,()=>61),temperature_2m_max:rng(10,()=>70),temperature_2m_min:rng(10,()=>50),sunrise:rng(10,i=>iso(new Date(+day0+i*864e5+7*36e5))),sunset:rng(10,i=>iso(new Date(+day0+i*864e5+18*36e5))),uv_index_max:rng(10,()=>4),precipitation_probability_max:rng(10,()=>30),precipitation_sum:rng(10,()=>0)}};return n>1?rng(n,()=>one):one;};
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==","base64");
const {b,ctx,page,errs}=await boot(which,{ctx:{timezoneId:"America/Chicago"},pre:async(p,c)=>{
  await c.route(/\/\/api\.open-meteo\.com/,r=>r.fulfill({json:wx(r.request().url())}));await c.route(/geocoding-api\.open-meteo/,r=>r.fulfill({json:{results:[{name:"Oslo",country:"Norway",latitude:59.9,longitude:10.7}]}}));
  await c.route(/tile\.openstreetmap/,r=>r.fulfill({contentType:"image/png",body:png}));await c.route(/nominatim/,r=>r.fulfill({json:[{name:"Dealey Plaza",display_name:"Dealey Plaza, Dallas, Texas",lat:"32.7788",lon:"-96.8083"}]}));}});
const ev=(f,a)=>page.evaluate(f,a);const until=(f,a,ms=8000)=>page.waitForFunction(f,a,{timeout:ms}).then(()=>true,()=>false);
const W=id=>`.window[data-app="${id}"] `;const open=async(id,o)=>{await ev(([i,o])=>{WM.open(i,o);},[id,o||{}]);await page.waitForTimeout(250);};
const closeAll=async()=>{await ev(()=>{Kit.closePop();document.querySelectorAll(".banner").forEach(x=>x.remove());WM.list().forEach(w=>WM.close(w));});await page.waitForTimeout(220);};
const get=k=>ev(k=>Store.get(k,null),k);
const reload=async()=>{await page.reload();await page.waitForFunction(()=>window.WM&&window.Siri&&document.querySelector(".glass-bg"));await page.waitForTimeout(500);};
await ev(()=>{OS.settings.appSource={maps:"builtin",music:"builtin",tv:"builtin",appstore:"builtin"};OS.saveSettings();});

/* ---------- Notes ---------- */
await open("notes",{create:true});await page.click(W("notes")+".nt-ed");await page.keyboard.type("Trip list\nTent");await page.waitForTimeout(400);
ok("Notes: a new note is saved while typing",(await get("notes")).some(n=>/^Trip list\nTent/.test(n.text)));
await page.click(W("notes")+'.kx-btn[title*="hecklist"]');await page.keyboard.press("End");await page.keyboard.press("Enter");await page.keyboard.type("Stove");await page.waitForTimeout(400);
ok("Notes: checklists",await ev(s=>document.querySelectorAll(s+".nt-ed .nt-ck>li").length===2,W("notes")));
await ev(()=>{const n=Store.get("notes",[]);n[0].html='<div onclick="window.__x=1">Safe</div><img src=x onerror="window.__x=1"><script>window.__x=1<\/script><a href="javascript:window.__x=1">bad</a>';n[0].text="Safe";Store.set("notes",n);OS.emit("notes");});await page.waitForTimeout(400);
ok("Notes: saved HTML cannot run code",await ev(s=>{const e=document.querySelector(s+".nt-ed");return !window.__x&&!e.querySelector("img,script,[onclick]")&&![...e.querySelectorAll("a")].some(a=>/^javascript/i.test(a.getAttribute("href")||""))&&/Safe/.test(e.textContent);},W("notes")));
const at0=await page.locator(W("notes")).boundingBox();await page.mouse.move(at0.x+130,at0.y+20);await page.mouse.down();await page.mouse.move(at0.x+190,at0.y+60,{steps:5});await page.mouse.up();
const at1=await page.locator(W("notes")).boundingBox();ok("Windows drag by the strip above the sidebar",Math.abs(at1.x-at0.x-60)<4&&Math.abs(at1.y-at0.y-40)<4);
await closeAll();

/* ---------- Reminders ---------- */
const P=s=>ev(s=>Reminders.parse(s),s);const plus=n=>ev(n=>Kit.D.day(Kit.D.add(new Date(),n)),n);
ok("Reminders: “Call mom tomorrow 5pm” is understood",JSON.stringify(await P("Call mom tomorrow 5pm"))===JSON.stringify({t:"Call mom",due:await plus(1)+"T17:00"}),JSON.stringify(await P("Call mom tomorrow 5pm")));
ok("Reminders: ordinary text is left alone",(await P("Buy 5 apples")).due===""&&(await P("Read chapter 12 at home")).t==="Read chapter 12 at home");
await open("reminders");await page.fill(W("reminders")+".rm-new input","Water plants tomorrow");await page.keyboard.press("Enter");await page.waitForTimeout(200);
const wp=(await get("reminders")).find(r=>r.t==="Water plants");ok("Reminders: typed in and saved with its date",!!wp&&wp.due===await plus(1),JSON.stringify(wp));
await page.click(W("reminders")+`.rm-it[data-id="${wp.id}"] .rm-c`);await page.waitForTimeout(200);ok("Reminders: ticking completes it",(await get("reminders")).find(r=>r.id===wp.id).d===true);
await ev(()=>Reminders.add("Pay rent today"));await page.waitForTimeout(200);ok("Reminders: one added elsewhere (Siri) appears in the open window",await ev(s=>[...document.querySelectorAll(s+".rm-t")].some(i=>i.value==="Pay rent"),W("reminders")));
await closeAll();

/* ---------- Calendar ---------- */
await open("calendar");await page.click(W("calendar")+'.kx-btn[title="New event"]');await page.keyboard.type("Dentist");
await page.locator(".cal-pop .kx-field[type=date]").nth(1).fill("2020-01-01");await page.click(".cal-pop .kx-pill.primary");ok("Calendar: an event cannot end before it starts",/end must be after/.test(await page.textContent(".cal-pop .kx-err")));
const td=await plus(0);await page.locator(".cal-pop .kx-field[type=date]").first().fill(td);await page.locator(".cal-pop .kx-field[type=time]").first().fill("23:00"); // moving the start moves the end with it
await page.locator(".cal-pop .kx-field[type=date]").nth(1).fill(td);await page.locator(".cal-pop .kx-field[type=time]").nth(1).fill("23:45");await page.click(".cal-pop .kx-pill.primary");await page.waitForTimeout(300);
const de=(await get("events")||[]).find(e=>e.t==="Dentist");ok("Calendar: event saved",!!de&&de.s===td+"T23:00"&&de.e===td+"T23:45",JSON.stringify(de));
ok("Calendar: shown in the month",await ev(s=>[...document.querySelectorAll(s+".cal-i")].some(x=>/Dentist/.test(x.textContent)),W("calendar")));
ok("Calendar: today’s list for the desktop widget has it",await ev(()=>CalendarApp.today().some(x=>x.t==="Dentist"&&x.when==="11:00 PM")));
await page.locator(W("calendar")+".cal-i",{hasText:"Dentist"}).click();await page.locator(".cal-pop .kx-pill.red").click();await page.waitForTimeout(200);ok("Calendar: event deleted",!(await get("events")).some(e=>e.t==="Dentist"));
await closeAll();

/* ---------- Contacts and Mail ---------- */
await open("contacts");ok("Contacts: no stray text on your own card",!/null|undefined/.test(await page.textContent(W("contacts")+".ct-p")));
await page.click(W("contacts")+'.kx-btn[title="New contact"]');await page.locator(W("contacts")+".ct-card input").first().fill("Ada Park");await page.locator(W("contacts")+".kx-pill.primary").click();await page.waitForTimeout(200);
ok("Contacts: added and listed",(await get("contacts")).some(c=>c.name==="Ada Park")&&await ev(s=>/Ada Park/.test(document.querySelector(s+".kx-side").textContent),W("contacts")));await closeAll();
await open("mail",{to:"ada@example.com"});await page.waitForTimeout(200);ok("Mail: opens a draft to an address",(await get("mailDrafts")||[]).some(m=>m.to==="ada@example.com"));await closeAll();

/* ---------- Weather ---------- */
await open("weather");ok("Weather: conditions and ten days",await until(s=>/61°/.test(document.querySelector(s+".kx-main").textContent)&&/10-Day/i.test(document.querySelector(s+".kx-main").textContent),W("weather")));
await page.fill(W("weather")+".kx-search input","Oslo");await page.locator(W("weather")+".kx-it",{hasText:"Oslo"}).first().click();ok("Weather: a city can be added",await until(()=>(Store.get("wxCities",[])||[]).some(c=>c.name==="Oslo")));await closeAll();

/* ---------- Clock ---------- */
await ev(()=>OS.startTimer(90000));await open("clock",{tab:"timer"});ok("Clock: shows a timer started elsewhere",/1:(30|29|28)/.test(await page.textContent(W("clock")+".kx-main")));await ev(()=>OS.stopTimer());
await ev(()=>{const n=new Date();Store.set("alarms",[{id:1,t:Kit.p2(n.getHours())+":"+Kit.p2(n.getMinutes()),days:[],label:"Tea",on:true}]);});ok("Clock: an alarm rings and a one-time alarm turns off",await until(()=>[...document.querySelectorAll(".banner")].some(b=>/Tea/.test(b.textContent))&&Store.get("alarms",[])[0].on===false,null,4000));await closeAll();

/* ---------- Maps ---------- */
await open("maps",{q:"dealey plaza"});ok("Maps: search drops a pin",await until(s=>document.querySelector(s+".mp-pin")&&/Dealey Plaza/.test(document.querySelector(s+".mp-c").textContent),W("maps")));
await page.locator(W("maps")+".mp-c .kx-pill",{hasText:/Save/}).click();ok("Maps: place saved",(await get("mapPins")||[]).some(p=>p.name==="Dealey Plaza"));await closeAll();

/* ---------- Shortcuts, Photos, Videos ---------- */
await open("shortcuts");const dark=await ev(()=>document.documentElement.classList.contains("dark"));await page.locator(W("shortcuts")+".sq-t",{hasText:"Toggle Dark Mode"}).click();ok("Shortcuts: one runs",await until(d=>document.documentElement.classList.contains("dark")!==d,dark));await page.locator(W("shortcuts")+".sq-t",{hasText:"Toggle Dark Mode"}).click();await closeAll();
await open("photos");ok("Photos: pictures load",await until(s=>{const i=[...document.querySelectorAll(s+".kx-content img")];return i.length>0&&i.every(x=>x.complete&&x.naturalWidth);},W("photos")));await closeAll();
await open("tv");ok("Videos: opens",!!await page.$(W("tv")+".vd-h"));await closeAll();

/* ---------- kept after a reload ---------- */
await reload();ok("Everything is still here after a reload",await ev(()=>Store.get("notes",[]).some(n=>n.text==="Safe")&&Store.get("reminders",[]).some(r=>r.t==="Pay rent")&&Store.get("contacts",[]).some(c=>c.name==="Ada Park")&&Store.get("mapPins",[]).length===1&&Store.get("wxCities",[]).length>=1));

/* ---------- Apple's sites: default, switch, fallback ---------- */
await ev(()=>{delete OS.settings.appSource;OS.saveSettings();SafariProxy.state.ok=false;SafariProxy.state.checked=true;});
await open("notes");ok("Notes is the built-in app by default",!!await page.$(W("notes")+".nt-ed")&&!await page.$(W("notes")+"iframe"));await closeAll();
await ev(()=>{SafariProxy.check=async()=>SafariProxy.state;});await open("maps");ok("Maps falls back to the built-in app when Apple’s site cannot load, and says so",await until(()=>!!document.querySelector(".window[data-app=maps] .mp-m")&&[...document.querySelectorAll(".banner")].some(b=>/built-in/.test(b.textContent)&&/Try Again/.test(b.textContent))));await closeAll();
const menu=id=>ev(i=>{const w=WM.open(i);const base={View:[]};return w.def.menus(w,base).View.filter(x=>x.label).map(x=>x.label);},id);
ok("The View menu offers the other version",(await menu("notes")).some(l=>/Use iCloud Notes/.test(l))&&(await menu("maps")).some(l=>/Apple’s Maps Website/.test(l)));await closeAll();

const pe=errs.filter(e=>/^PAGEERR/.test(e));ok("No page errors",pe.length===0,pe.slice(0,3).join(" | "));
console.log(which+": "+res.filter(Boolean).length+"/"+res.length+" passed");await b.close();process.exit(res.every(Boolean)?0:1);
