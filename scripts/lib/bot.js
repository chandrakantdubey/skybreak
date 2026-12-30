(() => {
  const sk = window.__skybreak;
  const canvas = document.querySelector("canvas");
  const WORLD = { width: 1920, height: 1080 };
  const scale = sk.ctx.timeScale;
  const goFrames = Math.max(2, Math.ceil(150 / (16.7 * scale)));

  const at = (x, y) => {
    const r = canvas.getBoundingClientRect();
    return { clientX: r.left + (x * r.width) / WORLD.width, clientY: r.top + (y * r.height) / WORLD.height };
  };
  const fire = (type, x, y, buttons) =>
    canvas.dispatchEvent(
      new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, buttons, view: window, ...at(x, y) }),
    );
  const click = (x, y) => {
    fire("mousedown", x, y, 1);
    fire("mouseup", x, y, 0);
  };

  const bot = { runs: 0, boards: 0, last: "ATTRACT", running: true, goFrames: 0, held: false, lastClick: 0 };
  window.__bot = bot;

  const frame = (time) => {
    if (!bot.running) return;
    const state = sk.ctx.machine.state;
    if (state !== bot.last) {
      if (state === "WARMUP") bot.runs += 1;
      if (state === "BOARD") bot.boards += 1;
      if (bot.held) fire("mouseup", 960, 540, 0);
      bot.held = false;
      bot.last = state;
    }
    const ready = time - bot.lastClick > 250;
    if (state === "ATTRACT" && ready) click(960, 500);
    else if (state === "FLICK") {
      for (const t of sk.probe.targets()) if (t.ageMs >= 110) click(t.x, t.y);
    } else if (state === "TRACK") {
      const d = sk.probe.drone();
      if (d) {
        if (!bot.held) fire("mousedown", d.x, d.y, 1);
        bot.held = true;
        fire("mousemove", d.x, d.y, 1);
      }
    } else if (state === "REACT") {
      if (sk.probe.reactPhase() === "go") {
        bot.goFrames += 1;
        if (bot.goFrames >= goFrames) {
          click(960, 540);
          bot.goFrames = 0;
        }
      } else bot.goFrames = 0;
    } else if (state === "RESULTS" && ready) click(1280, 860);
    else if (state === "INITIALS" && ready) click(960, 970);
    else if (state === "BOARD" && ready) click(960, 900);
    if (ready && ["ATTRACT", "RESULTS", "INITIALS", "BOARD"].includes(state)) bot.lastClick = time;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
