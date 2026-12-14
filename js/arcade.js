/* Built-in arcade: small self-contained HTML5 games bundled in games/arcade/ (no network needed). Uses the shared GameWin window. */
(function(){
const G=[["snake","Snake","Arrow keys / WASD · Space to start"],["tetris","Tetris","Click to focus · arrows move · Space drops"],["2048","2048","Arrow keys / WASD or swipe"],["minesweeper","Minesweeper","Right-click (or long-press) to flag · R restarts"],
 ["breakout","Breakout","Mouse or ← → · click to launch"],["flappy","Flappy","Click / Space to flap"],["pong","Pong","W/S or mouse · first to 7"],["invaders","Space Invaders","← → move · Space shoots"]];
window.Arcade=G.map(([id,name,hint])=>({id:"game-"+id,name,file:"games/arcade/"+id+".html",hint}));
Arcade.forEach(g=>GameWin.register({id:g.id,name:g.name,file:g.file,hint:g.hint,w:820,h:620}));
})();
