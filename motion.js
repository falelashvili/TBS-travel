(() => {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const targets = [...document.querySelectorAll(".section-head, .offers-inner, .about, .contact-grid")];
  let observer;
  function setupReveals(){
    if(observer) observer.disconnect();
    root.classList.remove("motion-ready");
    if(preference.matches || !("IntersectionObserver" in window)) return;
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, {threshold:0.08,rootMargin:"0px 0px -20px 0px"});
    targets.forEach(el => {
      el.classList.add("reveal");
      if(!el.classList.contains("is-visible")) observer.observe(el);
    });
    root.classList.add("motion-ready");
  }
  setupReveals();
  if(preference.addEventListener) preference.addEventListener("change",setupReveals);
  const progress = document.createElement("div");
  progress.className = "page-progress";
  progress.setAttribute("aria-hidden","true");
  document.body.append(progress);
  let pending = false;
  function update(){
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const fraction = distance > 0 ? Math.max(0,Math.min(1,window.scrollY / distance)) : 0;
    progress.style.transform = "scaleX(" + fraction + ")";
    pending = false;
  }
  window.addEventListener("scroll",()=>{
    if(!pending && !preference.matches){pending=true;requestAnimationFrame(update);}
  },{passive:true});
  window.addEventListener("resize",update);
  update();
})();
