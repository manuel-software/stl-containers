// Tree playground: each operation runs on the TypeScript port of the C++ tree;
// every rotation and recolouring is captured as a frame and animated.
import { Tree, type Node, type Step, trace } from "./tree";

const SVG = "http://www.w3.org/2000/svg";
const $ = <T extends Element>(sel: string) => document.querySelector(sel) as T;
type Frame = { step: Step; nodes: { id: number; key: number; color: "R" | "B"; x: number; y: number; parent: number | null }[] };

let tree = new Tree();
let ops: string[] = []; // "i5", "e3": what the share link replays
let queue: Frame[] = [];
let timer = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Layout: x by in-order position, y by depth.
function snapshot(step: Step): Frame {
  const nodes: Frame["nodes"] = [];
  let i = 0;
  const walk = (n: Node | null, depth: number) => {
    if (!n || n === tree.nil) return;
    walk(n.left, depth + 1);
    nodes.push({ id: n.id, key: n.data, color: n.color, x: i++, y: depth, parent: n.parent ? n.parent.id : null });
    walk(n.right, depth + 1);
  };
  walk(tree.root, 0);
  return { step, nodes };
}

function draw(frame: Frame, hot?: number) {
  const svg = $("#tree") as SVGSVGElement;
  const n = frame.nodes.length;
  const depth = Math.max(1, ...frame.nodes.map((v) => v.y + 1));
  const W = Math.max(320, n * 34 + 20), H = depth * 56 + 20;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.height = `${Math.min(H, 520)}px`;
  const pos = new Map(frame.nodes.map((v) => [v.id, { x: n === 1 ? W / 2 : 24 + (v.x * (W - 48)) / Math.max(1, n - 1), y: 28 + v.y * 56 }]));
  let edges = svg.querySelector("g.edges") as SVGGElement, layer = svg.querySelector("g.nodes") as SVGGElement;
  if (!edges) { edges = document.createElementNS(SVG, "g"); edges.classList.add("edges"); layer = document.createElementNS(SVG, "g"); layer.classList.add("nodes"); svg.append(edges, layer); }
  edges.replaceChildren();
  for (const v of frame.nodes) {
    if (v.parent === null || !pos.has(v.parent)) continue;
    const a = pos.get(v.parent)!, b = pos.get(v.id)!;
    const line = document.createElementNS(SVG, "line");
    line.classList.add("edge");
    line.setAttribute("x1", String(a.x)); line.setAttribute("y1", String(a.y));
    line.setAttribute("x2", String(b.x)); line.setAttribute("y2", String(b.y));
    edges.append(line);
  }
  const seen = new Set<string>();
  for (const v of frame.nodes) {
    const id = String(v.id);
    seen.add(id);
    let g = layer.querySelector(`g[data-id="${id}"]`) as SVGGElement | null;
    if (!g) {
      g = document.createElementNS(SVG, "g");
      g.dataset.id = id;
      const c = document.createElementNS(SVG, "circle");
      c.setAttribute("r", "15");
      const t = document.createElementNS(SVG, "text");
      g.append(c, t);
      g.addEventListener("click", () => run("e", Number(g!.dataset.key)));
      layer.append(g);
    }
    g.dataset.key = String(v.key);
    g.setAttribute("class", `node ${v.color}${hot === v.key ? " hot" : ""}`);
    g.setAttribute("aria-label", `${v.key} ${v.color === "R" ? "red" : "black"}`);
    (g.querySelector("text") as SVGTextElement).textContent = String(v.key);
    const p = pos.get(v.id)!;
    g.style.transform = `translate(${p.x}px, ${p.y}px)`;
  }
  layer.querySelectorAll("g[data-id]").forEach((g) => { if (!seen.has((g as SVGGElement).dataset.id!)) g.remove(); });
}

function describe(s: Step): string {
  switch (s.kind) {
    case "insert": return `insert ${s.key} as a red node`;
    case "erase": return `erase ${s.key}`;
    case "swap": return `${s.a} has two children: swap it with its successor ${s.b}`;
    case "rotate": return `rotate ${s.dir} at ${s.at}`;
    case "color": return `colour ${s.key} ${s.to === "R" ? "red" : "black"}`;
    case "missing": return `${s.key}: ${tree.find(s.key) ? "already in the tree" : "not in the tree"}`;
  }
}

function stats() {
  $("#size").textContent = String(tree.size);
  $("#height").textContent = String(tree.height());
  $("#bh").textContent = String(tree.blackHeight());
  $("#limit").textContent = String(Math.floor(2 * Math.log2(tree.size + 1)));
  const r = tree.check();
  const el = $("#rules");
  el.textContent = r === "ok" ? "rules hold: black root, no red under red, same black height on every path" : `broken: ${r}`;
  el.className = r === "ok" ? "ok" : "bad";
  document.documentElement.dataset.rules = r;
}

function play() {
  clearTimeout(timer);
  const next = () => {
    const f = queue.shift();
    if (!f) { document.documentElement.dataset.idle = "yes"; return; }
    const li = $("#log").querySelector(`li[data-frame="${(f as unknown as { n: number }).n}"]`);
    $("#log").querySelectorAll("li.now").forEach((x) => x.classList.remove("now"));
    li?.classList.add("now");
    li?.scrollIntoView({ block: "nearest" });
    const s = f.step;
    draw(f, s.kind === "rotate" ? s.at : s.kind === "color" || s.kind === "insert" || s.kind === "erase" ? s.key : undefined);
    timer = window.setTimeout(next, reduced ? 0 : 380);
  };
  document.documentElement.dataset.idle = "no";
  next();
}

let frameNo = 0;
function run(op: "i" | "e", key: number, animate = true) {
  $("#error").textContent = "";
  if (!Number.isInteger(key) || Math.abs(key) > 999) { $("#error").textContent = "keys are whole numbers from -999 to 999"; return; }
  const frames: Frame[] = [];
  tree.onStep = (s) => { if (s.kind !== "missing") frames.push(snapshot(s)); };
  const done = op === "i" ? tree.insert(key) : tree.erase(key);
  tree.onStep = null;
  const end = snapshot({ kind: op === "i" ? "insert" : "erase", key });
  const log = $("#log");
  const head = document.createElement("li");
  head.className = "op";
  head.textContent = `${op === "i" ? "insert" : "erase"} ${key}${done ? "" : op === "i" ? " (already there)" : " (not found)"}`;
  log.append(head);
  if (done) {
    ops.push(op + key);
    for (const f of frames) {
      const li = document.createElement("li");
      li.textContent = describe(f.step);
      li.dataset.frame = String(++frameNo);
      (f as unknown as { n: number }).n = frameNo;
      log.append(li);
    }
  }
  log.scrollTop = log.scrollHeight;
  history.replaceState(null, "", "#" + ops.join(","));
  stats();
  if (animate && done) { queue.push(...frames, end); play(); }
  else { queue = []; draw(end); }
}

function reset() {
  tree = new Tree(); ops = []; queue = []; frameNo = 0;
  clearTimeout(timer);
  $("#log").replaceChildren();
  ($("#tree") as SVGSVGElement).replaceChildren();
  history.replaceState(null, "", location.pathname);
  draw(snapshot({ kind: "insert", key: 0 }));
  stats();
}

function replay(list: string[], animateLast = false) {
  reset();
  list.forEach((o, i) => {
    const m = o.match(/^([ie])(-?\d+)$/);
    if (m) run(m[1] as "i" | "e", Number(m[2]), animateLast && i === list.length - 1);
  });
  if (!animateLast) draw(snapshot({ kind: "insert", key: 0 }));
}

const presets: [string, string[]][] = [
  ["1 to 9 in order", Array.from({ length: 9 }, (_, i) => `i${i + 1}`)],
  ["erase a black leaf", [...Array.from({ length: 9 }, (_, i) => `i${i + 1}`), "e6", "e1"]],
  ["erase the root", ["i8", "i4", "i12", "i2", "i6", "i10", "i14", "i1", "e8"]],
  ["15 shuffled", ["i8", "i3", "i13", "i1", "i11", "i5", "i15", "i2", "i9", "i14", "i4", "i7", "i12", "i6", "i10"]],
  ["descending 20", Array.from({ length: 20 }, (_, i) => `i${20 - i}`)],
];
for (const [label, list] of presets) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.addEventListener("click", () => replay(list, true));
  $(".presets").append(b);
}

const key = () => Number(($("#key") as HTMLInputElement).value);
$("#ops").addEventListener("submit", (e) => { e.preventDefault(); if (($("#key") as HTMLInputElement).value !== "") run("i", key()); });
$("[data-erase]").addEventListener("click", () => { if (($("#key") as HTMLInputElement).value !== "") run("e", key()); });
$("[data-random]").addEventListener("click", () => {
  let k = 0;
  for (let tries = 0; tries < 50; tries++) { k = 1 + Math.floor(Math.random() * 99); if (!tree.find(k)) break; }
  run("i", k);
});
$("[data-clear]").addEventListener("click", reset);
$("[data-share]").addEventListener("click", async () => {
  try {
    if (navigator.share) await navigator.share({ title: document.title, url: location.href });
    else { await navigator.clipboard.writeText(location.href); $("[data-share]").textContent = "Copied"; }
  } catch { /* cancelled */ }
});

const fromHash = location.hash.slice(1).split(",").filter(Boolean);
if (fromHash.length) replay(fromHash); else replay(presets[0][1]);

// Probe for the Playwright tests.
(globalThis as unknown as { rb: unknown }).rb = {
  trace,
  show: () => tree.show(),
  check: () => tree.check(),
  keys: () => tree.keys(),
  run: (op: "i" | "e", k: number) => run(op, k, false),
};
