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
  let food: Cell | null = null, ghost: Cell | null = null;
  let state: "off" | "ready" | "playing" | "over" = "off";
  let score = 0, timer = 0, ro: ResizeObserver | null = null;
  let board: HTMLElement;
  const WALL = 2, WALL_GAP = 3; // px: wall stroke, and paper between wall and cells
  const key = (c: Cell) => c.x + "," + c.y;
  const css = (v: string) => getComputedStyle(paper).getPropertyValue(v).trim();

  const build = () => {
    root = h("div", "snake");
    // the screen takes focus while playing, so keys don't light up the focus ring on the details key
    root.tabIndex = -1;
    root.setAttribute("aria-label", "Snake game");
    board = h("div", "snake__board");
    canvas = document.createElement("canvas");
    canvas.className = "snake__field";
    canvas.setAttribute("aria-hidden", "true");
    msg = h("p", "snake__msg");
    const hud = h("div", "snake__hud");
    const scoreBox = h("div", "snake__scorebox");
    scoreEl = h("p", "snake__score");
    scoreEl.setAttribute("aria-label", "Score");
    scoreBox.append(scoreEl);
    // direction pad: four on-screen arrow buttons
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
    hud.append(scoreBox, arrows);
    // game over screen
    over = h("div", "snake__over");
    over.hidden = true;
    finalScore = h("p", "snake__final");
    newGame = h("button", "snake__new", "New game") as HTMLButtonElement;
    newGame.type = "button";
    newGame.addEventListener("click", () => { reset(); root!.focus({ preventScroll: true }); });
    over.append(h("p", "snake__over-title", "Game over"), h("p", "snake__final-label", "Total score"), finalScore, newGame);
    flash = h("div", "snake__flash");
    live = h("p", "visually-hidden");
    live.setAttribute("aria-live", "polite");
    board.append(canvas, msg);
    root.append(board, hud, over, flash, live);
    ctx = canvas.getContext("2d")!;
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchend", onTouchEnd);
  };

  // grid sized to the board (the screen minus the HUD strip), inside a visible wall
  const layout = () => {
    if (!root) return;
    const w = board.clientWidth, hgt = board.clientHeight, dpr = devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(hgt * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = hgt + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const inset = WALL + WALL_GAP;
    const nc = Math.max(8, Math.floor((w - inset * 2) / CELL)), nr = Math.max(6, Math.floor((hgt - inset * 2) / CELL));
    ox = Math.floor((w - nc * CELL) / 2);
    oy = Math.floor((hgt - nr * CELL) / 2);
    if (nc !== cols || nr !== rows) {
      cols = nc; rows = nr;
      if (state !== "off") reset(false);
    } else if (state === "ready" && food && msgCells().has(key(food))) placeFood();
    draw();
  };

  // cells covered by the start message's text (plus a cell of margin), so the first food is never hidden
  const msgCells = () => {
    const out = new Set<string>();
    if (msg.hidden || !msg.textContent) return out;
    const range = document.createRange();
    range.selectNodeContents(msg);
    const b = board.getBoundingClientRect();
    for (const t of range.getClientRects()) {
      const x0 = Math.floor((t.left - b.left - ox) / CELL) - 1, x1 = Math.floor((t.right - b.left - ox) / CELL) + 1;
      const y0 = Math.floor((t.top - b.top - oy) / CELL) - 1, y1 = Math.floor((t.bottom - b.top - oy) / CELL) + 1;
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.add(x + "," + y);
    }
    return out;
  };

  const placeFood = () => {
    const taken = new Set(snake.map(key));
    const hidden = state === "ready" ? msgCells() : new Set<string>();
    const free: Cell[] = [];
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
      const k = x + "," + y;
      if (!taken.has(k) && !hidden.has(k)) free.push({ x, y });
    }
    food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  };

  const setScore = () => { scoreEl.textContent = String(score).padStart(3, "0"); };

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
    state = "ready";
    root!.classList.remove("is-over");
    over.hidden = true;
    msg.textContent = matchMedia("(pointer: coarse)").matches ? "Swipe or tap an arrow" : "Press an arrow key or WASD";
    msg.hidden = false;
    placeFood(); // after the message is shown, so it can steer clear of it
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
    if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows || body.some((c) => c.x === head.x && c.y === head.y)) {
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
    refresh();
    draw();
  };

  const cellRect = (c: Cell, inset = 0) => {
    const s = CELL - GAP - inset * 2;
    return [ox + c.x * CELL + GAP / 2 + inset, oy + c.y * CELL + GAP / 2 + inset, s, s] as const;
  };

  const draw = () => {
    if (!root) return;
    const ink = css("--game-grey") || "#62605b"; // one grey for snake, food, wall and text
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // faint dot grid, like the pixel matrix of a paper display
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.1;
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
      ctx.fillRect(ox + x * CELL + CELL / 2 - 1, oy + y * CELL + CELL / 2 - 1, 2, 2);
    }
    // visible wall around the game area
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
    ctx.lineWidth = WALL;
    const wo = WALL_GAP + WALL / 2;
    ctx.strokeRect(ox - wo, oy - wo, cols * CELL + wo * 2, rows * CELL + wo * 2);
    // ghost of the cell just vacated (e-ink afterimage)
    if (ghost && !reduceMotion) {
      ctx.globalAlpha = 0.14;
      ctx.fillRect(...cellRect(ghost));
    }
    ctx.globalAlpha = 1;
    for (const c of snake) ctx.fillRect(...cellRect(c));
    if (food) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ink;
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
      ro.observe(board);
    }
    root!.focus({ preventScroll: true });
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
