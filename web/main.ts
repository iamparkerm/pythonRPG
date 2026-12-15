import owl from "./owl.png";
import { run, location, select, battle } from "./world";
import classes from "../scripts/classes.py?raw";
import engine from "../scripts/engine.py?raw";
import bridge from "./bridge.py?raw";
declare const loadPyodide: typeof import("pyodide").loadPyodide;
const panel = document.querySelector("main")!,
  stats = document.querySelector("header")!,
  area = document.querySelector("aside")!;
let phase = "",
  near = "",
  muted = false,
  audio: AudioContext | undefined;
function chime(hz: number) {
  if (!audio || muted) return;
  const osc = audio.createOscillator(),
    vol = audio.createGain();
  osc.frequency.value = hz;
  vol.gain.value = 0.06;
  vol.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 1.7);
  osc.connect(vol).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 2);
}
// Sparse, original modal bell motif. No downloaded audio or autoplay.
const motif = [196, 294, 392, 440, 330, 294, 247, 220];
let beat = 0;
function ambience() {
  if (!audio || muted || audio.state !== "running") return;
  const note=motif[beat++ % motif.length];
  const now=audio.currentTime;
  for(const [frequency,level] of [[note,0.014],[note*1.5,0.004]]){
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.type="sine"; osc.frequency.value=frequency;
    gain.gain.setValueAtTime(0.0001,now);
    gain.gain.exponentialRampToValueAtTime(level,now+0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+2.2);
    osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+2.25);
  }
}
setInterval(ambience, 2800);
run(() => {
  if (!phase || phase === "character_selection") return false;
  const { area: zone, target } = location();
  const title = '<span class="eyebrow">Autumn term · Campus</span><span class="area-name">' + zone + '</span><span>Objective: <b>16 knowledge</b> · Rally</span>';
  if (area.innerHTML !== title) area.innerHTML = title;
  if (near !== target) {
    near = target;
    updateTarget();
  }
  return phase === "exploration";
});
function updateTarget() {
  const button = document.querySelector<HTMLButtonElement>('[data-key="e"]');
  if (button)
    button.textContent =
      near === "student"
        ? "E · Debate"
        : near === "shelf"
          ? "E · Borrow"
          : "E · Explore";
}
async function start() {
  const py = await loadPyodide({
    indexURL: new URL("./runtime/", document.baseURI).href,
  });
  py.FS.mkdirTree("/home/pyodide/scripts");
  for (const [file, src] of Object.entries({ classes, engine, __init__: "" }))
    py.FS.writeFile("/home/pyodide/scripts/" + file + ".py", src);
  py.runPython(bridge);
  const submit = py.globals.get("turn");
  function play(cmd: string) {
    if (phase === "character_selection" && cmd !== "reset")
      select(Number(cmd) - 1);
    if (cmd === "reset") {
      near = "";
      select(4);
      area.innerHTML = "";
    }
    const state = JSON.parse(
      submit(
        cmd === "e" && near && phase === "exploration"
          ? "talk:" + near
          : cmd === "x"
            ? "e"
            : cmd,
      ),
    );
    const {
      name,
      k,
      maximum,
      charges,
      books,
      enemy,
      hp,
      special,
      lines,
      heroes,
      titles,
    } = state;
    const old = phase;
    phase = state.phase;
    const intro = phase === "character_selection",
      end = ["lost", "won"].includes(phase),
      fight = phase.endsWith("combat");
    if (
      fight !== old.endsWith("combat") ||
      (phase === "boss_combat" && old !== phase)
    )
      battle(fight, phase === "boss_combat");
    chime(phase === "lost" ? 110 : cmd === "u" ? 784 : fight ? 220 : 523);
    stats.hidden = intro;
    stats.innerHTML =
      "<b>" +
      name +
      "</b>　 Knowledge " +
      k +
      "/" +
      maximum +
      "　 ✦ " +
      charges +
      "　 Books " +
      books +
      '<span class="knowledge-track" aria-hidden="true"><i style="width:' +
      Math.max(0, Math.min(100, (k / Math.max(1, maximum)) * 100)) +
      '%"></i></span>';
    panel.className = intro ? "intro" : end ? "end" : "";
    panel.dataset.phase = phase;
    panel.innerHTML = intro
      ? '<img src="' +
        owl +
        '" alt=""><h1>Owl Town</h1><small>The Red Square Rally　✦　Campus RPG</small>'
      : end
        ? "<h2>" + (phase === "won" ? "THE END" : "Rekt!") + "</h2>"
        : fight
          ? "<h2>" + enemy + "　•　" + hp + " knowledge</h2>"
          : "";
    const p = document.createElement("p");
    p.textContent = intro
      ? lines[0].split("So which one are you, anyway?")[0].trim() + "\nSo which one are you, anyway?"
      : phase === "book_selection"
        ? "Take a book from the shelf."
        : old === "character_selection"
          ? "Welcome, " +
            name +
            ". Approach a gold diamond to debate or press E to explore. Read to recover knowledge."
          : old === "book_selection" && cmd !== "0"
            ? "Borrowed " + titles[Number(cmd) - 1]
            : lines
                .filter((l: string) => !l.startsWith(name + "'s knowledge:"))
                .join("\n")
                .replace("journal\n", "journal: ")
                .replace("\n: ", " ")
                .replace(/\n+/g, "\n")
                .trim();
    panel.append(p);
    if (phase === "boss_combat" && old !== phase) p.scrollTop = p.scrollHeight;
    function add(key: string, label: string, detail = "") {
      const b = document.createElement("button");
      b.dataset.key = key;
      b.innerHTML =
        (key === "reset" ? "" : key.toUpperCase() + " · ") +
        label +
        (detail ? "<em>" + detail + "</em>" : "");
      b.onclick = () => {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        play(key);
      };
      panel.append(b);
    }
    if (intro)
      heroes.forEach(([n, s]: string[], i: number) => add(String(i + 1), n, s));
    else if (end) add("reset", "Play again");
    else if (phase === "book_selection") {
      titles.forEach((n: string, i: number) => add(String(i + 1), n));
      add("0", "Leave");
    } else {
      if (fight) {
        add("a", "Argue");
        add("u", special + " × " + charges);
        add("f", "Flee");
      } else {
        add("e", "Explore");
        add("x", "Random event");
        updateTarget();
      }
      add("r", "Read");
      add("b", "Backpack");
    }
    panel.scrollTop = 0;
  }
  play("reset");
  window.addEventListener("keydown", (e) => {
    if (
      phase === "exploration" &&
      ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown"].includes(e.code)
    )
      panel.classList.add("compact");
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === "m") {
      muted = !muted;
      document.querySelector("footer")!.textContent =
        "WASD Move　 •　 Drag or ← → Camera　 •　 M Sound " +
        (muted ? "off" : "on");
      return;
    }
    Array.from(panel.querySelectorAll("button"))
      .find((b) => b.dataset.key === key)
      ?.click();
  });
}
start().catch((e) => {
  console.error(e);
  panel.textContent = "Could not start the game. " + e;
});
