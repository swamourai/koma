import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
const bundled = ["react","react-dom","scheduler","lucide-react","fflate","tailwindcss","vite"];
const notices = await Promise.all(bundled.map(async name => name + "\n\n" + await readFile("node_modules/"+name+(name==="vite"?"/LICENSE.md":"/LICENSE"),"utf8")));
await writeFile("dist/THIRD-PARTY-NOTICES.txt", notices.join("\n\n"));
const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => path.relative("dist",path.join(f.parentPath,f.name)).split(path.sep).join("/"))
  .sort();
const hash = createHash("sha256");
for (const f of files) hash.update(await readFile("dist/" + f));
await writeFile(
  "dist/sw.js",
  `const prefix='koma:'+self.registration.scope+':', cacheName=prefix+'${hash.digest("hex").slice(0, 16)}';
const files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request,{ignoreVary:true}))||(e.request.mode==='navigate'&&await c.match('index.html'))||fetch(e.request)));
});`,
);
