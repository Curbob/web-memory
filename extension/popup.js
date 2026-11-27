const $ = id => document.getElementById(id);
let tab, current = null, results = [], sel = -1, timer;

// ---- small helpers

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;    // always textContent: note text came from web pages
  return e;
}

function when(iso) {
  if (!iso) return "";
  const d = new Date(iso), now = new Date();
  const days = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
  if (days === 0) return "today " + d.toTimeString().slice(0, 5);
  if (days === 1) return "yesterday";
  if (days < 7) return days + " days ago";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function openInObsidian(note) {
  chrome.tabs.update(tab.id, { url: note.obsidian_uri });   // Chrome asks to open Obsidian; the page stays
  window.close();
}

function openPage(note) {
  chrome.tabs.create({ url: note.url });
  window.close();
}

function noteRow(note, { card = false } = {}) {
  const row = el("div", card ? "card" : "item");
  if (!card) row.onclick = () => openPage(note);
  row.title = note.url;
  row.append(el("div", "title", note.title));
  const meta = el("div", "meta");
  meta.append(el("span", null, note.domain));
  meta.append(el("span", null, "· " + when(note.last_visited)));
  if (note.visits > 1) meta.append(el("span", null, `· ${note.visits} visits`));
  const obs = el("button", "obs", "Open in Obsidian");
  obs.onclick = e => { e.stopPropagation(); openInObsidian(note); };
  meta.append(obs);
  row.append(meta);
  if (note.summary) row.append(el("div", "summary", note.summary));
  return row;
}

function message(text) {
  $("results").replaceChildren(el("div", "empty", text));
}

// ---- views

async function showHome() {
  const box = $("results");
  const parts = [];
  if (current) {
    const first = current.first_visited ? when(current.first_visited) : "";
    parts.push(el("div", "section",
      `Seen before · ${current.visits} visit${current.visits === 1 ? "" : "s"}` + (first ? ` · first ${first}` : "")));
    parts.push(noteRow(current, { card: true }));
  }
  const r = await chrome.runtime.sendMessage({ type: "search", q: "", limit: 8 });
  if (r.error) { box.replaceChildren(...parts); if (!parts.length) message(r.error); return; }
  results = r.results.filter(n => !current || n.url !== current.url);
  sel = -1;
  if (results.length) {
    parts.push(el("div", "section", "Recent"));
    results.forEach(n => parts.push(noteRow(n)));
  } else if (!parts.length) {
    parts.push(el("div", "empty", "No pages yet. Stay on a page for a few seconds and it will show up here."));
  }
  box.replaceChildren(...parts);
}

async function runSearch(q) {
  if (!q.trim()) return showHome();
  const r = await chrome.runtime.sendMessage({ type: "search", q, limit: 25 });
  if ($("q").value !== q) return;                // a newer search is on its way
  if (r.error) return message(r.error);
  results = r.results; sel = results.length ? 0 : -1;
  if (!results.length) return message(`Nothing matches "${q}".`);
  $("results").replaceChildren(...results.map(n => noteRow(n)));
  highlight();
}

function highlight() {
  [...$("results").querySelectorAll(".item")].forEach((e, i) => e.classList.toggle("sel", i === sel));
  const s = $("results").querySelectorAll(".item")[sel];
  if (s) s.scrollIntoView({ block: "nearest" });
}

// ---- events

$("q").addEventListener("input", e => {
  clearTimeout(timer);
  const q = e.target.value;
  timer = setTimeout(() => runSearch(q), 150);
});

$("q").addEventListener("keydown", e => {
  if (!results.length) return;
  if (e.key === "ArrowDown") { sel = Math.min(results.length - 1, sel + 1); highlight(); e.preventDefault(); }
  if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); highlight(); e.preventDefault(); }
  if (e.key === "Enter" && sel >= 0) {
    if (e.shiftKey) openInObsidian(results[sel]); else openPage(results[sel]);
  }
});

$("paused").onchange = e => chrome.storage.sync.set({ paused: e.target.checked });

$("logNow").onclick = async () => {
  try {
    const r = await chrome.tabs.sendMessage(tab.id, { type: "logNow" });
    $("logNow").textContent = r && r.sent ? "Sent ✓" : "Not sent: " + ((r && r.reason) || "unknown");
  } catch { $("logNow").textContent = "Can't log this page (reload it first)"; }
};

$("block").onclick = async () => {
  const host = new URL(tab.url).hostname.replace(/^www\./, "");
  const { blocklist = DEFAULTS.blocklist } = await chrome.storage.sync.get("blocklist");
  await chrome.storage.sync.set({ blocklist: blocklist.trimEnd() + "\n" + host });
  $("block").disabled = true; $("block").textContent = "Blocked " + host;
};

// ---- start

async function init() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const s = { ...DEFAULTS, ...(await chrome.storage.sync.get(Object.keys(DEFAULTS))) };
  $("paused").checked = s.paused;
  const blocked = !tab || !tab.url || isBlocked(tab.url, parseBlocklist(s.blocklist));
  if (blocked) { $("block").disabled = true; $("block").textContent = "Site blocked"; }

  const st = $("status");
  if (!s.token) { st.textContent = "add token in Settings"; st.className = "bad"; message("Open Settings and paste the helper token."); return; }
  const h = await chrome.runtime.sendMessage({ type: "health" });
  if (h.status === 200) {
    st.textContent = (s.paused ? "paused" : h.body.ai ? "logging" : "logging, no summaries") +
      (h.pending ? ` · ${h.pending} queued` : "");
    st.className = s.paused ? "" : "ok";
  } else {
    st.textContent = h.status === 401 ? "token rejected" : "helper offline";
    st.className = "bad";
    message(h.status === 401 ? "The helper rejected the token. Paste it again in Settings."
                             : "The helper isn't running, so search is unavailable. See Troubleshooting in the README.");
    return;
  }

  if (!blocked) {
    const r = await chrome.runtime.sendMessage({ type: "lookup", url: tab.url });
    if (r && r.found) current = r.note;
  }
  showHome();
}

init();
