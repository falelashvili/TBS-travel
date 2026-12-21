(() => {
  const galleries = [
    ["venice","venice-canal","venice-city"],
    ["paris","paris-city","paris-streets"],
    ["tokyo","tokyo-night","tokyo-shibuya","tokyo-garden"],
    ["italy","cinque-coast","cinque-village"],
    ["hero","beach-coast"],
    ["venice","venice-canal","venice-city","italy"],
    ["paris","paris-city","paris-streets"],
    ["tokyo","tokyo-night","tokyo-shibuya","tokyo-garden"],
    ["travel"]
  ];
  const sources = {
    "tokyo-night":["David Kernan · CC BY 4.0","https://commons.wikimedia.org/wiki/File:Minato_City,_Tokyo,_Japan_(Night).jpg"],
    "tokyo-shibuya":["Syced · CC0","https://commons.wikimedia.org/wiki/File:Shibuya_crossing,_seen_from_Shibuya_Stream.jpg"],
    "tokyo-garden":["Basile Morin · CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:Wooden_footbridge_in_Shinjuku_Gyoen_National_Garden,_Tokyo,_Japan,_a_sunny_day_with_blue_sky.jpg"],
    "cinque-coast":["Timothy A. Gonsalves · CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:Manarola_NW_Cemetery_Corniglia_Monterosso_Cinque_Terre_Sep23_A7C_06872.jpg"],
    "cinque-village":["Timothy A. Gonsalves · CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg"]
  };
  const unsplash = {
    "venice":"photo-1523906834658-6e24ef2386f9","venice-canal":"photo-1514890547357-a9ee288728e0","venice-city":"photo-1498307833015-e7b400441eb8",
    "paris":"photo-1502602898657-3e91760cbb34","paris-city":"photo-1522093007474-d86e9bf7ba6f","paris-streets":"photo-1499856871958-5b9627545d1a",
    "tokyo":"photo-1540959733332-eab4deabeeaf","italy":"photo-1516483638261-f4dbaf036963",
    "hero":"photo-1507525428034-b723cf961d3e","beach-coast":"photo-1500375592092-40eb2168fd21",
    "travel":"photo-1530789253388-582c481c54b0"
  };
  Object.entries(unsplash).forEach(([name,id])=>{
    sources[name]=["Unsplash · ფოტოს წყარო","https://images.unsplash.com/"+id];
  });
  const cards = [...document.querySelectorAll(".tour-carousel")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const panel = document.createElement("aside");
  panel.className="preview-card";panel.hidden=true;panel.setAttribute("aria-label","მიმართულების ფოტოები");
  panel.innerHTML='<div class="preview-photo"><img alt=""><img alt="">'+
    '<button class="preview-close" aria-label="დახურვა">×</button>'+
    '<button class="preview-arrow prev" aria-label="წინა ფოტო">‹</button>'+
    '<button class="preview-arrow next" aria-label="შემდეგი ფოტო">›</button></div>'+
    '<div class="preview-info"><div><div class="preview-title"></div><div class="preview-meta"><a target="_blank" rel="noopener noreferrer"></a></div></div>'+
    '<div class="preview-controls"><div class="preview-dots"></div><button class="preview-details">ტურის დეტალები</button></div></div>';
  document.body.append(panel);
  const images=[...panel.querySelectorAll("img")], title=panel.querySelector(".preview-title");
  const galleryFor=id=>{
    const t=trips[id], image=t?.image||"travel";
    const i=t?.id ? (/^tour-0[1-9]$/.test(t.id)?Number(t.id.slice(-1))-1:-1) : id;
    const gallery=galleries[i];
    return gallery && (image===gallery[0]||image==="assets/"+gallery[0]+".jpg")?gallery:[image];
  };
  const galleryUrl=name=>/^(assets|api\/photos)\//.test(name)?name:/\.(?:jpg|jpeg|png|webp)$/i.test(name)?"assets/"+name:"assets/"+name+".jpg";
  const credit=panel.querySelector(".preview-meta a"), dotBox=panel.querySelector(".preview-dots");
  let active=null, current=0, layer=0, pinned=false, openTimer, closeTimer, autoTimer, hideTimer, blocked=null, loadId=0;
  function place(){
    if(!active || panel.hidden)return;
    const r=active.getBoundingClientRect(), w=panel.offsetWidth, h=panel.offsetHeight;
    if(r.bottom<0 || r.top>innerHeight){close();return;}
    const x=Math.max(14,Math.min(innerWidth-w-14,r.left+(r.width-w)/2));
    const above=r.top-h-12, below=r.bottom+12;
    const y=above>=12?above:below+h<=innerHeight-12?below:Math.max(12,Math.min(innerHeight-h-12,r.top+(r.height-h)/2));
    panel.style.left=x+"px";panel.style.top=y+"px";
    panel.style.transformOrigin=Math.max(12,Math.min(w-12,r.left+r.width/2-x))+"px "+(y<r.top?"bottom":"top");
  }
  function stopAuto(){clearInterval(autoTimer);}
  function startAuto(){
    stopAuto();
    if(!reduced.matches && !pinned) autoTimer=setInterval(()=>showPhoto((current+1)%galleryFor(Number(active.querySelector("[data-preview]").dataset.preview)).length),4000);
  }
  function showPhoto(index){
    if(!active)return;
    const id=Number(active.querySelector("[data-preview]").dataset.preview), gallery=galleryFor(id);
    current=(index+gallery.length)%gallery.length;
    const name=gallery[current], nextLayer=1-layer, img=images[nextLayer], token=++loadId;
    const src=galleryUrl(name);
    let activated=false;
    const activate=()=>{
      if(activated || token!==loadId || !active)return;
      activated=true;
      img.classList.add("current");images[layer].classList.remove("current");layer=nextLayer;
    };
    img.onload=activate;img.src=src;img.alt=trips[id].name+" — "+(current+1);
    if(img.complete && img.naturalWidth)activate();
    const source=sources[name];
    credit.textContent=source?source[0]:"ფოტოს წყარო";
    credit.href=source?source[1]:"https://unsplash.com/";
    [...dotBox.children].forEach((d,i)=>{d.classList.toggle("active",i===current);d.setAttribute("aria-current",String(i===current));});
  }
  function open(card,pin=false){
    if(!card)return;
    clearTimeout(openTimer);clearTimeout(closeTimer);clearTimeout(hideTimer);
    if(active===card){if(pin){pinned=true;stopAuto();}return;}
    if(pinned && !pin)return;
    active=card;pinned=pin;current=0;layer=0;
    const id=Number(card.querySelector("[data-preview]").dataset.preview);
    title.textContent=trips[id].name;
    images.forEach(i=>i.classList.remove("current"));
    dotBox.replaceChildren();
    galleryFor(id).forEach((_,i)=>{
      const d=document.createElement("button");d.className="preview-dot";d.setAttribute("aria-label","ფოტო "+(i+1));
      d.onclick=()=>{stopAuto();showPhoto(i);};dotBox.append(d);
    });
    panel.hidden=false;place();showPhoto(0);
    requestAnimationFrame(()=>panel.classList.add("visible"));
    startAuto();
  }
  function close(){
    const previous=active, restore=panel.contains(document.activeElement);
    if(restore && previous)blocked=previous;
    clearTimeout(openTimer);clearTimeout(closeTimer);stopAuto();++loadId;
    active=null;pinned=false;panel.classList.remove("visible");
    hideTimer=setTimeout(()=>{if(!active)panel.hidden=true;},240);
    if(restore && previous?.isConnected)previous.querySelector("[data-preview]")?.focus();
  }
  function scheduleClose(){
    clearTimeout(closeTimer);
    if(pinned)return;
    closeTimer=setTimeout(()=>{
      if(active && !active.matches(":hover") && !panel.matches(":hover") && !panel.contains(document.activeElement) && !active.contains(document.activeElement)) close();
    },260);
  }
  document.addEventListener("pointerover",e=>{
    if(e.pointerType!=="mouse")return;
    const card=e.target.closest(".card");if(!card || !cards.some(track=>track.contains(card)) || card.contains(e.relatedTarget))return;
    clearTimeout(closeTimer);clearTimeout(openTimer);
    if(card!==blocked)openTimer=setTimeout(()=>open(card),260);
  });
  document.addEventListener("pointerout",e=>{
    const card=e.target.closest(".card");if(!card || !cards.some(track=>track.contains(card)) || card.contains(e.relatedTarget))return;
    if(card===blocked)blocked=null;
    clearTimeout(openTimer);scheduleClose();
  });
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-preview]");if(!b || !cards.some(track=>track.contains(b)))return;
    blocked=null;open(b.closest(".card"),true);
    if(e.detail===0)panel.querySelector(".preview-close").focus();
  });
  document.addEventListener("focusin",e=>{
    if(e.target.matches("[data-preview]:focus-visible") && cards.some(track=>track.contains(e.target)) && e.target.closest(".card")!==blocked)open(e.target.closest(".card"));
  });
  document.addEventListener("focusout",e=>{if(e.target.closest(".card") && cards.some(track=>track.contains(e.target.closest(".card"))))scheduleClose();});
  panel.addEventListener("pointerenter",()=>clearTimeout(closeTimer));
  panel.addEventListener("pointerleave",scheduleClose);
  panel.addEventListener("focusout",scheduleClose);
  panel.querySelector(".preview-close").onclick=()=>{blocked=active;close();};
  panel.querySelector(".prev").onclick=()=>{stopAuto();showPhoto(current-1);};
  panel.querySelector(".next").onclick=()=>{stopAuto();showPhoto(current+1);};
  panel.querySelector(".preview-details").onclick=()=>{
    if(!active)return;
    const id=Number(active.querySelector("[data-preview]").dataset.preview);
    close();showTrip(id);
  };
  document.addEventListener("keydown",e=>{
    if(!active)return;
    if(e.key==="Escape"){blocked=active;close();}
    else if(panel.contains(document.activeElement) && (e.key==="ArrowLeft" || e.key==="ArrowRight")){
      e.preventDefault();stopAuto();showPhoto(current+(e.key==="ArrowRight"?1:-1));
    }
  });
  document.addEventListener("pointerdown",e=>{if(pinned && active && !panel.contains(e.target) && !active.contains(e.target))close();});
  window.addEventListener("resize",place);
  window.addEventListener("scroll",place,{passive:true,capture:true});
  cards.forEach(track=>new MutationObserver(()=>{if(active && !active.isConnected)close();}).observe(track,{childList:true}));})();
