"use strict";
const $=s=>document.querySelector(s);
const loginPanel=$("#login-panel"),dashboard=$("#dashboard"),loginForm=$("#login-form"),loginError=$("#login-error");
const account=$("#account"),accountName=$("#account-name"),list=$("#tour-list"),empty=$("#empty-list");
const editor=$("#tour-editor"),form=$("#tour-form"),toast=$("#toast"),picker=$("#image-select");
let csrf="",tours=[],filter="all",toastTimer;
async function request(url,options={}){
  const headers=new Headers(options.headers||{});
  if(options.body && !(options.body instanceof ArrayBuffer) && !(options.body instanceof Blob) && !(options.body instanceof FormData)) headers.set("Content-Type","application/json");
  if(options.method && options.method!=="GET" && csrf) headers.set("X-CSRF-Token",csrf);
  const response=await fetch(url,{credentials:"same-origin",...options,headers});
  const body=(response.headers.get("content-type")||"").includes("json")?await response.json():null;
  if(response.status===401 && loginPanel.hidden){editor.close();showLogin();loginError.textContent="სესია დასრულდა. ხელახლა შედი.";}
  if(!response.ok)throw new Error(body?.error||"მოთხოვნა ვერ შესრულდა.");
  return body;
}
function notify(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),3000);}
function showLogin(){dashboard.hidden=true;account.hidden=true;loginPanel.hidden=false;csrf="";}
function showDashboard(username){loginPanel.hidden=true;dashboard.hidden=false;account.hidden=false;accountName.textContent=username;}
const money=n=>new Intl.NumberFormat("ka-GE").format(n)+" ₾";
function updateStats(){$("#stat-total").textContent=tours.length;$("#stat-active").textContent=tours.filter(t=>t.active).length;$("#stat-deals").textContent=tours.filter(t=>t.active&&t.discount).length;}
function render(){
  const q=$("#tour-search").value.trim().toLocaleLowerCase();
  const shown=tours.filter(t=>(filter==="all"||(filter==="active"&&t.active)||(filter==="draft"&&!t.active))&&(!q||[t.name,t.country,t.aliases].join(" ").toLocaleLowerCase().includes(q)));
  list.replaceChildren();empty.hidden=shown.length>0;
  shown.forEach(t=>{
    const row=document.createElement("article");row.className="tour-row";
    const img=document.createElement("img");img.src=t.image;img.alt="";img.loading="lazy";
    const info=document.createElement("div");info.className="tour-info";
    const title=document.createElement("h3");title.textContent=t.name;
    const meta=document.createElement("p");meta.textContent=t.country+" · "+t.days+" დღე · "+money(t.price)+(t.discount?" · −"+t.discount+"%":"");
    const state=document.createElement("span");state.className="tour-state "+(t.active?"published":"draft");state.textContent=t.active?"გამოქვეყნებულია":"დამალულია";
    info.append(title,meta,state);
    const actions=document.createElement("div");actions.className="tour-actions";
    const edit=document.createElement("button");edit.className="secondary";edit.type="button";edit.textContent="შეცვლა";edit.addEventListener("click",()=>openEditor(t));
    const toggle=document.createElement("button");toggle.className="quiet-button";toggle.type="button";toggle.textContent=t.active?"დამალვა":"გამოქვეყნება";
    toggle.addEventListener("click",()=>saveToggle(t));actions.append(edit,toggle);row.append(img,info,actions);list.append(row);
  });
  updateStats();
}
async function loadTours(){
  const error=$("#dashboard-error");
  error.hidden=true;
  try {tours=await request("/api/admin/tours");render();}
  catch(e){error.textContent=e.message;error.hidden=false;}
}
async function loadImages(selected=""){
  const images=await request("/api/admin/assets");picker.replaceChildren();
  images.forEach(image=>{const op=document.createElement("option");op.value=image.path;op.textContent=image.name;picker.append(op);});
  if(selected&&![...picker.options].some(o=>o.value===selected)){const op=document.createElement("option");op.value=selected;op.textContent=selected;picker.prepend(op);}
  if(selected)picker.value=selected;
}
function openEditor(t=null){
  form.reset();form.elements.id.value=t?.id||"";form.elements.name.value=t?.name||"";form.elements.country.value=t?.country||"";
  form.elements.days.value=t?.days||5;form.elements.price.value=t?.price||"";form.elements.oldPrice.value=t?.oldPrice||"";
  form.elements.capacity.value=t?.capacity||8;form.elements["departure-days"].value=(t?.daysOfMonth||[8,22]).join(", ");
  form.elements.desc.value=t?.desc||"";form.elements.aliases.value=t?.aliases||"";form.elements.tag.value=t?.tag||"";form.elements.active.checked=t?t.active:true;
  $("#editor-title").textContent=t?"ტურის შეცვლა":"ახალი ტური";$("#save-error").textContent="";$("#photo-file").value="";
  picker.replaceChildren();
  picker.add(new Option("ფოტოები იტვირთება…",""));
  editor.showModal();
  loadImages(t?.image||"").catch(e=>{$("#save-error").textContent=e.message;});
}
$("#add-tour").addEventListener("click",()=>openEditor());
form.addEventListener("input",()=>{const p=Number(form.elements.price.value),old=Number(form.elements.oldPrice.value);$("#discount-hint").textContent=old>p&&p>0?"ფასდაკლება: −"+Math.round((old-p)/old*100)+"%":"";});
$("#photo-file").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;if(file.size>4*1024*1024){$("#save-error").textContent="ფოტო 4 მბ-ზე პატარა უნდა იყოს.";e.target.value="";return;}
  try{const result=await request("/api/admin/photos",{method:"POST",headers:{"Content-Type":file.type},body:await file.arrayBuffer()});await loadImages(result.image);notify("ფოტო დაემატა.");}
  catch(err){$("#save-error").textContent=err.message;}
});
form.addEventListener("submit",async e=>{
  e.preventDefault();const data=new FormData(form),daysOfMonth=String(data.get("departure-days")).split(",").map(x=>Number(x.trim())).filter(Boolean);
  const payload={name:data.get("name"),country:data.get("country"),days:Number(data.get("days")),price:Number(data.get("price")),oldPrice:data.get("oldPrice")||null,capacity:Number(data.get("capacity")),daysOfMonth,desc:data.get("desc"),aliases:data.get("aliases"),tag:data.get("tag"),image:data.get("image"),active:form.elements.active.checked};
  const id=data.get("id"),button=form.querySelector('[type="submit"]');button.disabled=true;$("#save-error").textContent="";
  try{await request(id?"/api/admin/tours/"+encodeURIComponent(id):"/api/admin/tours",{method:id?"PUT":"POST",body:JSON.stringify(payload)});editor.close();$("#tour-search").value="";document.querySelector('[data-filter="all"]')?.click();await loadTours();notify("ტური შენახულია და საიტზე აისახება.");}
  catch(err){$("#save-error").textContent=err.message;}finally{button.disabled=false;}
});
async function saveToggle(t){try{await request("/api/admin/tours/"+encodeURIComponent(t.id),{method:"PUT",body:JSON.stringify({...t,active:!t.active})});await loadTours();notify("გამოქვეყნების მდგომარეობა შეიცვალა.");}catch(e){notify(e.message);}}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>editor.close()));
loginForm.addEventListener("submit",async e=>{e.preventDefault();loginError.textContent="";const data=new FormData(loginForm);try{const result=await request("/api/login",{method:"POST",body:JSON.stringify({username:data.get("username"),password:data.get("password")})});csrf=result.csrf;showDashboard(result.username);await loadTours();}catch(err){loginError.textContent=err.message;}});
$("#logout").addEventListener("click",async()=>{try{await request("/api/logout",{method:"POST",body:"{}"});}catch{}showLogin();});
$("#tour-search").addEventListener("input",render);
document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("selected",x===b));render();}));
(async()=>{if(location.protocol==="file:"){showLogin();loginError.textContent="გაუშვი start-local.bat და შემდეგ საიტზე ადმინისტრატორის ღილაკიდან შედი.";loginForm.querySelector('[type="submit"]').disabled=true;return;}try{const session=await request("/api/session");csrf=session.csrf;showDashboard(session.username);await loadTours();}catch{showLogin();}})();
