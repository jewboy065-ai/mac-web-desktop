/* Web Proxy: opens a Scramjet STATIC site (hosted on Bunny CDN) in a window. Nothing runs on our server.
   Change URL here (or in Settings > Network) if you move the static proxy. */
(function(){
const url=(window.OS&&OS.settings&&OS.settings.staticProxy)||"https://scramjet-cdn.b-cdn.net/";
GameWin.register({id:"webproxy",name:"Web Proxy",url:url,hint:"Type a site or search in the box. Uses your Bunny Scramjet Static proxy.",w:900,h:620});
})();
