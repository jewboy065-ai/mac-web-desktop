/* More browser ports, embedded by URL only (nothing is copied here). Picked from the community catalog
   https://github.com/Carter54git/Ultimate-Catalog-Of-Web-Game-Ports. Direct iframe first; GameWin falls back to the proxy if a site refuses framing.
   Each gets a lettered tile icon (see LETTER_ICONS in icons.js). Sites can move or go offline: edit the list here. */
(function(){
const L=[["cavestory","Cave Story","https://midzer.de/wasm/cavestory/"],["duke3d","Duke Nukem 3D","https://midzer.de/wasm/duke3d/"],["descent","Descent","https://midzer.de/wasm/descent1/"],
 ["cromag","Cro-Mag Rally","https://midzer.de/wasm/cromagrally/"],["diablo","Diablo","https://d07riv.github.io/diabloweb/"],["keen","Commander Keen","https://www.jamesfmackenzie.com/chocolatekeen/"],
 ["celeste","Celeste","https://celeste.r58playz.dev/"],["dune2","Dune II","https://dune2js.com/"],["cuttherope","Cut the Rope DX","https://yell0wsuit.github.io/cuttherope-dx/"],
 ["buckshot","Buckshot Roulette","https://gn-math.github.io/web-port/buckshot-roulette/"],["baldi","Baldi's Basics Plus","https://gn-math.github.io/web-port/baldi-plus/"],
 ["deltarune","Deltatraveler","https://gn-math.github.io/web-port/deltatraveler/"],["fears","Fears to Fathom","https://gn-math.github.io/web-port/fears-to-fathom/"],
 ["cs16","Counter-Strike 1.6","https://csjs.live"],["ra2","Red Alert 2","https://chronodivide.com/"],["alleycat","Alley Cat","https://petarov.github.io/alleycat.exe/"],
 ["battlecity","Battle City","https://battle-city.berrry.app"],["daggerfall","Daggerfall","https://daggerfalljs.dev/"],
 ["isaac","Binding of Isaac","https://tboi.online/"],["ctr","Crash Team Racing","https://rinnegatamante.github.io/Crash-Team-Racing-High-Octane/"],["doszone","Dos.Zone","https://dos.zone"],
 ["morrowind","Morrowind (OpenMW)","https://morrowind.virtastic.app/"],
 ["amanda","Amanda the Adventurer","https://gn-math.github.io/web-port/amanda-the-adventurer/"],["andys","Andy's Apple Farm","https://gn-math.github.io/web-port/andys-apple-farm/"],
 ["nocat","Do NOT Take This Cat Home","https://gn-math.github.io/web-port/donottakethiscathome/"],["deadplate","Dead Plate","https://gn-math.github.io/web-port/dead-plate/"],
 ["deadseat","Deadseat","https://gn-math.github.io/web-port/deadseat/"],["class09","Class of '09","https://gn-math.github.io/web-port/class-of-09/"],
 ["bergentruck","BERGENTRUCK 201x","https://gn-math.github.io/web-port/bergentruck/"],["baldiremaster","Baldi's Basics Classic","https://gn-math.github.io/web-port/baldi-remaster/"],
 ["dudesim","Dude Simulator","https://dude-simulator-webgl.netlify.app/"],["dudesim2","Dude Simulator 2","https://dude-sim-2-webgl-ported-by-carteryes.netlify.app/"],
 ["clustertruck","Clustertruck","https://wasm.rip/files/ClusterTruck/clustertruck.html"],["cheeserolling","Cheese Rolling","https://wasm.rip/files/cheese-rolling/index.html"],
 ["crashoutcrew","Crashout Crew","https://wasm.rip/files/cc/index.html"],["crazycattle","Crazy Cattle 3D","https://gn-math.dev/?id=164"],
 ["peopleplayground","People Playground","https://frogiee1certified.github.io/web-port/people-playground/"]];
window.LETTER_ICONS=window.LETTER_ICONS||{};
window.Ports2=L.map(([id,name,url])=>{id="wp-"+id;let h=0;for(const c of name)h=(h*31+c.charCodeAt(0))>>>0;
  LETTER_ICONS[id]={letter:(name.match(/[A-Za-z0-9]/)||["?"])[0].toUpperCase(),hue:h%360};
  GameWin.register({id,name,url,alias:"wp"});return {id,name,url};});
})();
