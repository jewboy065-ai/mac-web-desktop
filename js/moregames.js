/* More bundled web builds (games/<id>/index.html) opened in the shared GameWin window. */
(function(){
[["karlson","Karlson","WASD move · Space jump · mouse looks"],
 ["sonicexe","Sonic.exe","Click to play · arrows move"],
 ["slender","Slender","WASD move · mouse looks · click to capture the mouse"],
 ["web-fishing","Web Fishing","Click to play · WASD move · mouse looks"],
 ["tattletail","Tattletail","WASD move · mouse looks · click to capture the mouse"],
 ["ultrakill","ULTRAKILL","WASD move · mouse looks · click to capture the mouse"],
 ["amongus","Among Us","Click to play \u00B7 mouse and WASD"],
 ["battlecity","Battle City","Arrows move \u00B7 Space fires"],
 ["bouncetales","Bounce Tales","Arrows move \u00B7 Space / Z jump"],
 ["alleycat","Alley Cat","Arrows move \u00B7 Space"],
 ["criticalmass","Critical Mass","Mouse \u00B7 click to play"],
 ["jellydrift","Jelly Drift","Arrows or WASD drive \u00B7 Space handbrake"],
 ["baldiremaster","Baldi's Basics Remastered","WASD move \u00B7 mouse looks \u00B7 click to capture the mouse"]
].forEach(([id,name,hint])=>GameWin.register({id,name,file:"games/"+id+"/index.html",hint:hint+" · first load can be slow",w:1000,h:608}));
})();
