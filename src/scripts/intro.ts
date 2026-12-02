// Start screen: press power -> indicator flickers and starts to glow -> 2.2s later the dashboard slides in.
const WAIT_AFTER_GLOW = 2200;
const KEY_TRAVEL = 231; // the indicator reacts when the key has travelled in, like the key LEDs
const FLICKER_DELAY = 300; // extra beat before the first flicker
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = document.querySelector<HTMLElement>(".stage")!;
const start = stage.querySelector<HTMLElement>(".start")!;
const dash = stage.querySelector<HTMLElement>(".hero")!;
const led = start.querySelector<HTMLElement>(".boot-led")!;
const key = start.querySelector<HTMLButtonElement>('[data-action="power"]')!;
let started = false;

const arrive = () => {
  document.documentElement.classList.remove("at-start");
  dash.inert = false;
  window.dispatchEvent(new CustomEvent("dashboard:show"));
};
const slide = () => {
  start.inert = true;
  stage.classList.add("is-on");
  if (reduce) return arrive();
  const done = (e: TransitionEvent) => {
    if (e.target !== dash) return;
    dash.removeEventListener("transitionend", done);
    arrive();
  };
  dash.addEventListener("transitionend", done);
};
const glow = () => {
  led.classList.remove("is-booting");
  led.classList.add("is-on");
  setTimeout(slide, WAIT_AFTER_GLOW);
};
key.addEventListener("click", () => {
  if (started) return;
  started = true;
  if (reduce) return glow();
  setTimeout(() => {
    led.addEventListener("animationend", glow, { once: true });
    led.classList.add("is-booting");
  }, KEY_TRAVEL + FLICKER_DELAY);
});
dash.inert = true;
document.documentElement.classList.add("at-start");
scrollTo(0, 0);

