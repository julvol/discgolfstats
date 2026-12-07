// discgolfstats420: the moving extras on top of ../discgolfstats/js/scripts.js.
// Decoration only: nothing here changes what the site shows or does.
// - the letters of the section headings dance (spans with --i, see .funky-letter)
// - a trail of sparkles follows the mouse; a tap bursts a few
// - confetti flies when a match, player, course or layout is opened
// - a double click on ".discgolfstats420." in the navigation starts a short disco
// - the shared image of a match gets the same overload (DISCGOLFSTATS_IMAGE_THEME, see
//   getMatchImage in scripts.js); it doesn't move, so it is there also with "reduce motion"
// With "reduce motion" switched on in the system, nothing else of this runs.

// --- the image of a match ---
(() => {
  const PINK = "#ff2bd6";
  const YELLOW = "#ffe600";
  const CYAN = "#00f0ff";
  const LIME = "#b6ff00";
  const ORANGE = "#ff7a00";
  const PURPLE = "#7b2cff";
  const INK = "#1a0633";
  const LOUD = [PINK, YELLOW, CYAN, LIME, ORANGE, PURPLE];
  const PANEL_INSET = 26; // the dark panel, inside the loud frame

  // the same decoration every time for the same match
  function randomFor(match) {
    let seed = (match.startTime?.getTime?.() ?? 420) % 2147483647;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  function star(ctx, x, y, outer, inner, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 ? inner : outer;
      const a = (i * Math.PI) / points - Math.PI / 2;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }

  function panelPath(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [28, 8, 28, 8]);
  }

  // the number of holes under par of all players
  function birdiesOf(match) {
    const par = match.players?.Par?.holes ?? [];
    let count = 0;
    Object.entries(match.players ?? {}).forEach(([name, p]) => {
      if (name === "Par") return;
      p.holes.forEach((score, i) => {
        if (typeof score === "number" && score < par[i]) count++;
      });
    });
    return count;
  }

  window.DISCGOLFSTATS_IMAGE_THEME = {
    pad: 60,
    padTop: 104, // room for the starburst above the title
    colors: {
      background: INK, // the text in the place circles, the line in the scorecard
      block: "#3a1670",
      text: "#ffffff",
      heading: YELLOW,
      muted: LIME,
      over: ORANGE,
      under: CYAN,
      unranked: YELLOW,
    },
    headingShadows: [
      { x: 3, y: 3, color: PINK },
      { x: 5, y: 5, color: INK },
    ],
    badgeText: {
      birdie: INK,
      bogey: INK,
      doublebogey: INK,
      par: "#ffffff",
      plusthree: "#ffffff",
    },

    // a sunburst, polka dots and flying shapes, then the dark panel with a neon edge
    drawBackground(ctx, width, height, match) {
      const random = randomFor(match);
      ctx.fillStyle = PINK;
      ctx.fillRect(0, 0, width, height);
      // rays from the bottom left corner
      const cx = width * 0.15;
      const cy = height * 0.9;
      const reach = Math.hypot(width, height) * 1.2;
      const rays = 36;
      for (let i = 0; i < rays; i++) {
        const a0 = (i / rays) * Math.PI * 2;
        const a1 = ((i + 0.5) / rays) * Math.PI * 2;
        ctx.fillStyle = [ORANGE, PURPLE, YELLOW][i % 3];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a0) * reach, cy + Math.sin(a0) * reach);
        ctx.lineTo(cx + Math.cos(a1) * reach, cy + Math.sin(a1) * reach);
        ctx.closePath();
        ctx.fill();
      }
      // polka dots
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      for (let y = 8; y < height; y += 22) {
        for (let x = (y / 22) % 2 ? 19 : 8; x < width; x += 22) {
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // shapes all around (the panel covers the middle)
      for (let i = 0; i < 26; i++) {
        const x = random() * width;
        const y = random() * height;
        const size = 8 + random() * 18;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(random() * Math.PI * 2);
        ctx.fillStyle = LOUD[Math.floor(random() * LOUD.length)];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        const kind = i % 4;
        if (kind === 0) star(ctx, 0, 0, size, size * 0.45);
        else if (kind === 1) {
          ctx.beginPath();
          ctx.moveTo(0, -size);
          ctx.lineTo(size, size * 0.8);
          ctx.lineTo(-size, size * 0.8);
          ctx.closePath();
        } else if (kind === 2) {
          ctx.beginPath();
          ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
        } else {
          // a squiggle
          ctx.beginPath();
          ctx.moveTo(-size * 1.5, 0);
          for (let k = 0; k < 4; k++)
            ctx.quadraticCurveTo(
              -size * 1.5 + (k + 0.5) * size * 0.75,
              k % 2 ? size * 0.6 : -size * 0.6,
              -size * 1.5 + (k + 1) * size * 0.75,
              0,
            );
          ctx.lineWidth = 5;
          ctx.strokeStyle = ctx.fillStyle;
          ctx.stroke();
          ctx.restore();
          continue;
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // the panel: a hard pink shadow, a neon cyan edge, scanlines on dark purple
      const x = PANEL_INSET;
      const y = PANEL_INSET;
      const w = width - 2 * PANEL_INSET;
      const h = height - 2 * PANEL_INSET;
      ctx.fillStyle = INK;
      panelPath(ctx, x + 9, y + 9, w, h);
      ctx.fill();
      const gradient = ctx.createLinearGradient(x, y, x + w, y + h);
      gradient.addColorStop(0, "#2b0a57");
      gradient.addColorStop(0.6, INK);
      gradient.addColorStop(1, "#3d0a4f");
      ctx.save();
      ctx.shadowColor = CYAN;
      ctx.shadowBlur = 22;
      ctx.fillStyle = gradient;
      panelPath(ctx, x, y, w, h);
      ctx.fill();
      ctx.restore();
      ctx.save();
      panelPath(ctx, x, y, w, h);
      ctx.clip();
      // big see-through shapes behind the text
      for (let i = 0; i < 7; i++) {
        ctx.globalAlpha = 0.1 + random() * 0.06;
        ctx.fillStyle = LOUD[i % LOUD.length];
        const sx = x + random() * w;
        const sy = y + random() * h;
        const size = 60 + random() * 110;
        if (i % 3 === 0) star(ctx, sx, sy, size, size * 0.45, 6);
        else if (i % 3 === 1) {
          ctx.beginPath();
          ctx.arc(sx, sy, size * 0.6, 0, Math.PI * 2);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, size * 0.6, 0, Math.PI * 2);
          ctx.arc(sx, sy, size * 0.35, 0, Math.PI * 2, true); // a ring
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // scanlines
      ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
      for (let line = y; line < y + h; line += 4) ctx.fillRect(x, line, w, 2);
      // a rainbow stripe along the top
      const stripe = ctx.createLinearGradient(x, 0, x + w, 0);
      LOUD.forEach((color, i) => stripe.addColorStop(i / (LOUD.length - 1), color));
      ctx.fillStyle = stripe;
      ctx.fillRect(x, y, w, 10);
      ctx.restore();
      // the edge in all colors, glowing
      const edge = ctx.createLinearGradient(x, y, x + w, y + h);
      [CYAN, LIME, YELLOW, PINK, PURPLE, CYAN].forEach((color, i, all) =>
        edge.addColorStop(i / (all.length - 1), color),
      );
      ctx.save();
      ctx.shadowColor = PINK;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 5;
      ctx.strokeStyle = edge;
      panelPath(ctx, x, y, w, h);
      ctx.stroke();
      ctx.restore();
    },

    // a scorecard block: dotted, with a dashed lime edge
    drawBlock(ctx, x, y, w, h, color) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      for (let dy = 5; dy < h; dy += 10)
        for (let dx = 5; dx < w; dx += 10) ctx.fillRect(x + dx, y + dy, 1.5, 1.5);
      ctx.restore();
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = LIME;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.stroke();
      ctx.restore();
    },

    // a score: a tilted blob with an ink edge, birdies glow
    drawBadge(ctx, x, y, w, h, color, cls) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((((x + y) % 3) - 1) * 0.09);
      if (cls === "birdie") {
        ctx.shadowColor = CYAN;
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, [12, 5, 12, 5]);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
    },

    // stickers: a starburst at the top right, a tape at the top left
    drawOverlay(ctx, width, height, match) {
      const random = randomFor(match);
      const birdies = birdiesOf(match);
      const lines =
        birdies > 0
          ? [`${birdies}×`, "BIRDIE!"]
          : [["FORE!"], ["KETTE?"], ["WILD!"], ["HOLY", "DISC!"]][
              Math.floor(random() * 4)
            ];

      // the starburst
      ctx.save();
      ctx.translate(width - 62, 50);
      ctx.rotate(0.25);
      ctx.fillStyle = INK;
      star(ctx, 4, 4, 42, 32, 14);
      ctx.fill();
      ctx.fillStyle = YELLOW;
      star(ctx, 0, 0, 42, 32, 14);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `13px Bungee, sans-serif`;
      lines.forEach((line, i) =>
        ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * 14),
      );
      ctx.restore();

      // the tape across the top left corner
      ctx.save();
      ctx.translate(30, 30);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = LIME;
      ctx.fillRect(-70, -13, 140, 26);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.strokeRect(-70, -13, 140, 26);
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `12px Bungee, sans-serif`;
      ctx.fillText("+ DGS420 +", 0, 1);
      ctx.restore();

      // a round stamp at the bottom left
      ctx.save();
      ctx.translate(30, height - 30);
      ctx.rotate(-0.3);
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.fillStyle = CYAN;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `9px Bungee, sans-serif`;
      ctx.fillText("ECHT", 0, -6);
      ctx.fillText("FUNKY", 0, 6);
      ctx.restore();
    },
  };
})();

// --- everything that moves ---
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
