(() => {
  const hero = document.querySelector(".hero");
  const background = document.createElement("div");
  background.className = "tour-hero-background";
  hero.prepend(background);
  const panel = document.createElement("div");
  panel.className = "tour-hero-panel";
  panel.innerHTML = '<div class="tour-hero-thumbs"></div><div class="tour-hero-controls"><button type="button" data-step="-1" aria-label="Previous">←</button><button type="button" data-step="1" aria-label="Next">→</button><span class="tour-hero-count"></span><button type="button" class="tour-hero-pause" aria-label="Pause">Ⅱ</button></div>';
  hero.append(panel);
  const thumbs = panel.querySelector(".tour-hero-thumbs");
  const count = panel.querySelector(".tour-hero-count");
  const pause = panel.querySelector(".tour-hero-pause");
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let paused = preference.matches;
  let timer;
  const label = value => window.translateTravel?.(value) || value;
  function select(next) {
    if (!trips.length) { panel.hidden = true; background.hidden = true; return; }
    panel.hidden = false;
    background.hidden = false;
    index = (next + trips.length) % trips.length;
    const tour = trips[index];
    background.style.backgroundImage = 'url("' + imageUrl(tour.image).replaceAll('"', '%22') + '")';
    thumbs.replaceChildren();
    for (let offset = 1; offset <= Math.min(3, trips.length - 1); offset++) {
      const target = (index + offset) % trips.length;
      const item = trips[target];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tour-hero-thumb";
      button.style.backgroundImage = 'linear-gradient(transparent 35%, #101b2cce), url("' + imageUrl(item.image).replaceAll('"', '%22') + '")';
      button.textContent = label(item.name);
      button.addEventListener("click", () => {
        select(target);
        resetSearch();
        const card = document.querySelector('[data-trip="' + target + '"]') || document.querySelector('[data-preview="' + target + '"]');
        const article = card?.closest(".card");
        if (article) {
          const track = article.parentElement;
          track.scrollTo({left:article.offsetLeft - track.offsetLeft, behavior:preference.matches?"auto":"smooth"});
          article.scrollIntoView({behavior:preference.matches?"auto":"smooth",block:"center"});
        }
        restart();
      });
      thumbs.append(button);
    }
    count.textContent = String(index + 1).padStart(2,"0") + " / " + String(trips.length).padStart(2,"0");
  }
  function restart() {
    clearInterval(timer);
    pause.textContent = paused ? "▶" : "Ⅱ";
    pause.setAttribute("aria-label", paused ? "Play" : "Pause");
    if (!paused) timer = setInterval(() => {
      if (!document.hidden && !panel.matches(":hover, :focus-within")) select(index + 1);
    }, 7000);
  }
  panel.querySelectorAll("[data-step]").forEach(button => button.addEventListener("click", () => {
    select(index + Number(button.dataset.step)); restart();
  }));
  pause.addEventListener("click", () => { paused = !paused; restart(); });
  select(0);
  restart();
  let signature = JSON.stringify(trips.map(t => [t.name,t.image]));
  setInterval(() => {
    const next = JSON.stringify(trips.map(t => [t.name,t.image]));
    if (next !== signature) { signature = next; select(0); restart(); }
  }, 5000);
})();
