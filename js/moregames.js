/* More bundled web builds (games/<id>/index.html) opened in the shared GameWin window. */
(function(){
[["karlson","Karlson","WASD move · Space jump · mouse looks"],
 ["sonicexe","Sonic.exe","Click to play · arrows move"],
 ["slender","Slender","WASD move · mouse looks · click to capture the mouse"],
 ["web-fishing","Web Fishing","Click to play · WASD move · mouse looks"],
 ["tattletail","Tattletail","WASD move · mouse looks · click to capture the mouse"],
 ["ultrakill","ULTRAKILL","WASD move · mouse looks · click to capture the mouse"],
 ["amongus","Among Us","Click to play \u00B7 mouse and WASD"]
].forEach(([id,name,hint])=>GameWin.register({id,name,file:"games/"+id+"/index.html",hint:hint+" · first load can be slow",w:1000,h:608}));
})();
