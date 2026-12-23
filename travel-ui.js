let trips = TravelSearch.schedule();
const cards = document.querySelector("#cards");
const dealCards = document.querySelector("#deal-cards");
let dealTrips = trips.filter(t=>t.discount);
const dialog = document.querySelector("#detail");
const content = document.querySelector("#detail-content");
const summary = document.querySelector("#search-summary");
const form = document.querySelector("#search");
let applied = {destination:"",month:"",guests:2};
let values = {destination:"",month:"",guests:"2"};
let months = [...new Set(trips.flatMap(t=>t.departures.map(d=>d.month)))].sort();
const dateForMonth = m => new Date(Number(m.slice(0,4)),Number(m.slice(5))-1,1,12);
let options = {
  destination:[
    {value:"",label:"ყველა მიმართულება"},
    ...[...new Set(trips.map(t=>t.country))].map(c=>({value:c,label:c,detail:"ქვეყანა / რეგიონი",keywords:trips.filter(t=>t.country===c).map(t=>t.aliases).join(" ")})),
    ...trips.map(t=>({value:t.name,label:t.name,detail:t.country,keywords:t.aliases}))
  ],
  month:[{value:"",label:"ნებისმიერი დრო"},...months.map(m=>({value:m,label:TravelSearch.monthLabel(dateForMonth(m))}))],
  guests:Array.from({length:8},(_,i)=>({value:String(i+1),label:(i+1)+" მოგზაური"}))
};
const pickers = [...document.querySelectorAll(".picker")];
const imageUrl=value=>/^(assets|api\/photos)\//.test(String(value||""))?value:"assets/"+value+".jpg";
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function refreshTours(raw){
  trips=TravelSearch.schedule(new Date(),raw.map(t=>({...t,daysOfMonth:t.daysOfMonth||[8,22]})));
  dealTrips=trips.filter(t=>t.discount);
  months=[...new Set(trips.flatMap(t=>t.departures.map(d=>d.month)))].sort();
  options={
    destination:[{value:"",label:"ყველა მიმართულება"},...[...new Set(trips.map(t=>t.country))].map(c=>({value:c,label:c,detail:"ქვეყანა / რეგიონი",keywords:trips.filter(t=>t.country===c).map(t=>t.aliases).join(" ")})),...trips.map(t=>({value:t.name,label:t.name,detail:t.country,keywords:t.aliases}))],
    month:[{value:"",label:"ნებისმიერი დრო"},...months.map(m=>({value:m,label:TravelSearch.monthLabel(dateForMonth(m))}))],
    guests:Array.from({length:8},(_,i)=>({value:String(i+1),label:(i+1)+" მოგზაური"}))
  };
  values={destination:"",month:"",guests:"2"};applied={destination:"",month:"",guests:2};
  pickers.forEach(p=>{const selected=options[p.dataset.picker].find(o=>o.value===values[p.dataset.picker]);p.querySelector(".picker-value").textContent=selected?.label||options[p.dataset.picker][0].label;});
  renderAvailable();
}
function closePicker(p,focus=false){
  p.classList.remove("is-open");
  p.querySelector(".picker-popup").hidden=true;
  p.querySelector(".picker-trigger").setAttribute("aria-expanded","false");
  if(focus) p.querySelector(".picker-trigger").focus();
}
function fillPicker(p,query=""){
  const key=p.dataset.picker, box=p.querySelector(".picker-options");
  const q=TravelSearch.normalize(query);
  const list=options[key].filter(o=>!q || TravelSearch.normalize([o.label,o.detail,o.keywords,window.translateTravel?.(o.label),window.translateTravel?.(o.detail || "")].join(" ")).includes(q));
  box.replaceChildren();
  if(!list.length){
    const empty=document.createElement("div");empty.className="picker-empty";empty.textContent="ვერ მოიძებნა";box.append(empty);return;
  }
  list.forEach(o=>{
    const b=document.createElement("button");
    b.type="button";b.className="picker-option";b.setAttribute("role","option");
    b.setAttribute("aria-selected",String(values[key]===o.value));
    const text=document.createElement("span");text.textContent=o.label;b.append(text);
    if(o.detail){const small=document.createElement("small");small.textContent=o.detail;b.append(small);}
    b.addEventListener("click",()=>{
      values[key]=o.value;p.querySelector(".picker-value").textContent=o.label;
      if(key==="guests"){
        applied={...applied,guests:Number(o.value)};
        renderAvailable();
        if(!summary.hidden)summary.firstChild.textContent="ნაპოვნია "+TravelSearch.search(trips,applied).length+" ტური · "+(applied.destination||"ყველა მიმართულება")+" · "+(applied.month?TravelSearch.monthLabel(dateForMonth(applied.month)):"ნებისმიერი დრო")+" · "+applied.guests+" მოგზაური · დემო განრიგი";
      }
      closePicker(p,true);
    });
    box.append(b);
  });
}
function openPicker(p,keyboard=false){
  pickers.forEach(other=>{if(other!==p) closePicker(other);});
  const popup=p.querySelector(".picker-popup"), input=p.querySelector(".picker-search");
  if(input) input.value="";
  fillPicker(p);
  popup.hidden=false;p.classList.add("is-open");
  p.querySelector(".picker-trigger").setAttribute("aria-expanded","true");
  if(input) input.focus();
  else if(keyboard) (p.querySelector('[aria-selected="true"]') || p.querySelector(".picker-option"))?.focus();
}
pickers.forEach(p=>{
  const trigger=p.querySelector(".picker-trigger"), input=p.querySelector(".picker-search");
  trigger.addEventListener("click",()=>p.classList.contains("is-open")?closePicker(p):openPicker(p));
  trigger.addEventListener("keydown",e=>{
    if(e.key==="ArrowDown" || e.key==="ArrowUp"){e.preventDefault();openPicker(p,true);}
  });
  if(input) input.addEventListener("input",()=>fillPicker(p,input.value));
  p.addEventListener("keydown",e=>{
    if(!p.classList.contains("is-open")) return;
    if(e.key==="Escape"){e.preventDefault();closePicker(p,true);return;}
    if(e.key==="Enter" && e.target===input){
      e.preventDefault();p.querySelector(".picker-option")?.click();return;
    }
    if(e.key==="ArrowDown" || e.key==="ArrowUp" || e.key==="Home" || e.key==="End"){
      const buttons=[...p.querySelectorAll(".picker-option")];if(!buttons.length)return;
      const at=buttons.indexOf(document.activeElement);
      const next=e.key==="Home"?0:e.key==="End"?buttons.length-1:
        e.key==="ArrowDown"?Math.min(buttons.length-1,at+1):Math.max(0,at-1);
      e.preventDefault();buttons[next].focus();
    }
  });
  p.addEventListener("focusout",()=>setTimeout(()=>{if(!p.contains(document.activeElement))closePicker(p);},0));
});
document.addEventListener("pointerdown",e=>pickers.forEach(p=>{if(!p.contains(e.target))closePicker(p);}));
function renderInto(track,list){
  track.innerHTML=list.length?list.map(t=>{
    const price=t.discount?'<span class="old-price">₾'+t.oldPrice+'</span><b>₾'+t.price+'</b>':'<span class="from-label">დან </span><b>₾'+t.price+'</b>';
    const badge=t.discount?'−'+t.discount+'% ფასდაკლება':t.tag;
    return '<article class="card'+(t.discount?' discounted-card':'')+'">'+
      '<button type="button" class="card-image" data-preview="'+trips.indexOf(t)+'" aria-label="'+esc(t.name)+' — ფოტოების ნახვა" style="background-image:url('+esc(imageUrl(t.image))+')"><span class="badge">'+esc(badge)+'</span></button>'+ 
      '<div class="card-body"><div class="card-country">'+esc(t.country)+' · '+esc(t.days)+' დღე</div><h3>'+esc(t.name)+'</h3>'+
      '<div class="card-bottom"><span class="price">'+price+'</span><button class="card-action" data-trip="'+trips.indexOf(t)+'" aria-label="'+t.name+' — დეტალები">↗</button></div></div></article>';
  }).join(""):'<div class="empty"><h3>ტური ვერ მოიძებნა</h3><p>სცადეთ სხვა მიმართულება, თვე ან მოგზაურთა რაოდენობა.</p></div>';
}
function renderCards(list){renderInto(cards,list);}function showTrip(index){
  const t=trips[index], departures=TravelSearch.available(t,applied);
  const priceInfo=t.discount?'<p class="detail-price"><span><del>₾'+t.oldPrice+'</del> ახლა <b>₾'+t.price+'</b> ერთ ადამიანზე · −'+t.discount+'%</span><br><strong>ჯამი ₾'+(t.price*applied.guests)+'</strong></p>':'<p>დემო ფასი ერთი ადამიანისთვის · ₾'+t.price+' · ჯამი ₾'+(t.price*applied.guests)+'</p>';
  content.innerHTML='<div class="detail-image" style="background-image:url('+esc(imageUrl(t.image))+')"></div>'+
    '<div class="detail-body"><div class="kicker">'+esc(t.country)+' · '+esc(t.days)+' დღე</div><h2>'+esc(t.name)+'</h2>'+
    '<p>'+esc(t.desc)+'</p>'+priceInfo+
    '<form id="booking"><label>გამგზავრების თარიღი<select id="departure" required>'+
    departures.map((d,i)=>'<option value="'+i+'">'+TravelSearch.dateLabel(d.date)+' · '+d.seats+' ადგილი</option>').join("")+
    '</select></label><input name="name" aria-label="სახელი" placeholder="სახელი და გვარი" required>'+
    '<input name="phone" type="tel" inputmode="tel" autocomplete="tel" aria-label="ტელეფონის ნომერი" placeholder="ტელეფონის ნომერი" pattern="[0-9+()\\s-]{6,20}" title="შეიყვანე ტელეფონის სწორი ნომერი" required>'+ 
    '<input name="email" type="email" aria-label="ელფოსტა" placeholder="ელფოსტა" required>'+
    '<p>'+applied.guests+' მოგზაური · ჯამი ₾'+(t.price*applied.guests)+'</p>'+
    '<button class="primary" type="submit" '+(departures.length?'':'disabled')+'>დემო მოთხოვნის შექმნა</button></form></div>';
  dialog.showModal();
  document.querySelector("#booking").addEventListener("submit",e=>{
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const d=departures[Number(document.querySelector("#departure").value)];
    if(!d)return;
    content.innerHTML='<div class="detail-body"><div class="kicker">TBS TRAVEL</div><h2>მოთხოვნა მომზადებულია</h2><p>'+esc(t.name)+' · '+TravelSearch.dateLabel(d.date)+' · '+applied.guests+' მოგზაური</p><p>ტელეფონი: '+esc(data.get("phone"))+'</p><p>ეს დემოა. მონაცემები არ გაგზავნილა და არ შენახულა.</p><button class="primary" id="done">დახურვა</button></div>';
    document.querySelector("#done").onclick=()=>dialog.close();
  });
}
cards.addEventListener("click",e=>{const b=e.target.closest("[data-trip]");if(b)showTrip(Number(b.dataset.trip));});
dealCards.addEventListener("click",e=>{const b=e.target.closest("[data-trip]");if(b)showTrip(Number(b.dataset.trip));});
document.querySelector(".close").onclick=()=>dialog.close();
dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
function resetSearch(){
  values={destination:"",month:"",guests:"2"};
  pickers.forEach(p=>{
    closePicker(p);
    p.querySelector(".picker-value").textContent=options[p.dataset.picker].find(o=>o.value===values[p.dataset.picker]).label;
  });
  applied={destination:"",month:"",guests:2};
  summary.hidden=true;renderAvailable();
}
form.addEventListener("submit",e=>{
  e.preventDefault();pickers.forEach(p=>closePicker(p));
  applied={destination:values.destination,month:values.month,guests:Number(values.guests)};
  const found=TravelSearch.search(trips,applied);
  renderAvailable();
  const label=applied.month?TravelSearch.monthLabel(dateForMonth(applied.month)):"ნებისმიერი დრო";
  summary.replaceChildren();
  const text=document.createElement("span");
  text.textContent='ნაპოვნია '+found.length+' ტური · '+(applied.destination||"ყველა მიმართულება")+' · '+label+' · '+applied.guests+' მოგზაური · დემო განრიგი';
  const reset=document.createElement("button");reset.type="button";reset.textContent="გასუფთავება";reset.onclick=resetSearch;
  summary.append(text,reset);summary.hidden=false;
  document.querySelector("#destinations").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
});
document.querySelector("#show-all").onclick=resetSearch;
const toggle=document.querySelector(".menu-toggle"),nav=document.querySelector(".nav");
toggle.onclick=()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));};
nav.addEventListener("click",e=>{if(e.target.closest("a")){nav.classList.remove("open");toggle.setAttribute("aria-expanded","false");nav.querySelectorAll("a").forEach(a=>a.classList.toggle("active",a===e.target));}});
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function setupCarousel(track,prev,dots,count,footer){
  const next=track===cards?document.querySelector("#next-slide"):document.querySelector("#deal-next");
  function metrics(){
    const items=[...track.querySelectorAll(".card")];
    const step=items.length>1?items[1].offsetLeft-items[0].offsetLeft:1;
    const max=Math.max(0,track.scrollWidth-track.clientWidth);
    const last=Math.max(0,Math.round(max/step));
    return {step,max,last,index:Math.min(last,Math.max(0,Math.round(track.scrollLeft/step)))};
  }
  function go(index){
    const {step,max,last}=metrics();
    track.scrollTo({left:Math.min(max,Math.max(0,Math.min(last,index)*step)),behavior:reducedMotion.matches?"auto":"smooth"});
  }
  function sync(rebuild=false){
    const {last,index}=metrics();
    prev.disabled=index===0;next.disabled=index>=last;
    footer.hidden=last===0;footer.style.display=last===0?"none":"";
    if(rebuild || dots.children.length!==last+1){
      dots.replaceChildren();
      for(let i=0;i<=last;i++){
        const dot=document.createElement("button");
        dot.className="slide-dot";dot.setAttribute("aria-label","პოზიცია "+(i+1));
        dot.addEventListener("click",()=>go(i));dots.append(dot);
      }
    }
    [...dots.children].forEach((dot,i)=>dot.setAttribute("aria-current",String(i===index)));
    count.textContent=String(index+1).padStart(2,"0")+" / "+String(last+1).padStart(2,"0");
  }
  prev.addEventListener("click",()=>go(metrics().index-1));
  next.addEventListener("click",()=>go(metrics().index+1));
  track.addEventListener("keydown",e=>{
    if(e.target!==track)return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();go(metrics().index+(e.key==="ArrowRight"?1:-1));}
  });
  let pending=false;
  track.addEventListener("scroll",()=>{
    if(pending)return;
    pending=true;requestAnimationFrame(()=>{sync();pending=false;});
  },{passive:true});
  return {sync};
}
const mainCarousel=setupCarousel(cards,document.querySelector("#prev-slide"),document.querySelector("#slide-dots"),document.querySelector("#slide-count"),document.querySelector(".carousel-footer"));
const dealsCarousel=setupCarousel(dealCards,document.querySelector("#deal-prev"),document.querySelector("#deal-dots"),document.querySelector("#deal-count"),document.querySelector(".deal-footer"));
function render(list){
  renderCards(list);
  cards.scrollLeft=0;
  mainCarousel.sync(true);
}
function renderAvailable(){
  const found=TravelSearch.search(trips,applied);
  render(found.filter(t=>!t.discount));
  dealTrips=found.filter(t=>t.discount);
  renderDeals();
}
function renderDeals(){
  renderInto(dealCards,dealTrips);
  dealCards.scrollLeft=0;
  dealsCarousel.sync(true);
}
window.addEventListener("resize",()=>{mainCarousel.sync(true);dealsCarousel.sync(true);});
renderAvailable();
if(location.protocol==="http:"||location.protocol==="https:"){
  const syncTours=()=>fetch("/api/tours",{cache:"no-store"}).then(r=>r.ok?r.json():Promise.reject()).then(raw=>{
    const signature=JSON.stringify(raw);
    if(signature!==tourSignature){tourSignature=signature;refreshTours(raw);}
  }).catch(()=>{});
  let tourSignature="";
  syncTours();
  setInterval(()=>{if(document.visibilityState==="visible")syncTours();},5000);
}

