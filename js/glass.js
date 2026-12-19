/* Liquid Glass engine.
 * Every .glass element gets:
 *  - backdrop-filter: blur(18px+) saturate(180%)  (+ -webkit- prefix; real backdrop, Chrome + Safari)
 *  - a .glass-bg child: a clone of the wallpaper positioned to line up with the real wallpaper, bent at the edges by
 *    an inline SVG filter (feImage lens map + feDisplacementMap) via plain CSS filter:url(). Safari ignores
 *    backdrop-filter:url(), but it does honour filter:url() on normal elements, so refraction is identical in both.
 *  - a .glass-tint child: the white tint (alpha driven by the Ultraclear<->Tinted slider), above the clone.
 */
(function(){
const NS="http://www.w3.org/2000/svg", XL="http://www.w3.org/1999/xlink";
const KEY="mw.glass2";
const DEFAULT_T=0.35;            // clearer default: alpha ~0.45, blur ~10px. Range -1 (Ultra Clear) .. 1 (Tinted)           // rgba(255,255,255,0.72) chrome
const defs=document.getElementById("lg-defs");
const items=new Map(); let uid=0, t=DEFAULT_T, scale=45;
const root=document.documentElement;
const canvasOK=(()=>{try{const c=document.createElement("canvas");return !!(c.getContext&&c.getContext("2d")&&c.toDataURL);}catch(e){return false;}})();
/* Blur-only fallback: Firefox does not reliably apply SVG filters (feImage lens maps) to large HTML layers, and ?refraction=off forces it.
 * Windows/dock/menus then keep the real backdrop blur + clone/tint with no edge bending; the Settings slider still drives alpha + blur. */
const noRefr=!canvasOK||/Firefox\//.test(navigator.userAgent)||/[?&]refraction=off\b/.test(location.search)||!(window.CSS&&CSS.supports&&CSS.supports("filter","url(#x)"));
if(noRefr) root.classList.add("no-refraction");
/* Chromium can run the lens (feDisplacementMap) on the live backdrop itself: backdrop-filter:url(#lens). Then glass bends and blurs whatever is really
 * behind it (other windows, widgets, menus), not just the wallpaper. Safari cannot do that, so it keeps the wallpaper-clone path; ?refraction=clone forces that path. */
const bdOK=!noRefr&&/Chrome\//.test(navigator.userAgent)&&!/[?&]refraction=clone\b/.test(location.search)&&!!(window.CSS&&CSS.supports&&CSS.supports("backdrop-filter","url(#x) blur(1px)"));
if(bdOK) root.classList.add("bd-refr");
const LENS_MAX=260000; /* px area; bigger glass (windows) keeps a plain blurred backdrop so dragging stays smooth */
const lerp=(a,b,x)=>a+(b-a)*x;
const mapCache=new Map();
let wpSize={w:1600,h:900};

/* Ultraclear (t=0): alpha .25, displacement scale 45.  Tinted (t=1): alpha .82, blur 24px, weak displacement. */
function apply(){
  const s=root.style;
  const seg=(a,b,c,u)=>u<0?lerp(a,b,u+1):lerp(b,c,u); // u=-1 Ultra Clear, 0 Ultraclear, 1 Tinted
  const alpha=seg(.08,.25,.82,t), blur=seg(3,7,17,t);
  scale=seg(55,45,8,t);
  s.setProperty("--glass-alpha",alpha.toFixed(3));
  s.setProperty("--glass-blur",blur.toFixed(2)+"px");
  s.setProperty("--glass-scale",scale.toFixed(1));
  s.setProperty("--disp-scale",scale.toFixed(1));
  s.setProperty("--ga-up",Math.min(.96,alpha+.12).toFixed(3));s.setProperty("--ga-mid",(alpha*.7).toFixed(3));s.setProperty("--ga-cc",(alpha*.6).toFixed(3));
  s.setProperty("--glass-clone-op",seg(.98,.95,.55,t).toFixed(3));
  s.setProperty("--glass-clone-blur",lerp(0,2.5,t).toFixed(2)+"px");
  root.dataset.glassT=t.toFixed(3);
  items.forEach(it=>{ (it.ds||[]).forEach(d=>d.el.setAttribute("scale",(scale*d.m).toFixed(1))); });
  generic.setAttribute("scale",(scale*.3).toFixed(1));
}
const generic=document.getElementById("liquid-glass").querySelector("feDisplacementMap");

/* wallpaper "cover" geometry shared by #wallpaper and every clone */
function setWallpaperSize(w,h){wpSize={w,h};layoutWp();}
function layoutWp(){
  const vw=innerWidth,vh=innerHeight,k=Math.max(vw/wpSize.w,vh/wpSize.h),W=wpSize.w*k,H=wpSize.h*k;
  const s=root.style;s.setProperty("--wp-w",W.toFixed(1)+"px");s.setProperty("--wp-h",H.toFixed(1)+"px");
  s.setProperty("--wp-x",((vw-W)/2).toFixed(1)+"px");s.setProperty("--wp-y",((vh-H)*.5).toFixed(1)+"px");
}

/* Refraction profile via Snell's law over a convex-squircle bezel.
   Technique adapted from archisvaze/liquid-glass (MIT). Returns samples 0..1 where
   index 0 is the outer edge (strongest bend) and the last is the flat interior (none). */
const _prof={};
function refractionProfile(thick,bezel,ior,S=48){
  const key=thick+"|"+bezel+"|"+ior; if(_prof[key])return _prof[key];
  const surf=x=>Math.pow(1-Math.pow(1-x,4),.25), eta=1/ior, out=[];
  for(let i=0;i<S;i++){
    const x=i/S,y=surf(x),dx=1e-4,d=(surf(x+dx)-y)/dx,m=Math.hypot(d,1),nx=-d/m,ny=-1/m;
    const dot=ny,kk=1-eta*eta*(1-dot*dot);
    if(kk<0){out.push(0);continue;}
    const sq=Math.sqrt(kk),rx=-(eta*dot+sq)*nx,ry=eta-(eta*dot+sq)*ny;
    out.push(rx*((y*bezel+thick)/ry));
  }
  const mx=Math.max(1e-6,...out.map(Math.abs));
  return _prof[key]=out.map(v=>Math.abs(v)/mx);
}
function profAt(pr,t){const f=Math.min(.999,Math.max(0,t))*(pr.length-1),i=Math.floor(f);return pr[i]+(pr[Math.min(pr.length-1,i+1)]-pr[i])*(f-i);}

/* lens displacement map for a w×h rounded rect: vectors point inward near the edge */
function lensMap(w,h,r,dock){
  const key="s"+w+"x"+h+"x"+r+(dock?"d":"");
  if(mapCache.has(key)) return mapCache.get(key);
  const k=(w*h>140000)?.5:1, cw=Math.max(2,Math.round(w*k)), ch=Math.max(2,Math.round(h*k));
  const c=document.createElement("canvas"); c.width=cw; c.height=ch;
  const g=c.getContext("2d"), img=g.createImageData(cw,ch), d=img.data;
  const pr=refractionProfile(dock?26:30,dock?40:34,dock?2.4:1.9);
  const rr=Math.min(r*k,Math.min(cw,ch)/2), b=dock?Math.min(Math.min(cw,ch)*.5,34*k):Math.min(34*k,Math.min(cw,ch)*.4);
  const hx=cw/2, hy=ch/2, ex=hx-rr, ey=hy-rr;
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
    const px=x+.5-hx, py=y+.5-hy, qx=Math.abs(px)-ex, qy=Math.abs(py)-ey;
    let sd,nx,ny;
    if(qx>0&&qy>0){const l=Math.hypot(qx,qy)||1;sd=l-rr;nx=qx/l*Math.sign(px);ny=qy/l*Math.sign(py);}
    else if(qx>qy){sd=qx-rr;nx=Math.sign(px);ny=0;} else {sd=qy-rr;nx=0;ny=Math.sign(py);}
    const depth=-sd, i=(y*cw+x)*4;
    let vx=0,vy=0;
    if(depth>=0&&depth<b){let f=profAt(pr,depth/b);if(dock){const end=Math.max(0,Math.min(1,(Math.abs(px)-(hx-64*k))/(64*k)));f=Math.min(1,f*(1+1.1*end*end));}vx=-nx*f;vy=-ny*f;}
    d[i]=Math.round(128+127*vx);d[i+1]=Math.round(128+127*vy);d[i+2]=128;d[i+3]=255;
  }
  g.putImageData(img,0,0);
  const url=c.toDataURL("image/png");
  if(mapCache.size>40)mapCache.delete(mapCache.keys().next().value);
  mapCache.set(key,url);return url;
}

/* position of an element's padding box relative to the viewport, ignoring transforms */
function offsetOf(el){
  let x=el.clientLeft||0,y=el.clientTop||0,e=el;
  while(e&&e!==document.body){x+=e.offsetLeft;y+=e.offsetTop;const p=e.offsetParent;if(p&&p!==document.body){x+=p.clientLeft;y+=p.clientTop;}e=p;}
  return{x,y};
}
function ensure(){items.forEach((it,n)=>{if(it.bg.parentNode!==n){n.insertBefore(it.tint,n.firstChild);n.insertBefore(it.bg,n.firstChild);}});}
function place(n,it){const o=offsetOf(n);it.bg.style.setProperty("--ox",o.x+"px");it.bg.style.setProperty("--oy",o.y+"px");}
function sync(el){
  ensure();const list=[];
  if(el&&el.classList&&el.classList.contains("glass"))list.push(el);
  if(el&&el.querySelectorAll)el.querySelectorAll(".glass").forEach(n=>list.push(n));
  for(const n of list){const it=items.get(n);if(it)place(n,it);}
}
function syncAll(){ensure();items.forEach((it,n)=>place(n,it));}

function rebuild(n,it,force){
  if(!canvasOK||noRefr||!n.isConnected)return;
  const w=n.offsetWidth,h=n.offsetHeight; if(!w||!h)return;
  const r=parseFloat(getComputedStyle(n).borderTopLeftRadius)||0;
  const key=w+"x"+h+"x"+Math.round(r); if(!force&&key===it.key)return; it.key=key;
  const url=lensMap(w,h,r,it.dock);
  it.img.setAttribute("href",url); it.img.setAttributeNS(XL,"xlink:href",url);
  if(bdOK){n.style.setProperty("--bd-fid","url(#"+it.fid+")");n.classList.toggle("bd-lens",w*h<=LENS_MAX);return;}
  it.bg.style.filter="url(#"+it.fid+") blur("+(it.dock?"calc(var(--dock-gt, 0) * 5px)":"var(--glass-clone-blur)")+")";
}
function attach(n){
  if(items.has(n)||n.querySelector(":scope>.glass-bg"))return;
  const bg=document.createElement("div"); bg.className="glass-bg"; bg.setAttribute("aria-hidden","true");
  const tint=document.createElement("div"); tint.className="glass-tint"; tint.setAttribute("aria-hidden","true");
  n.insertBefore(tint,n.firstChild); n.insertBefore(bg,n.firstChild);
  const fid="lg-"+(++uid), it={bg,tint,fid,key:""};
  if(canvasOK&&!noRefr){
    const f=document.createElementNS(NS,"filter"); f.setAttribute("id",fid);
    f.setAttribute("x","0");f.setAttribute("y","0");f.setAttribute("width","1");f.setAttribute("height","1");
    f.setAttribute("color-interpolation-filters","sRGB");
    const img=document.createElementNS(NS,"feImage"); img.setAttribute("preserveAspectRatio","none"); img.setAttribute("result","map");
    const mk=(tag,at)=>{const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);return e;};
    f.appendChild(img);it.ds=[];it.dock=n.classList.contains("glass-dock");
    if(it.dock){ // edge-weighted lens + chromatic fringing: three displacement maps, one per colour channel, screen-blended
      const chans=["1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0","0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0","0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"];
      [1,1.1,1.24].forEach((m,i)=>{const d=mk("feDisplacementMap",{"in":"SourceGraphic",in2:"map",scale:(scale*m*4.1).toFixed(1),xChannelSelector:"R",yChannelSelector:"G",result:"d"+i});f.appendChild(d);f.appendChild(mk("feColorMatrix",{"in":"d"+i,type:"matrix",values:chans[i],result:"c"+i}));it.ds.push({el:d,m:m*3.2});});
      f.appendChild(mk("feBlend",{"in":"c0",in2:"c1",mode:"screen",result:"rg"}));f.appendChild(mk("feBlend",{"in":"rg",in2:"c2",mode:"screen"}));
    }else{
      const disp=mk("feDisplacementMap",{"in":"SourceGraphic",in2:"map",scale:scale.toFixed(1),xChannelSelector:"R",yChannelSelector:"G"});f.appendChild(disp);it.ds.push({el:disp,m:1});
    }
    defs.appendChild(f);
    it.f=f;it.img=img;if(it.dock)n.style.setProperty("--dock-fid",fid);
    it.ro=new ResizeObserver(()=>{clearTimeout(it.to);it.to=setTimeout(()=>{rebuild(n,it);place(n,it);},(it.key||it.dock)?140:0);});
    it.ro.observe(n);
  }
  items.set(n,it);place(n,it);
  requestAnimationFrame(()=>rebuild(n,it));
}
function detach(n){const it=items.get(n);if(!it)return;it.ro&&it.ro.disconnect();it.f&&it.f.remove();items.delete(n);}
function scan(node){if(node.nodeType!==1)return;if(node.classList.contains("glass"))attach(node);node.querySelectorAll&&node.querySelectorAll(".glass").forEach(attach);}
function unscan(node){if(node.nodeType!==1)return;if(items.has(node))detach(node);node.querySelectorAll&&node.querySelectorAll(".glass").forEach(detach);}
new MutationObserver(ms=>{for(const m of ms){m.addedNodes.forEach(scan);m.removedNodes.forEach(n=>{if(!n.isConnected)unscan(n);});}}).observe(document.documentElement,{childList:true,subtree:true});
addEventListener("resize",()=>{clearTimeout(Glass._rt);Glass._rt=setTimeout(()=>{layoutWp();syncAll();},50);});

/* Interactive specular: the glass under the pointer catches a soft light (drives --mx/--my/--spec used by every .glass-tint) */
let specEl=null;
addEventListener("pointermove",e=>{
  const t=e.target,g=t&&t.closest?t.closest(".glass:not(.window):not(.glass-dock-off)"):null;
  if(g!==specEl){if(specEl)specEl.style.setProperty("--spec","0");specEl=g;}
  if(!g)return;
  const r=g.getBoundingClientRect();
  g.style.setProperty("--mx",(e.clientX-r.left).toFixed(0)+"px");g.style.setProperty("--my",(e.clientY-r.top).toFixed(0)+"px");g.style.setProperty("--spec","1");
},{passive:true});
document.addEventListener("pointerleave",()=>{if(specEl){specEl.style.setProperty("--spec","0");specEl=null;}},true);
function set(v,save){t=Math.max(-1,Math.min(1,v));apply();document.querySelectorAll("input[data-glass]").forEach(r=>{r.value=Math.round(t*1000);r.style.setProperty("--p",((t+1)*50).toFixed(1)+"%");});if(save!==false){try{localStorage.setItem(KEY,String(t));}catch(e){}}}
function init(){
  try{const s=parseFloat(localStorage.getItem(KEY));if(!isNaN(s))t=(s>=0.8&&s<=0.85)?DEFAULT_T:s;}catch(e){} /* old frosted default -> clearer default */
  layoutWp();
  document.querySelectorAll(".glass").forEach(attach);
  apply();
}
window.Glass={init,set,get:()=>t,apply,sync,syncAll,attach,setWallpaperSize,rebuildAll:()=>items.forEach((it,n)=>rebuild(n,it,true)),count:()=>items.size,canvasOK,refraction:!noRefr,DEFAULT_T};
})();
