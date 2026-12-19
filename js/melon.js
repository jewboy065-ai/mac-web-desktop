/* Melon Sandbox (the official build): the site's server fetches it from the publisher on the first play and caches it
   (server route /melon-sandbox, lib/melon-mirror.mjs). The first load downloads the game, so it takes a while. */
GameWin.register({id:"melonplayground",name:"Melon Sandbox",file:"melon-sandbox/index.html",hint:"Needs the site's server \u00b7 first load downloads the game",w:1000,h:608,noscale:true,remote:"https://mac-desktop.onrender.com/melon-sandbox/index.html"});
