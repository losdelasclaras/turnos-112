// Mis turnos: funciona sin cobertura y recibe la hoja en PDF compartida desde otras apps.
const V="turnos-v58", SHELL=["./","index.html","manifest.webmanifest","vendor/pdf.min.js","vendor/pdf.worker.min.js","vendor/jspdf.umd.min.js","icons/icon-192.png","icons/icon-512.png","icons/icon-180.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=="turnos-share").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function b64(buf){const u=new Uint8Array(buf);let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  // PDF compartido con la app (Android: Compartir › Mis turnos): se guarda y se abre la app para importarlo
  if(e.request.method==="POST"&&u.origin===location.origin&&u.pathname.endsWith("/recibir")){
    e.respondWith((async()=>{try{const fd=await e.request.formData();const out=[];
        for(const f of fd.getAll("f"))if(f&&typeof f.arrayBuffer==="function")out.push({n:f.name||"hoja.pdf",b:b64(await f.arrayBuffer())});const tx=[fd.get("text"),fd.get("title")].filter(Boolean).join(" ");if(tx)out.push({t:String(tx)});
        const c=await caches.open("turnos-share");await c.put("recibido",new Response(JSON.stringify(out),{headers:{"content-type":"application/json"}}))}catch(err){}
      return Response.redirect(new URL("./?recibido=1",self.registration.scope).href,303)})());return}
  if(e.request.method!=="GET")return;
  // letras (Google Fonts): se guardan en el móvil
  if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r}catch(err){return new Response("",{status:200,headers:{"content-type":u.hostname==="fonts.googleapis.com"?"text/css":"font/woff2"}})}}));return}
  if(u.origin!==location.origin)return;
  if(u.pathname.endsWith(".apk"))return;
  if(u.pathname.includes("/compartida/"))return; // cartelera del grupo: siempre de la red
  if(e.request.mode==="navigate"||u.pathname.endsWith("index.html")){
    // con internet: siempre la última versión (saltando la caché de GitHub); sin internet o si tarda más de 3 s: la guardada
    const net=fetch(new URL("index.html?u="+Date.now(),self.registration.scope).href,{cache:"no-store"}).then(async r=>{if(r.ok){const c=await caches.open(V);await c.put("index.html",r.clone())}return r});
    e.waitUntil(net.catch(()=>{}));
    const guardada=()=>caches.open(V).then(c=>c.match("index.html")).then(h=>h||caches.match("index.html"));
    const tarde=new Promise(r=>setTimeout(()=>r(null),3000));
    e.respondWith(Promise.race([net.then(r=>r.ok?r:null).catch(()=>null),tarde]).then(r=>r||guardada().then(h=>h||net)).catch(()=>guardada()));return}
  e.respondWith(caches.open(V).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}return r})));
});
