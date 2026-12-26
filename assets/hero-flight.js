(() => {
  const hero = document.querySelector(".hero");
  const flight = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  flight.setAttribute("class", "hero-flight");
  flight.setAttribute("viewBox", "0 0 600 220");
  flight.setAttribute("aria-hidden", "true");
  flight.innerHTML = `
    <path id="flight-route" d="M20 192 C145 28 225 24 325 93 S480 161 580 35"
      fill="none" stroke="white" stroke-width="2" stroke-dasharray="5 9" opacity=".85"/>
    <circle cx="20" cy="192" r="5" fill="white"/>
    <g class="flight-plane">
      <g transform="translate(-32 -12)">
        <path d="M22 11 L35 0 42 0 35 12 44 12 56 23 51 24 32 16 20 16Z" fill="#e2edf7"/>
        <path d="M24 12 L33 1 39 0 31 13Z" fill="#a9bfd2"/>
        <path d="M2 4 L11 9 46 9 Q60 9 64 14 Q60 18 49 18 L14 15 Q7 13 2 4Z" fill="#f5f8fc"/>
        <path d="M2 4 L0 0 7 1 15 10 9 11Z" fill="#d41428"/>
        <path d="M13 15 L3 20 0 19 8 12Z" fill="#b9ccdf"/>
        <path d="M35 17 L49 25 54 24 44 17Z" fill="#d41428"/>
        <path d="M55 10 Q61 11 63 14 L56 14Z" fill="#284059"/>
        <path d="M18 12 H48" stroke="#304d67" stroke-width="2" stroke-dasharray="2 2"/>
      </g>
      <animateMotion dur="16s" repeatCount="indefinite" rotate="auto">
        <mpath href="#flight-route"/>
      </animateMotion>
    </g>`;
  hero.append(flight);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function updateMotion() {
    if (reduced.matches) {
      flight.pauseAnimations();
      flight.setCurrentTime(8);
    } else flight.unpauseAnimations();
  }
  reduced.addEventListener("change", updateMotion);
  updateMotion();
})();
