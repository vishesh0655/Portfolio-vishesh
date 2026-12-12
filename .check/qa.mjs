// Functional QA over the DevTools protocol: interactions, console errors, captures.
import { spawn } from "node:child_process";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const root = "file:///C:/folder_project/portfolio%20website/";
const out = ".check";
await mkdir(out, { recursive: true });

const chrome = spawn("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-breakpad", "--no-first-run",
  "--hide-scrollbars", "--force-device-scale-factor=1", "--remote-debugging-port=9351",
  `--user-data-dir=${process.env.TEMP}\\cdp-qa`, "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 80 && !wsUrl; i++) {
  try {
    const list = await (await fetch("http://127.0.0.1:9351/json/list")).json();
    wsUrl = list.find((t) => t.type === "page")?.webSocketDebuggerUrl;
  } catch {}
  if (!wsUrl) await sleep(150);
}

const socket = new WebSocket(wsUrl);
await new Promise((r) => socket.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const logs = [];
socket.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result ?? m.error); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION " + (m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") logs.push("CONSOLE " + m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") logs.push("LOG " + m.params.entry.text + " " + (m.params.entry.url ?? ""));
  if (m.method === "Network.loadingFailed") logs.push("NETFAIL " + m.params.errorText + " " + m.params.type);
});
const send = (method, params = {}) => new Promise((resolve) => { pending.set(++id, resolve); socket.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return r?.result?.value;
};
const shot = async (name) => {
  const r = await send("Page.captureScreenshot", { format: "png" });
  await writeFile(join(out, name + ".png"), Buffer.from(r.data, "base64"));
};

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");

const viewport = async (w, h, mobile = false) =>
  send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });

const go = async (url, wait = 2600) => {
  await send("Page.navigate", { url });
  await sleep(wait);
};

// ---------------------------------------------------------------- projects page
await viewport(1280, 900);
await go(root + "projects.html");
console.log("PROJECTS initial:", JSON.stringify(await evaluate(`(() => ({
  cards: document.querySelectorAll('.project-grid .project').length,
  visible: [...document.querySelectorAll('.project-grid .project')].filter(c => !c.hidden).length,
  revealsIn: document.querySelectorAll('[data-reveal].is-in').length,
  revealsTotal: document.querySelectorAll('[data-reveal]').length
}))()`)));

// filter to AI tooling
await evaluate(`document.querySelector('[data-filter="AI tooling"]').click()`);
await sleep(500);
console.log("PROJECTS filtered:", JSON.stringify(await evaluate(`(() => ({
  pressed: document.querySelector('[data-filter="AI tooling"]').getAttribute('aria-pressed'),
  visible: [...document.querySelectorAll('.project-grid .project')].filter(c => !c.hidden).map(c => c.id)
}))()`)));
await evaluate(`document.querySelector('[data-filter="All projects"]').click()`);
await sleep(400);

// details disclosure
await evaluate(`document.querySelector('#tradex details summary').click()`);
await sleep(300);
console.log("PROJECTS details:", JSON.stringify(await evaluate(`(() => {
  const d = document.querySelector('#tradex details');
  return { open: d.open, text: d.querySelector('p').textContent.slice(0, 40) };
})()`)));

// eeg canvas painted?
console.log("PROJECTS canvas:", JSON.stringify(await evaluate(`(() => {
  const c = document.querySelector('.project-visual.eeg canvas');
  if (!c) return 'missing';
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 400) if (d[i] > 8) n++;
  return { w: c.width, h: c.height, painted: n };
})()`)));
await shot("qa-projects");

// skip link reachable above the header?
await evaluate(`document.querySelector('.skip-link').focus()`);
await sleep(300);
console.log("PROJECTS skip link:", JSON.stringify(await evaluate(`(() => {
  const el = document.querySelector('.skip-link');
  const r = el.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { focused: document.activeElement === el, top: Math.round(r.top), visible: r.top > -10, hitsSelf: hit === el, z: getComputedStyle(el).zIndex };
})()`)));

// ---------------------------------------------------------------- home page
await go(root + "index.html");
console.log("HOME intro:", JSON.stringify(await evaluate(`(() => ({
  h1: document.querySelector('h1').innerText,
  words: document.querySelectorAll('[data-words] .w').length,
  wordsOn: document.querySelectorAll('[data-words] .w.on').length,
  cards: document.querySelectorAll('.stack-card').length,
  deckCards: document.querySelectorAll('.deck-card').length,
  shelf: document.querySelectorAll('.project-shelf button').length
}))()`)));

// deck next
await evaluate(`document.querySelector('.deck-controls [data-step="1"]').click()`);
await sleep(500);
console.log("HOME deck:", JSON.stringify(await evaluate(`(() => ({
  status: document.querySelector('.deck-controls [aria-live]').textContent,
  visibleCard: [...document.querySelectorAll('.deck-card')].findIndex(c => !c.hidden),
  pressed: document.querySelector('.project-shelf [aria-pressed="true"]')?.textContent
}))()`)));

// scroll to CTA and check the word fill
await evaluate(`document.querySelector('.cta').scrollIntoView({block:'center'})`);
await sleep(1400);
console.log("HOME words:", JSON.stringify(await evaluate(`(() => ({
  total: document.querySelectorAll('[data-words] .w').length,
  on: document.querySelectorAll('[data-words] .w.on').length,
  firstOpacity: getComputedStyle(document.querySelector('[data-words] .w')).opacity
}))()`)));
await shot("qa-cta-words");

// trace canvas in the stack card
await evaluate(`document.querySelector('.stack').scrollIntoView()`);
await sleep(1200);
console.log("HOME stack canvas:", JSON.stringify(await evaluate(`(() => {
  const c = document.querySelector('.stack-art--eeg canvas');
  if (!c) return 'missing';
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 400) if (d[i] > 8) n++;
  return { w: c.width, h: c.height, painted: n };
})()`)));
await shot("qa-stack");

// ---------------------------------------------------------------- contact page
await viewport(390, 844, true);
await go(root + "contact.html");
console.log("CONTACT form:", JSON.stringify(await evaluate(`(() => {
  const f = document.querySelector('#inquiry');
  return { buttonDisabled: f.querySelector('button').disabled, fields: f.elements.length, status: f.querySelector('[role=status]').textContent };
})()`)));
await evaluate(`(() => { const f = document.querySelector('#inquiry'); f.elements.name.value = 'Test'; f.elements.email.value = 't@example.com'; f.elements.message.value = 'Hello'; })()`);
console.log("CONTACT submit handler:", JSON.stringify(await evaluate(`(() => {
  const f = document.querySelector('#inquiry');
  return { valid: f.checkValidity(), action: 'mailto', ready: !f.querySelector('button').disabled };
})()`)));

// ---------------------------------------------------------------- mobile home capture
await go(root + "index.html");
await shot("qa-mobile-home");

console.log("LOGS:", JSON.stringify(logs));
socket.close();
chrome.kill();
process.exit(0);
