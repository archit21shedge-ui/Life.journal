const DB_NAME = "LIFE_private_journal";
const STORE = "records";
const META = "meta";
let db, cryptoKey, selectedMood = "", selectedFiles = [];

const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove("hidden");
const hide = id => $(id).classList.add("hidden");

function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>{const d=req.result;d.createObjectStore(STORE,{keyPath:"id"});d.createObjectStore(META,{keyPath:"key"});};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
function tx(store,mode="readonly"){return db.transaction(store,mode).objectStore(store)}
function get(store,key){return new Promise((res,rej)=>{const r=tx(store).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function put(store,value){return new Promise((res,rej)=>{const r=tx(store,"readwrite").put(value);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function all(store){return new Promise((res,rej)=>{const r=tx(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function del(store,key){return new Promise((res,rej)=>{const r=tx(store,"readwrite").delete(key);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}

const enc = new TextEncoder(), dec = new TextDecoder();
function b64(bytes){let s="";new Uint8Array(bytes).forEach(b=>s+=String.fromCharCode(b));return btoa(s)}
function unb64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
async function derive(password,salt){
  const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:310000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function encryptBytes(bytes){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},cryptoKey,bytes);
  return {iv:b64(iv),data:b64(cipher)};
}
async function decryptBytes(payload){
  return crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(payload.iv)},cryptoKey,unb64(payload.data));
}
async function encryptObject(obj){return encryptBytes(enc.encode(JSON.stringify(obj)))}
async function decryptObject(payload){return JSON.parse(dec.decode(await decryptBytes(payload)))}

async function initialise(){
  db=await openDB();
  const meta=await get(META,"security");
  if(meta){show("unlockScreen")}else{show("setupScreen")}
  $("todayLabel").textContent=new Intl.DateTimeFormat(undefined,{weekday:"long",day:"numeric",month:"long"}).format(new Date()).toUpperCase();
}
async function createJournal(){
  const p=$("newPassword").value,c=$("confirmPassword").value;
  $("setupError").textContent="";
  if(p.length<10){$("setupError").textContent="Use at least 10 characters.";return}
  if(p!==c){$("setupError").textContent="Passwords do not match.";return}
  const salt=crypto.getRandomValues(new Uint8Array(16));
  cryptoKey=await derive(p,salt);
  const verifier=await encryptBytes(enc.encode("LIFE journal password verified"));
  await put(META,{key:"security",salt:b64(salt),verifier});
  unlock();
}
async function unlockJournal(){
  $("unlockError").textContent="";
  const meta=await get(META,"security");
  try{
    cryptoKey=await derive($("password").value,unb64(meta.salt));
    const check=dec.decode(await decryptBytes(meta.verifier));
    if(check!=="LIFE journal password verified")throw Error("Wrong password");
    unlock();
  }catch(e){cryptoKey=null;$("unlockError").textContent="That password didn't unlock LIFE. Try again."}
}
function unlock(){
  hide("setupScreen");hide("unlockScreen");show("journalScreen");show("lockBtn");
  $("password").value="";renderEntries();
}
function lock(){
  cryptoKey=null;selectedFiles=[];selectedMood="";
  $("entryTitle").value="";$("entryText").value="";$("fileList").textContent="";
  document.querySelectorAll(".moods button").forEach(b=>b.classList.remove("selected"));
  hide("journalScreen");hide("lockBtn");show("unlockScreen");
}
function fileToDataURL(file){
  return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});
}
$("mediaInput").addEventListener("change",e=>{
  selectedFiles=[...selectedFiles,...e.target.files];
  $("fileList").textContent=selectedFiles.map(f=>`${f.name} (${(f.size/1024/1024).toFixed(1)} MB)`).join(" · ");
  e.target.value="";
});
$("moodPicker").addEventListener("click",e=>{
  const b=e.target.closest("button[data-mood]");if(!b)return;
  selectedMood=b.dataset.mood;
  document.querySelectorAll(".moods button").forEach(x=>x.classList.toggle("selected",x===b));
  $("selectedMood").textContent="Mood selected: "+selectedMood;
});
$("saveEntryBtn").addEventListener("click",async()=>{
  if(!cryptoKey)return;
  const title=$("entryTitle").value.trim(),text=$("entryText").value.trim();
  if(!title&&!text&&!selectedFiles.length&&!selectedMood){$("saveStatus").textContent="Add a thought, mood or memory first.";return}
  $("saveEntryBtn").disabled=true;$("saveStatus").textContent="Encrypting and saving on this device…";
  try{
    const media=[];
    for(const f of selectedFiles){
      const data=await fileToDataURL(f);
      const encrypted=await encryptBytes(enc.encode(data));
      media.push({name:f.name,type:f.type,encrypted});
    }
    const entry={id:crypto.randomUUID(),createdAt:new Date().toISOString(),title,text,mood:selectedMood,media};
    const encrypted=await encryptObject(entry);
    await put(STORE,{id:entry.id,createdAt:entry.createdAt,payload:encrypted});
    $("entryTitle").value="";$("entryText").value="";selectedFiles=[];selectedMood="";
    $("fileList").textContent="";$("selectedMood").textContent="Saved privately on this device.";
    document.querySelectorAll(".moods button").forEach(b=>b.classList.remove("selected"));
    $("saveStatus").textContent="Your memory has been encrypted and saved.";
    await renderEntries();
  }catch(e){$("saveStatus").textContent="Couldn't save. Check available device storage and try a smaller file."}
  finally{$("saveEntryBtn").disabled=false}
});
async function renderEntries(){
  const records=(await all(STORE)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  $("entryCount").textContent=records.length;
  const list=$("entriesList");list.innerHTML="";
  for(const record of records){
    let entry;try{entry=await decryptObject(record.payload)}catch{continue}
    const card=document.createElement("article");card.className="entry-card";
    const date=new Date(entry.createdAt).toLocaleString();
    const h=document.createElement("h3");h.textContent=entry.title||"A memory";
    const meta=document.createElement("div");meta.className="entry-meta";meta.textContent=`${date}${entry.mood?" · "+entry.mood:""}`;
    const body=document.createElement("div");body.className="entry-body";body.textContent=entry.text;
    card.append(h,meta);if(entry.text)card.append(body);
    if(entry.media?.length){
      const previews=document.createElement("div");previews.className="media-preview";
      for(const m of entry.media){
        const bytes=await decryptBytes(m.encrypted);
        const url=dec.decode(bytes);
        if(m.type.startsWith("image/")){const img=document.createElement("img");img.src=url;img.alt=m.name;previews.append(img)}
        else if(m.type.startsWith("video/")){const v=document.createElement("video");v.src=url;v.controls=true;previews.append(v)}
        else{const a=document.createElement("a");a.href=url;a.textContent="▶ "+m.name;a.className="media-chip";a.controls=true;previews.append(a)}
      }
      card.append(previews);
    }
    const actions=document.createElement("div");actions.className="entry-actions";
    const remove=document.createElement("button");remove.className="delete-btn";remove.textContent="Delete memory";
    remove.addEventListener("click",async()=>{if(confirm("Permanently delete this memory from LIFE?")){await del(STORE,entry.id);renderEntries()}});
    actions.append(remove);card.append(actions);list.append(card);
  }
  if(!records.length){const empty=document.createElement("p");empty.className="muted small";empty.textContent="Your memories will appear here after you save your first entry.";list.append(empty)}
}
$("createBtn").addEventListener("click",createJournal);
$("unlockBtn").addEventListener("click",unlockJournal);
$("password").addEventListener("keydown",e=>{if(e.key==="Enter")unlockJournal()});
$("lockBtn").addEventListener("click",lock);

(async()=>{
  if(!window.crypto?.subtle||!window.indexedDB){alert("This browser does not support the security features LIFE needs. Please use an up-to-date Chrome browser.");return}
  try{await initialise()}catch(e){console.error(e);alert("LIFE couldn't open its local database in this browser. Try opening it in Chrome.") }
})();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(console.warn));
