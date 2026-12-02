// Snake on the overview e-paper. Started by the details key while no project is selected
// (the page script dispatches "snake:start" / "snake:stop" on the paper element).
// E-ink look: low, stepped frame rate, solid graphite cells, a one-step ghost of the
// vacated tail cell, and a black/white refresh flash on start and game over.

import "@fontsource/press-start-2p/400.css";

type Cell = { x: number; y: number };
const DIRS: Record<string, Cell> = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 },
};
const CELL = 16; // px per grid cell
const GAP = 2; // px of paper between cells
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const h = (tag: string, cls: string, text?: string) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export function mountSnake(paper: HTMLElement) {
  let root: HTMLElement | null = null;
  let canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D;
  let msg: HTMLElement, scoreEl: HTMLElement, flash: HTMLElement, live: HTMLElement;
  let over: HTMLElement, finalScore: HTMLElement, newGame: HTMLButtonElement;
  let cols = 0, rows = 0, ox = 0, oy = 0;
  let snake: Cell[] = [], dir: Cell = { x: 1, y: 0 }, queue: Cell[] = [];
  let food: Cell | null = null, ghost: Cell | null = null, blocked = new Set<string>();
  let notch = { x: 0, y: 0 }; // top-left cell of the HUD area, which is walled off from the field
  let state: "off" | "ready" | "playing" | "over" = "off";
  let score = 0, timer = 0, ro: ResizeObserver | null = null;
  const key = (c: Cell) => c.x + "," + c.y;
  const css = (v: string) => getComputedStyle(paper).getPropertyValue(v).trim();

  const build = () => {
    root = h("div", "snake");
    canvas = document.createElement("canvas");
    canvas.className = "snake__field";
    canvas.setAttribute("aria-hidden", "true");
    msg = h("p", "snake__msg");
    const hud = h("div", "snake__hud");
    scoreEl = h("p", "snake__score");
    // direction pad: four on-screen arrow buttons, labelled like the Figma legend
    const pad = h("div", "snake__pad");
    const arrows = h("div", "snake__arrows");
    arrows.setAttribute("role", "group");
    arrows.setAttribute("aria-label", "Steer the snake");
    for (const [name, d] of [["up", DIRS.ArrowUp], ["left", DIRS.ArrowLeft], ["right", DIRS.ArrowRight], ["down", DIRS.ArrowDown]] as const) {
      const b = h("button", `snake__arrow snake__arrow--${name}`) as HTMLButtonElement;
      b.type = "button";
      b.setAttribute("aria-label", name[0].toUpperCase() + name.slice(1));
      b.innerHTML = '<svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path d="M3 1h1v1h1v1h1v1h1v1H0V4h1V3h1V2h1z"/></svg>';
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); input(d); });
      b.addEventListener("click", (e) => { if (e.detail === 0) input(d); }); // keyboard activation
      arrows.append(b);
    }
    const label = (cls: string, t: string) => { const l = h("span", cls, t); l.setAttribute("aria-hidden", "true"); return l; };
    pad.append(label("snake__up", "Up"), label("snake__left", "Left"), arrows, label("snake__right", "Right"), label("snake__down", "Down"));
    hud.append(scoreEl, pad);
    // game over screen
    over = h("div", "snake__over");
    over.hidden = true;
    finalScore = h("p", "snake__final");
    newGame = h("button", "snake__new", "New game") as HTMLButtonElement;
    newGame.type = "button";
    newGame.addEventListener("click", () => reset());
    over.append(h("p", "snake__over-title", "Game over"), h("p", "snake__final-label", "Total score"), finalScore, newGame);
    flash = h("div", "snake__flash");
    live = h("p", "visually-hidden");
    live.setAttribute("aria-live", "polite");
    root.append(canvas, msg, hud, over, flash, live);
    ctx = canvas.getContext("2d")!;
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchend", onTouchEnd);
  };

  // grid sized to the paper; cells under the HUD never hold food
  const layout = () => {
    if (!root) return;
    const w = root.clientWidth, hgt = root.clientHeight, dpr = devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(hgt * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = hgt + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const nc = Math.max(8, Math.floor(w / CELL)), nr = Math.max(6, Math.floor(hgt / CELL));
    ox = Math.floor((w - nc * CELL) / 2);
    oy = Math.floor((hgt - nr * CELL) / 2);
    const hud = root.querySelector<HTMLElement>(".snake__hud")!.getBoundingClientRect();
    const r = root.getBoundingClientRect();
    blocked = new Set();
    for (let x = 0; x < nc; x++) for (let y = 0; y < nr; y++) {
      const cx = r.left + ox + x * CELL, cy = r.top + oy + y * CELL;
      if (cx + CELL > hud.left - 12 && cy + CELL > hud.top - 12) blocked.add(x + "," + y);
    }
    notch = { x: nc, y: nr };
    for (const k of blocked) { const [x, y] = k.split(",").map(Number); notch.x = Math.min(notch.x, x); notch.y = Math.min(notch.y, y); }
    if (nc !== cols || nr !== rows) {
      cols = nc; rows = nr;
      if (state !== "off") reset(false);
    } else if (food && blocked.has(key(food))) placeFood();
    draw();
  };

  const placeFood = () => {
    const taken = new Set(snake.map(key));
    const free: Cell[] = [];
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
      const k = x + "," + y;
      if (!taken.has(k) && !blocked.has(k)) free.push({ x, y });
    }
    food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  };

  const setScore = () => { scoreEl.textContent = "Score " + String(score).padStart(3, "0"); };

  const refresh = () => {
    if (reduceMotion) return;
    flash.classList.remove("is-on");
    void flash.offsetWidth;
    flash.classList.add("is-on");
  };

  const reset = (withFlash = true) => {
    stopTimer();
    const y = Math.floor(rows / 2), x = Math.floor(cols / 4);
    snake = [{ x: x + 2, y }, { x: x + 1, y }, { x, y }];
    dir = { x: 1, y: 0 };
    queue = [];
    ghost = null;
    score = 0;
    setScore();
    placeFood();
    state = "ready";
    root!.classList.remove("is-over");
    over.hidden = true;
    msg.textContent = matchMedia("(pointer: coarse)").matches ? "Swipe or tap an arrow" : "Press an arrow key or WASD";
    msg.hidden = false;
    if (withFlash) refresh();
    draw();
  };

  const speed = () => Math.max(70, 140 - score * 3); // ms per step

  const stopTimer = () => { clearTimeout(timer); timer = 0; };
  const schedule = () => { timer = window.setTimeout(step, speed()); };

  const step = () => {
    if (state !== "playing") return;
    if (document.hidden) return schedule();
    const next = queue.shift();
    if (next) dir = next;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const eats = food && head.x === food.x && head.y === food.y;
    const body = eats ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows || blocked.has(key(head)) || body.some((c) => c.x === head.x && c.y === head.y)) {
      return gameOver();
    }
    snake.unshift(head);
    if (eats) {
      score++;
      setScore();
      placeFood();
      ghost = null;
    } else {
      ghost = snake.pop()!;
    }
    draw();
    schedule();
  };

  const gameOver = () => {
    state = "over";
    ghost = null;
    stopTimer();
    msg.hidden = true;
    finalScore.textContent = String(score).padStart(3, "0");
    root!.classList.add("is-over");
    over.hidden = false;
    live.textContent = `Game over. Total score ${score}.`;
    newGame.focus({ preventScroll: true });
    refresh();
    draw();
  };

  const cellRect = (c: Cell, inset = 0) => {
    const s = CELL - GAP - inset * 2;
    return [ox + c.x * CELL + GAP / 2 + inset, oy + c.y * CELL + GAP / 2 + inset, s, s] as const;
  };

  const draw = () => {
    if (!root) return;
    const ink = css("--game-ink") || "#55534f";
    const ink2 = css("--game-ink-food") || "#7d7b75";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // faint dot grid, like the pixel matrix of a paper display
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.1;
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
      if (blocked.has(x + "," + y)) continue;
      ctx.fillRect(ox + x * CELL + CELL / 2 - 1, oy + y * CELL + CELL / 2 - 1, 2, 2);
    }
    // wall between the field and the HUD area (bottom right)
    if (blocked.size) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ink2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const wx = ox + notch.x * CELL + 1, wy = oy + notch.y * CELL + 1;
      if (notch.x > 0) { ctx.moveTo(wx, oy + rows * CELL); ctx.lineTo(wx, wy); }
      else ctx.moveTo(ox, wy); // HUD spans the full width (phones): only the top wall
      ctx.lineTo(ox + cols * CELL, wy);
      ctx.stroke();
      ctx.fillStyle = ink;
    }
    // ghost of the cell just vacated (e-ink afterimage)
    if (ghost && !reduceMotion) {
      ctx.globalAlpha = 0.14;
      ctx.fillRect(...cellRect(ghost));
    }
    ctx.globalAlpha = 1;
    for (const c of snake) ctx.fillRect(...cellRect(c));
    if (food) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ink2;
      ctx.lineWidth = 2;
      const [x, y, s] = cellRect(food, 1);
      ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
    }
    ctx.globalAlpha = 1;
  };

  const turn = (d: Cell) => {
    const last = queue[queue.length - 1] || dir;
    if (d.x === -last.x && d.y === -last.y) return; // no reversing into yourself
    if (d.x === last.x && d.y === last.y) return;
    if (queue.length < 2) queue.push(d);
  };

  const input = (d: Cell) => {
    if (state === "over") return; // the game over screen restarts via its button or Enter
    if (state === "ready") {
      if (d.x === -dir.x && d.y === -dir.y) return;
      state = "playing";
      msg.hidden = true;
      queue = [d];
      schedule();
      return;
    }
    turn(d);
  };

  const onKey = (e: KeyboardEvent) => {
    if (state === "off" || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === "Escape") { stop(true); return; }
    if (state === "over" && (e.key === "Enter" || e.key === " ") && e.target !== newGame) { e.preventDefault(); reset(); return; }
    const d = DIRS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!d) return;
    e.preventDefault();
    input(d);
  };

  let touch: { x: number; y: number } | null = null;
  function onTouchStart(e: TouchEvent) { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }
  function onTouchEnd(e: TouchEvent) {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    e.preventDefault();
    input(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
  }

  const start = () => {
    if (!root) build();
    paper.classList.remove("is-media");
    paper.classList.add("is-game");
    paper.replaceChildren(root!);
    if (state === "off") {
      document.addEventListener("keydown", onKey);
      ro = new ResizeObserver(layout);
      ro.observe(root!);
      ro.observe(root!.querySelector(".snake__hud")!); // re-measure the walled-off HUD area once the pixel font loads
    }
    cols = rows = 0; // force a fresh grid
    state = "ready";
    layout();
    reset();
  };

  const stop = (restore = false) => {
    if (state === "off") return;
    stopTimer();
    state = "off";
    document.removeEventListener("keydown", onKey);
    ro?.disconnect();
    paper.classList.remove("is-game");
    if (restore) paper.dispatchEvent(new CustomEvent("snake:exit"));
  };

  paper.addEventListener("snake:start", start);
  paper.addEventListener("snake:stop", () => stop());
}

const paper = document.getElementById("overview-text");
if (paper) mountSnake(paper);
