// discgolfstats420: the moving extras on top of ../discgolfstats/js/scripts.js.
// Decoration only: nothing here changes what the site shows or does.
// - the letters of the section headings dance (spans with --i, see .funky-letter)
// - a trail of sparkles follows the mouse; a tap bursts a few
// - confetti flies when a match, player, course or layout is opened
// - a double click on ".discgolfstats420." in the navigation starts a short disco
// With "reduce motion" switched on in the system, none of this runs.

(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) return;

  const COLORS = ["#ff2bd6", "#ffe600", "#00f0ff", "#b6ff00", "#ff7a00", "#7b2cff"];
  const SHAPES = ["★", "✦", "●", "▲", "♦", "✿", "✚"];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // --- the letters of the section headings ---
  function splitHeadings() {
    document.querySelectorAll(".page-section-heading").forEach((heading) => {
      const text = heading.textContent.trim();
      heading.setAttribute("aria-label", text);
      heading.innerHTML = [...text]
        .map((char, i) =>
          char === " "
            ? " "
            : `<span class="funky-letter" style="--i: ${i}" aria-hidden="true">${char}</span>`,
        )
        .join("");
    });
  }

  // --- sparkles ---
  function sparkle(x, y, spread = 40) {
    const el = document.createElement("span");
    el.className = "funky-sparkle";
    el.textContent = pick(SHAPES);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = pick(COLORS);
    el.style.setProperty("--dx", `${(Math.random() - 0.5) * spread * 2}px`);
    el.style.setProperty("--dy", `${(Math.random() - 0.2) * spread * 2}px`);
    el.style.setProperty("--rot", `${(Math.random() - 0.5) * 720}deg`);
    el.addEventListener("animationend", () => el.remove());
    document.body.appendChild(el);
  }

  let lastSparkle = 0;
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - lastSparkle < 45) return; // not too many
      lastSparkle = now;
      sparkle(e.clientX, e.clientY);
    },
    { passive: true },
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      for (let i = 0; i < 6; i++) sparkle(e.clientX, e.clientY, 70);
    },
    { passive: true },
  );

  // --- confetti when something is opened ---
  function confetti(x, y) {
    for (let i = 0; i < 28; i++) {
      const el = document.createElement("span");
      el.className = "funky-confetti";
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.background = pick(COLORS);
      if (Math.random() < 0.4) el.style.borderRadius = "50%";
      const angle = Math.random() * Math.PI * 2;
      const distance = 80 + Math.random() * 160;
      el.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      el.style.setProperty("--dy", `${Math.sin(angle) * distance + 120}px`); // falls down
      el.style.setProperty("--rot", `${(Math.random() - 0.5) * 1080}deg`);
      el.addEventListener("animationend", () => el.remove());
      document.body.appendChild(el);
    }
  }

  // Bootstrap's collapse events bubble up to the document
  document.addEventListener("shown.bs.collapse", (e) => {
    const collapse = e.target;
    if (collapse.id === "navbarResponsive") return; // the menu on phones
    const toggle =
      document.querySelector(`[data-bs-target="#${CSS.escape(collapse.id)}"]`) ?? collapse;
    const rect = toggle.getBoundingClientRect();
    const y = Math.min(Math.max(rect.top + rect.height / 2, 40), window.innerHeight - 40);
    confetti(rect.left + Math.min(rect.width / 2, 160), y);
  });

  // --- disco: a double click on the name in the navigation ---
  function setupDisco() {
    const brand = document.querySelector("#mainNav .navbar-brand");
    if (!brand) return;
    brand.title = "Doppelklick für Disco";
    brand.addEventListener("dblclick", (e) => {
      e.preventDefault();
      const target = document.querySelector(".content-wrapper");
      if (!target || target.getAnimations?.().length) return;
      target.animate(
        [
          { filter: "hue-rotate(0deg) saturate(1)" },
          { filter: "hue-rotate(360deg) saturate(2)" },
        ],
        { duration: 900, iterations: 5 },
      );
      const rect = brand.getBoundingClientRect();
      confetti(rect.left + rect.width / 2, rect.bottom);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      splitHeadings();
      setupDisco();
    });
  } else {
    splitHeadings();
    setupDisco();
  }
})();
