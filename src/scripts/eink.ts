// E-ink refresh: swaps e-paper content the way an electronic paper panel would redraw it.
const DELAY = 150; // pause between the trigger and the redraw
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const runs = new WeakMap<HTMLElement, { id: number; layers: HTMLElement[] }>();

// 4x4 ordered (Bayer) dither: mask keeps the cells not yet redrawn
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const mask = (done: number) => {
  const r = BAYER.map((v, i) => (v >= done ? `<rect x='${i % 4}' y='${Math.floor(i / 4)}' width='1' height='1'/>` : "")).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='4' height='4' shape-rendering='crispEdges'>${r}</svg>`)}")`;
};

const copy = (paper: HTMLElement) => {
  const c = paper.cloneNode(true) as HTMLElement;
  c.removeAttribute("id");
  c.removeAttribute("aria-live");
  c.removeAttribute("aria-label");
  c.setAttribute("aria-hidden", "true");
  c.classList.add("eink-layer");
  return c;
};

export function eink(paper: HTMLElement, change: () => void, { blank = false } = {}) {
  if (reduce) return change();
  const host = paper.parentElement!;
  const prev = runs.get(paper);
  // if the last redraw had not started yet, the screen still shows its old content
  const first = prev?.layers[0];
  const shown = first?.isConnected && !first.hidden && !first.style.maskImage ? first : paper;
  const run = { id: (prev?.id ?? 0) + 1, layers: [] as HTMLElement[] };
  runs.set(paper, run);

  const old = copy(shown);
  prev?.layers.forEach((l) => l.remove());
  if (blank) old.replaceChildren();
  const scroll = paper.scrollTop;
  change();
  paper.scrollTop = 0;

  const add = (el: HTMLElement) => {
    Object.assign(el.style, { left: paper.offsetLeft + "px", top: paper.offsetTop + "px", width: paper.offsetWidth + "px", height: paper.offsetHeight + "px" });
    host.append(el);
    run.layers.push(el);
    return el;
  };
  add(old);
  old.scrollTop = scroll;
  // faint afterimage of the previous screen
  const ghost = add(copy(old));
  ghost.classList.add("eink-ghost");
  ghost.style.opacity = "0";

  const frames: [number, () => void][] = [];
  const at = (ms: number, fn: () => void) => frames.push([ms, fn]);
  // redraw in dither steps, then let the afterimage fade
  for (let k = 2; k <= 14; k += 2) at(59.5, () => { const m = mask(k); old.style.maskImage = m; old.style.webkitMaskImage = m; });
  at(128, () => { old.hidden = true; ghost.style.opacity = "0.09"; });
  at(146.5, () => (ghost.style.opacity = "0.05"));
  at(164.5, () => (ghost.style.opacity = "0.025"));
  at(0, () => run.layers.forEach((l) => l.remove()));

  let i = 0;
  const next = () => {
    if (runs.get(paper)?.id !== run.id || i >= frames.length) return;
    const [ms, fn] = frames[i++];
    fn();
    setTimeout(next, ms);
  };
  setTimeout(next, DELAY);
}

const about = document.getElementById("about-text")!;
const overview = document.getElementById("overview-text")!;
// first draw from a blank screen; until then the head script keeps the content hidden
const draw = (paper: HTMLElement) => {
  eink(paper, () => {}, { blank: true });
  paper.classList.add("eink-ready");
};
const intro = () => {
  draw(about);
  setTimeout(() => draw(overview), 165);
};
(window as any).eink = eink;
// the game takes over the screen at once
overview.addEventListener("snake:start", () => {
  const r = runs.get(overview);
  r?.layers.forEach((l) => l.remove());
  runs.delete(overview);
});
window.addEventListener("dashboard:show", intro, { once: true });

