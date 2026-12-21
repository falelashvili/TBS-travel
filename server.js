"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { once } = require("node:events");

const ROOT = __dirname;
const DB_FILE = path.join(ROOT, "data", "tours.json");
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 4173);
const ADMIN_USER = process.env.ADMIN_USERNAME || "";
const ADMIN_PASS = process.env.ADMIN_PASSWORD || "";
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const PRODUCTION = process.env.NODE_ENV === "production";
const MAX_JSON = 64 * 1024;
const MAX_PHOTO = 6 * 1024 * 1024;
const MAX_TOURS = 500;
const cloud = Boolean(process.env.VERCEL || process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const hasStore = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const catalog = "tbs/tours.json";
const revisions = new WeakMap();
const photoPath = /^api\/photos\/[a-f0-9-]{36}\.(jpg|png|webp)$/;
const storageError = () => Object.assign(new Error("ტურების შესანახად Vercel-ში დააკავშირე Private Blob საცავი და ხელახლა გაუშვი საიტი."), {status:503});
function sign(value) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(JSON.stringify([ADMIN_USER,ADMIN_PASS,value])).digest("base64url");
}
const attempts = new Map();
let writeChain = Promise.resolve();

if (!ADMIN_USER || !ADMIN_PASS || ADMIN_PASS.length < 12) {
  console.error("Set ADMIN_USERNAME and ADMIN_PASSWORD. Use a password with at least 12 characters.");
  process.exit(1);
}
if (SESSION_SECRET.length < 32) {
  console.error("Set SESSION_SECRET to a random value at least 32 characters long.");
  process.exit(1);
}

const MIME = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".txt", "text/plain; charset=utf-8"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".webp", "image/webp"]
]);
const PUBLIC_FILES = new Set([
  "/", "/index.html", "/admin.html", "/styles.css", "/travel-ui.js", "/search-data.js",
  "/preview.css", "/preview.js", "/motion.css", "/motion.js", "/water.js",
  "/admin.css", "/admin.js"
]);

function send(res, status, body, headers = {}) {
  const raw = Buffer.isBuffer(body) ? body : Buffer.from(body);
  res.writeHead(status, {
    "Content-Length": raw.length,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    ...headers
  });
  res.end(raw);
}
function json(res, status, body, extra = {}) {
  return send(res, status, JSON.stringify(body), {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extra
  });
}
function cookieValue(req, key) {
  const cookie = req.headers.cookie || "";
  const item = cookie.split(";").map(x => x.trim()).find(x => x.startsWith(key + "="));
  return item ? decodeURIComponent(item.slice(key.length + 1)) : "";
}
function sessionFor(req) {
  const id = cookieValue(req, "tbs_admin");
  const [expires,csrf,signature,...extra] = id.split(".");
  if (extra.length || !csrf || !signature || !Number.isSafeInteger(Number(expires)) ||
      Number(expires) <= Date.now() || !secureEqual(signature,sign(expires+"."+csrf))) return null;
  return {csrf};
}
function setSessionCookie(req, token, maxAge) {
  const secure = PRODUCTION || req.headers["x-forwarded-proto"] === "https";
  return "tbs_admin=" + encodeURIComponent(token) + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + maxAge + (secure ? "; Secure" : "");
}
function sameOrigin(req) {
  if (!req.headers.origin) return false;
  try {
    const origin = new URL(req.headers.origin);
    const host = req.headers.host;
    return origin.host === host && (origin.protocol === "http:" || origin.protocol === "https:");
  } catch {
    return false;
  }
}
function secureEqual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
async function readBytes(req, limit) {
  if (req.readableEnded && req.body != null) {
    const b=Buffer.isBuffer(req.body)?req.body:Buffer.from(typeof req.body==="string"?req.body:JSON.stringify(req.body));
    if(b.length>limit) throw Object.assign(new Error("მოთხოვნა ძალიან დიდია."),{status:413});
    return b;
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > limit) throw Object.assign(new Error("მოთხოვნა ძალიან დიდია."), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
async function readJson(req) {
  const type = String(req.headers["content-type"] || "");
  if (!type.startsWith("application/json")) throw Object.assign(new Error("JSON ფორმატი არის საჭირო."), { status: 415 });
  const raw = await readBytes(req, MAX_JSON);
  try {
    return JSON.parse(raw.toString("utf8"));
  } catch {
    throw Object.assign(new Error("JSON ვერ იკითხება."), { status: 400 });
  }
}
function publicAssetExists(value) {
  if(hasStore && photoPath.test(value)) return true;
  if (typeof value !== "string" || !/^assets\/(?:uploads\/)?[a-zA-Z0-9_.-]{1,110}\.(?:jpg|jpeg|png|webp)$/i.test(value)) return false;
  const full = path.resolve(ROOT, value);
  const base = path.resolve(ROOT, "assets") + path.sep;
  return full.startsWith(base) && fs.existsSync(full) && fs.statSync(full).isFile();
}
function cleanText(value, max, label) {
  if (typeof value !== "string") throw new Error(label + " ტექსტი უნდა იყოს.");
  const out = value.trim();
  if (!out || out.length > max) throw new Error(label + " უნდა იყოს 1-" + max + " სიმბოლო.");
  return out;
}
function cleanTour(input, existing) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("ტურის მონაცემები არასწორია.");
  const name = cleanText(input.name, 80, "ტურის სახელი");
  const country = cleanText(input.country, 60, "მიმართულება");
  const desc = cleanText(input.desc, 600, "აღწერა");
  const aliases = typeof input.aliases === "string" ? input.aliases.trim().slice(0, 240) : "";
  const tag = typeof input.tag === "string" ? input.tag.trim().slice(0, 40) : "";
  const price = Number(input.price);
  const oldPrice = input.oldPrice === "" || input.oldPrice == null ? null : Number(input.oldPrice);
  const days = Number(input.days);
  const capacity = Number(input.capacity);
  const daysOfMonth = [...new Set(Array.isArray(input.daysOfMonth) ? input.daysOfMonth.map(Number) : [])].sort((a,b)=>a-b);
  if (!Number.isInteger(price) || price < 1 || price > 10000000) throw new Error("ფასი შეიყვანე მთელ რიცხვად.");
  if (oldPrice !== null && (!Number.isInteger(oldPrice) || oldPrice <= price || oldPrice > 10000000)) throw new Error("ძველი ფასი მიმდინარე ფასზე მეტი უნდა იყოს.");
  if (!Number.isInteger(days) || days < 1 || days > 90) throw new Error("დღეების რაოდენობა 1-90 შორის უნდა იყოს.");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100) throw new Error("ადგილების რაოდენობა 1-100 შორის უნდა იყოს.");
  if (!daysOfMonth.length || daysOfMonth.length > 6 || daysOfMonth.some(day=>!Number.isInteger(day)||day<1||day>28)) throw new Error("თვეში გამგზავრების დღეები 1-28 შორის მიუთითე.");
  const image = cleanText(input.image, 130, "ფოტო");
  if (!publicAssetExists(image)) throw new Error("აირჩიე საიტზე არსებული ფოტო.");
  const id = existing?.id || crypto.randomUUID();
  const discount = oldPrice ? Math.round((oldPrice-price)/oldPrice*100) : 0;
  return { id, name, country, aliases, image, price, ...(oldPrice ? {oldPrice,discount} : {}), days, tag:tag || "ტური", desc, daysOfMonth, capacity, active: input.active !== false };
}
async function loadTours() {
  if(hasStore) {
    const {get}=await import("@vercel/blob");
    const result=await get(catalog,{access:"private",useCache:false});
    if(result) {
      const rows=await new Response(result.stream).json();
      if(!Array.isArray(rows)||!result.blob.etag) throw new Error("ტურების სია ვერ ჩაიტვირთა.");
      revisions.set(rows,result.blob.etag);
      return rows;
    }
  }
  try {
    const data = JSON.parse(await fs.promises.readFile(DB_FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    await fs.promises.mkdir(path.dirname(DB_FILE), {recursive:true});
    await fs.promises.writeFile(DB_FILE, "[]\n", "utf8");
    return [];
  }
}
async function saveTours(tours) {
  if(cloud){
    if(!hasStore) throw storageError();
    const {put,BlobPreconditionFailedError}=await import("@vercel/blob");
    const revision=revisions.get(tours);
    try {
      await put(catalog,JSON.stringify(tours),{access:"private",contentType:"application/json",addRandomSuffix:false,
        allowOverwrite:Boolean(revision),...(revision?{ifMatch:revision}:{})});
    } catch(err) {
      if(err instanceof BlobPreconditionFailedError) throw Object.assign(new Error("ტურების სია შეიცვალა. განაახლე გვერდი."),{status:409});
      throw err;
    }
    return;
  }
  const json = JSON.stringify(tours, null, 2) + "\n";
  writeChain = writeChain.catch(()=>{}).then(async () => {
    const tmp = DB_FILE + "." + crypto.randomUUID() + ".tmp";
    await fs.promises.writeFile(tmp, json, {encoding:"utf8", flag:"wx"});
    try { await fs.promises.rename(tmp, DB_FILE); }
    catch (err) { await fs.promises.rm(tmp, {force:true}); throw err; }
  });
  return writeChain;
}
function recentLoginFailure(ip) {
  const now=Date.now(), list=(attempts.get(ip)||[]).filter(t=>now-t<15*60*1000);
  return {list, limited:list.length>=8};
}
function failLogin(ip) {
  const {list}=recentLoginFailure(ip);
  list.push(Date.now());attempts.set(ip,list);
}
function clearLoginFailures(ip) { attempts.delete(ip); }
function requireSession(req,res,csrf=false) {
  const session=sessionFor(req);
  if(!session){json(res,401,{error:"სისტემაში შესვლა საჭიროა."});return null;}
  if(csrf) {
    const token=String(req.headers["x-csrf-token"]||"");
    if(!sameOrigin(req)||!secureEqual(token,session.csrf)) {
      json(res,403,{error:"მოთხოვნა ვერ დადასტურდა. განაახლე გვერდი."});return null;
    }
  }
  return session;
}
function photoType(buffer) {
  if(buffer.length>=3 && buffer[0]===0xff && buffer[1]===0xd8 && buffer[2]===0xff) return ".jpg";
  if(buffer.length>=8 && buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return ".png";
  if(buffer.length>=12 && buffer.toString("ascii",0,4)==="RIFF" && buffer.toString("ascii",8,12)==="WEBP") return ".webp";
  return "";
}

async function handle(req,res) {
  const requestUrl = new URL(req.url, "http://localhost");
  const route = requestUrl.pathname;
  try {
    if(req.method==="GET" && hasStore && photoPath.test(route.slice(1))){
      const {get}=await import("@vercel/blob");
      const file=await get(route.slice(1),{access:"private"});
      if(!file)return send(res,404,"Not found");
      return send(res,200,Buffer.from(await new Response(file.stream).arrayBuffer()),{
        "Content-Type":MIME.get(path.extname(route)), "Cache-Control":"public,max-age=86400"});
    }
    if (req.method === "GET" && route === "/api/tours") {
      const all=await loadTours();
      return json(res,200,all.filter(t=>t.active!==false));
    }
    if (req.method === "POST" && route === "/api/login") {
      const ip=req.socket.remoteAddress||"unknown", state=recentLoginFailure(ip);
      if(state.limited) return json(res,429,{error:"ცოტა ხანში სცადე. შესვლა დროებით შეზღუდულია."},{"Retry-After":"900"});
      const input=await readJson(req);
      const username=typeof input.username==="string"?input.username:"";
      const password=typeof input.password==="string"?input.password:"";
      if(!secureEqual(username,ADMIN_USER)||!secureEqual(password,ADMIN_PASS)) {
        failLogin(ip);
        return json(res,401,{error:"სახელი ან პაროლი არასწორია."});
      }
      clearLoginFailures(ip);
      const csrf=crypto.randomBytes(24).toString("base64url");
      const payload=(Date.now()+8*60*60*1000)+"."+csrf;
      const token=payload+"."+sign(payload);
      return json(res,200,{username,csrf},{ "Set-Cookie":setSessionCookie(req,token,8*60*60) });
    }
    if (req.method === "POST" && route === "/api/logout") {
      const session=requireSession(req,res,true);
      if(!session)return;
      return json(res,200,{ok:true},{"Set-Cookie":setSessionCookie(req,"",0)});
    }
    if (req.method === "GET" && route === "/api/session") {
      const s=sessionFor(req);
      return s?json(res,200,{username:ADMIN_USER,csrf:s.csrf}):json(res,401,{error:"სისტემაში შესვლა საჭიროა."});
    }
    if (route.startsWith("/api/admin/")) {
      const session=requireSession(req,res,req.method!=="GET");
      if(!session)return;
      if(req.method==="GET" && route==="/api/admin/assets") {
        const base=path.join(ROOT,"assets"), files=[];
        async function collect(dir) {
          let entries=[];try{entries=await fs.promises.readdir(dir,{withFileTypes:true});}catch{return;}
          for(const entry of entries){
            if(entry.name.startsWith("."))continue;
            const full=path.join(dir,entry.name);
            if(entry.isDirectory()){await collect(full);continue;}
            if(!entry.isFile()||! /\.(?:jpg|jpeg|png|webp)$/i.test(entry.name))continue;
            const rel=path.relative(ROOT,full).split(path.sep).join("/");
            if(/^assets\/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp)$/i.test(rel))files.push({name:rel.slice(7),path:rel});
          }
        }
        await collect(base);
        if(hasStore){
          const {list}=await import("@vercel/blob");
          let cursor;
          do {
            const page=await list({prefix:"api/photos/",cursor});
            for(const entry of page.blobs)if(photoPath.test(entry.pathname))files.push({name:path.basename(entry.pathname),path:entry.pathname});
            cursor=page.hasMore?page.cursor:null;
          }while(cursor);
        }
        files.sort((a,b)=>a.name.localeCompare(b.name));return json(res,200,files);
      }
      if(req.method==="GET" && route==="/api/admin/tours") return json(res,200,await loadTours());
      if(req.method==="POST" && route==="/api/admin/tours") {
        const input=await readJson(req), tours=await loadTours();
        if(tours.length>=MAX_TOURS) return json(res,409,{error:"დემო სისტემაში ტურების მაქსიმალური რაოდენობა მიღწეულია."});
        const tour=cleanTour(input,null);
        tours.push(tour);await saveTours(tours);
        return json(res,201,tour);
      }
      if(req.method==="PUT" && route.startsWith("/api/admin/tours/")) {
        const id=decodeURIComponent(route.slice("/api/admin/tours/".length));
        const tours=await loadTours(), at=tours.findIndex(t=>t.id===id);
        if(at<0) return json(res,404,{error:"ტური ვერ მოიძებნა."});
        const tour=cleanTour(await readJson(req),tours[at]);
        tours[at]=tour;await saveTours(tours);
        return json(res,200,tour);
      }
      if(req.method==="DELETE" && route.startsWith("/api/admin/tours/")) {
        const id=decodeURIComponent(route.slice("/api/admin/tours/".length));
        const tours=await loadTours(), at=tours.findIndex(t=>t.id===id);
        if(at<0) return json(res,404,{error:"ტური ვერ მოიძებნა."});
        tours[at].active=false;await saveTours(tours);
        return json(res,200,{ok:true});
      }
      if(req.method==="POST" && route==="/api/admin/photos") {
        const sessionToken=String(req.headers["x-csrf-token"]||"");
        if(!sameOrigin(req)||!secureEqual(sessionToken,session.csrf)) return json(res,403,{error:"მოთხოვნა ვერ დადასტურდა."});
        const bytes=await readBytes(req,MAX_PHOTO);
        const ext=photoType(bytes);
        if(!ext) return json(res,415,{error:"აირჩიე JPEG, PNG ან WebP ფოტო."});
        if(cloud){
          if(!hasStore) throw storageError();
          const {put}=await import("@vercel/blob");
          const image="api/photos/"+crypto.randomUUID()+ext;
          await put(image,bytes,{access:"private",addRandomSuffix:false,contentType:MIME.get(ext)});
          return json(res,201,{image});
        }
        const directory=path.join(ROOT,"assets","uploads");
        await fs.promises.mkdir(directory,{recursive:true});
        const file=crypto.randomUUID()+ext;
        await fs.promises.writeFile(path.join(directory,file),bytes,{flag:"wx"});
        return json(res,201,{image:"assets/uploads/"+file});
      }
      return json(res,404,{error:"API მისამართი ვერ მოიძებნა."});
    }
    if(req.method!=="GET" && req.method!=="HEAD") return json(res,405,{error:"მხოლოდ წაკითხვის მოთხოვნაა მხარდაჭერილი."});
    let full;
    if(PUBLIC_FILES.has(route)) {
      full=route==="/"?path.join(ROOT,"index.html"):path.join(ROOT,route.slice(1));
    } else if(route.startsWith("/assets/")) {
      const relative=decodeURIComponent(route.slice(1));
      full=path.resolve(ROOT,relative);
      if(!full.startsWith(path.resolve(ROOT,"assets")+path.sep)) return send(res,403,"Forbidden");
    } else return send(res,404,"Not found");
    const ext=path.extname(full).toLowerCase();
    const mime=MIME.get(ext);
    if(!mime) return send(res,404,"Not found");
    const data=await fs.promises.readFile(full);
    const secure=PRODUCTION?"'self'":"'self' 'unsafe-inline'";
    return send(res,200,data,{
      "Content-Type":mime,
      "Cache-Control":ext===".html"||ext===".js"?"no-store":"public, max-age=3600",
      "Content-Security-Policy":"default-src 'self'; img-src 'self' data:; style-src "+secure+"; script-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      "X-Frame-Options":"DENY",
      "Permissions-Policy":"camera=(), microphone=(), geolocation=()"
    });
  } catch(err) {
    if(err.name?.startsWith("Blob") || err.message?.startsWith("Vercel Blob")) {
      return json(res,503,{error:"საცავთან დაკავშირება ვერ მოხერხდა. შეამოწმე Private Blob-ის კავშირი."});
    }
    const status=err.status||400;
    json(res,status,{error:err.message||"სერვერის შეცდომაა."});
  }
}

module.exports = { handle, startServer };
if (require.main === module) startServer();
function startServer() {
  const server=http.createServer((req,res)=>{
    Promise.resolve(handle(req,res)).catch(()=>{if(!res.headersSent)json(res,500,{error:"სერვერის შეცდომაა."});else res.destroy();});
  });
  server.headersTimeout=15000;
  server.requestTimeout=30000;
  server.listen(PORT,HOST,()=>console.log("TBS Travel running at http://"+HOST+":"+PORT));
  process.on("SIGINT",()=>{server.close(()=>process.exit(0));});
  process.on("SIGTERM",()=>{server.close(()=>process.exit(0));});
}
