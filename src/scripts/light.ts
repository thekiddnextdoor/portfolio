// One point light over a flat scene. A multiply layer lights every surface from the same spot,
// and each tile's bevel and shadows are cast away from it.
const root = document.documentElement;
const tiles = [...document.querySelectorAll<HTMLElement>(".tile")];
const layer = Object.assign(document.createElement("div"), { className: "scene-light" });
layer.setAttribute("aria-hidden", "true");
document.body.append(layer);

// things that give off light stay outside the layer: it is clipped with a hole over each of them
const emitters = [...document.querySelectorAll<HTMLElement>(".lcd__screen, .led, .power__led, .boot-led")];
const roundedRect = ({ left: x, top: y, width: w, height: h }: DOMRect, radius: number) => {
  const r = Math.min(radius, w / 2, h / 2);
  const arc = (ax: number, ay: number) => `A${r} ${r} 0 0 1 ${ax} ${ay}`;
  return `M${x + r} ${y}H${x + w - r}${arc(x + w, y + r)}V${y + h - r}${arc(x + w - r, y + h)}H${x + r}${arc(x, y + h - r)}V${y + r}${arc(x + r, y)}Z`;
};
const radii = emitters.map((el) => (el.classList.contains("lcd__screen") ? 12 : 999));
let clip = "";
const cut = (vw: number, vh: number) => {
  let d = `M0 0H${vw}V${vh}H0Z`;
  emitters.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    if (r.width && r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh) d += roundedRect(r, radii[i]);
  });
  const next = `path(evenodd, "${d}")`;
  if (next !== clip) layer.style.clipPath = clip = next;
};

const light = { x: 0.5, y: -0.1 }; // fixed above the top edge, centred (fractions of the viewport)
const parts = [...document.querySelectorAll<HTMLElement>(".tray, .key, .segmented, .segmented__thumb")];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const render = () => {
  const vw = root.clientWidth;
  const vh = window.innerHeight;
  const lx = light.x * vw;
  const ly = light.y * vh;
  layer.style.setProperty("--light-x", `${lx}px`);
  layer.style.setProperty("--light-y", `${ly}px`);
  const rects = tiles.map((t) => t.getBoundingClientRect());
  tiles.forEach((tile, i) => {
    const r = rects[i];
    const dx = (r.left + r.width / 2 - lx) / vw;
    const dy = (r.top + r.height / 2 - ly) / vh;
    // direction of the cast shadow: sx sideways (-1..1), sy downwards (-0.4..1.2)
    tile.style.setProperty("--sx", clamp(dx * 1.6, -1, 1).toFixed(3));
    tile.style.setProperty("--sy", clamp(dy, -0.4, 1.2).toFixed(3));
    tile.style.setProperty("--light-angle", `${((Math.atan2(dx * vw, -dy * vh) * 180) / Math.PI).toFixed(1)}deg`);
    tile.classList.add("is-lit");
  });
  // buttons, trays and slider: each lit from its own direction
  const spots = parts.map((el) => el.getBoundingClientRect());
  parts.forEach((el, i) => {
    const r = spots[i];
    if (!r.width) return;
    const vx = r.left + r.width / 2 - lx;
    const vy = r.top + Math.min(r.height, 28 + (el.classList.contains("segmented") ? 0 : r.height)) / 2 - ly;
    const len = Math.hypot(vx, vy) || 1;
    el.style.setProperty("--ux", (vx / len).toFixed(3));
    el.style.setProperty("--uy", (vy / len).toFixed(3));
    el.style.setProperty("--light-angle", `${((Math.atan2(vx, -vy) * 180) / Math.PI).toFixed(1)}deg`);
    el.classList.add("lit");
  });
  cut(vw, vh);
};

// re-render while tiles, keys or the page are moving
let frame = 0;
let sliding = false;
let busyUntil = 0; // keys (and their LEDs) are still moving
const tick = () => {
  frame = 0;
  render();
  if (sliding || performance.now() < busyUntil) queue();
};
const queue = () => { frame ||= requestAnimationFrame(tick); };

for (const type of ["pointerdown", "pointerup", "keydown", "keyup", "click"]) {
  addEventListener(type, () => { busyUntil = performance.now() + 900; queue(); }, { passive: true });
}

const stage = document.querySelector<HTMLElement>(".stage")!;
const isSlide = (e: Event) => (e.target as Element).parentElement === stage;
stage.addEventListener("transitionrun", (e) => { if (isSlide(e)) { sliding = true; queue(); } });
stage.addEventListener("transitionend", (e) => { if (isSlide(e)) { sliding = false; queue(); } });
addEventListener("resize", queue);
addEventListener("scroll", queue, { passive: true });
addEventListener("dashboard:show", queue);
const observer = new ResizeObserver(queue);
[document.body, ...tiles].forEach((el) => observer.observe(el));
document.fonts?.ready.then(queue);
render();
