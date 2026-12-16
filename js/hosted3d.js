/* Hosted 3D web ports (from the Ultimate Catalog of Web Game Ports), opened by URL in the shared GameWin window.
   GameWin loads them directly and switches to the Scramjet proxy if a site refuses framing; the Direct/Proxy button flips it by hand. */
(function(){
const hint=" \u00B7 click to capture the mouse \u00B7 Esc releases it";
[["tuxracer","Extreme Tux Racer","https://iceline-nine.vercel.app/","Arrows steer \u00B7 Space jump \u00B7 Shift paddle"],
 ["chromiumbsu","Chromium B.S.U.","https://midzer.de/wasm/chromium-bsu/","Mouse or arrows move \u00B7 click or Space fires"],
 ["quake","Quake","https://qwasm.m-h.org.uk/","WASD move \u00B7 mouse looks \u00B7 click fires"+hint],
 ["neverball","Neverball","https://play.neverball.org/","Mouse tilts the floor \u00B7 roll the ball to the goal"],
 ["armagetron","Armagetron Advanced","https://escapedcat.github.io/armagetronad-web/","Arrows or A/D turn \u00B7 light cycles"],
 ["lugaru","Lugaru","https://loganwalkerdev.github.io/lugaru-web/","WASD move \u00B7 mouse looks \u00B7 click attacks"+hint],
 ["doomhosted","Doom (WebPrBoom)","https://raz0red.github.io/webprboom/","Arrows move \u00B7 Ctrl fires \u00B7 Space opens"],
 ["duke3d","Duke Nukem 3D","https://midzer.de/wasm/duke3d/","WASD or arrows \u00B7 Ctrl fires \u00B7 Space opens"],
 ["cromagrally","Cro-Mag Rally","https://midzer.de/wasm/cromagrally/","Arrows drive \u00B7 Space uses weapons"],
 ["wolf3d","Wolfenstein 3D","https://wolf3d.wadcmd.com/","Arrows move \u00B7 Ctrl fires \u00B7 Space opens doors"]
].forEach(([id,name,url,h])=>GameWin.register({id,name,url,hint:h,w:1000,h:608}));
})();
