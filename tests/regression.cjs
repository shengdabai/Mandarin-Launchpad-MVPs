const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Lightweight real-tree DOM fixture: tests actual DOM nodes, attributes,
// event dispatch, focus, and zero innerHTML usage without a full browser.
function createDom() {
  let activeElement = null;

  class MockTextNode {
    constructor(text) {
      this.nodeType = 3;
      this.textContent = String(text);
      this.parentNode = null;
    }
    remove() {
      if (this.parentNode) this.parentNode.removeChild(this);
    }
  }

  function camelToKebab(name) {
    return name.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  }
  function kebabToCamel(name) {
    return name.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
  }

  function parseSimpleSelector(part) {
    const tokens = { tag: null, id: null, classes: [], attrs: [] };
    let rest = part.trim();
    const tagMatch = rest.match(/^[a-zA-Z][a-zA-Z0-9-]*/);
    if (tagMatch) {
      tokens.tag = tagMatch[0].toUpperCase();
      rest = rest.slice(tagMatch[0].length);
    }
    const attrRe = /\[([^\]=^]+)(?:(\^?=)(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g;
    rest = rest.replace(attrRe, (_, name, op, dq, sq, bare) => {
      const value = dq !== undefined ? dq : sq !== undefined ? sq : bare !== undefined ? bare : null;
      tokens.attrs.push({ name: name.trim(), op: op || null, value });
      return "";
    });
    const idMatch = rest.match(/#([a-zA-Z0-9_-]+)/);
    if (idMatch) {
      tokens.id = idMatch[1];
      rest = rest.replace(idMatch[0], "");
    }
    for (const m of rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)) {
      tokens.classes.push(m[1]);
    }
    return tokens;
  }

  function matchesSimple(el, part) {
    const t = parseSimpleSelector(part);
    if (t.tag && el.tagName !== t.tag) return false;
    if (t.id && el.id !== t.id) return false;
    for (const cls of t.classes) {
      if (!el.classList.contains(cls)) return false;
    }
    for (const attr of t.attrs) {
      if (!el.hasAttribute(attr.name)) return false;
      const actual = el.getAttribute(attr.name);
      if (attr.op === "^=" && !String(actual).startsWith(attr.value)) return false;
      else if (attr.op === "=" && actual !== attr.value) return false;
    }
    return true;
  }

  function matchesSelector(el, selector) {
    return selector.split(",").some((branch) => {
      const parts = branch.trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return false;
      if (!matchesSimple(el, parts[parts.length - 1])) return false;
      let cursor = el.parentNode;
      for (let i = parts.length - 2; i >= 0; i -= 1) {
        while (cursor && cursor.nodeType === 1 && !matchesSimple(cursor, parts[i])) {
          cursor = cursor.parentNode;
        }
        if (!cursor || cursor.nodeType !== 1) return false;
        cursor = cursor.parentNode;
      }
      return true;
    });
  }

  class MockElement {
    constructor(tagName) {
      this.nodeType = 1;
      this.tagName = String(tagName).toUpperCase();
      this.parentNode = null;
      this.childNodes = [];
      this._attrs = new Map();
      this._listeners = new Map();
      this.value = "";
      this.focusCount = 0;
      this.clickCount = 0;
      const self = this;
      this.dataset = new Proxy({}, {
        get(_target, prop) {
          if (typeof prop !== "string") return undefined;
          return self._attrs.get(`data-${camelToKebab(prop)}`);
        },
        set(_target, prop, val) {
          self._attrs.set(`data-${camelToKebab(String(prop))}`, String(val));
          return true;
        },
        deleteProperty(_target, prop) {
          self._attrs.delete(`data-${camelToKebab(String(prop))}`);
          return true;
        },
        ownKeys() {
          return [...self._attrs.keys()]
            .filter((k) => k.startsWith("data-"))
            .map((k) => kebabToCamel(k.slice(5)));
        },
        getOwnPropertyDescriptor(_target, prop) {
          const key = `data-${camelToKebab(String(prop))}`;
          if (!self._attrs.has(key)) return undefined;
          return { configurable: true, enumerable: true, value: self._attrs.get(key) };
        }
      });
      this.classList = {
        _list() {
          const raw = self._attrs.get("class") || "";
          return raw.split(/\s+/).filter(Boolean);
        },
        contains(name) { return this._list().includes(name); },
        add(...names) {
          const set = new Set(this._list());
          names.forEach((n) => set.add(n));
          self._attrs.set("class", [...set].join(" "));
        },
        remove(...names) {
          const set = new Set(this._list());
          names.forEach((n) => set.delete(n));
          self._attrs.set("class", [...set].join(" "));
        },
        toggle(name, force) {
          const has = this.contains(name);
          const next = force === undefined ? !has : Boolean(force);
          if (next) this.add(name);
          else this.remove(name);
          return next;
        }
      };
    }
    get id() { return this._attrs.get("id") || ""; }
    set id(val) { this._attrs.set("id", String(val)); }
    get className() { return this._attrs.get("class") || ""; }
    set className(val) { this._attrs.set("class", String(val)); }
    get hidden() { return this._attrs.has("hidden"); }
    set hidden(val) {
      if (val) this._attrs.set("hidden", "");
      else this._attrs.delete("hidden");
    }
    get disabled() { return this._attrs.has("disabled"); }
    set disabled(val) {
      if (val) this._attrs.set("disabled", "");
      else this._attrs.delete("disabled");
    }
    get open() { return this._attrs.has("open"); }
    set open(val) {
      if (val) this._attrs.set("open", "");
      else this._attrs.delete("open");
    }
    get firstChild() { return this.childNodes[0] || null; }
    get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur === doc.body) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    get textContent() {
      return this.childNodes.map((n) => n.textContent).join("");
    }
    set textContent(val) {
      this.childNodes.forEach((n) => { n.parentNode = null; });
      this.childNodes = [];
      if (val !== "" && val !== null && val !== undefined) {
        this.appendChild(new MockTextNode(val));
      }
    }
    setAttribute(name, val) {
      this._attrs.set(String(name), String(val));
    }
    getAttribute(name) {
      return this._attrs.has(String(name)) ? this._attrs.get(String(name)) : null;
    }
    hasAttribute(name) { return this._attrs.has(String(name)); }
    removeAttribute(name) { this._attrs.delete(String(name)); }
    appendChild(node) {
      if (node.parentNode) node.parentNode.removeChild(node);
      node.parentNode = this;
      this.childNodes.push(node);
      return node;
    }
    removeChild(node) {
      const idx = this.childNodes.indexOf(node);
      if (idx >= 0) {
        this.childNodes.splice(idx, 1);
        node.parentNode = null;
      }
      return node;
    }
    remove() {
      if (this.parentNode) this.parentNode.removeChild(this);
    }
    replaceChildren(...nodes) {
      this.childNodes.forEach((n) => { n.parentNode = null; });
      this.childNodes = [];
      for (const node of nodes) {
        this.appendChild(typeof node === "string" ? new MockTextNode(node) : node);
      }
    }
    focus() {
      this.focusCount += 1;
      activeElement = this;
    }
    click() {
      this.clickCount += 1;
      return this.fire("click");
    }
    showModal() {
      this.open = true;
    }
    close() {
      this.open = false;
      this.fire("close");
    }
    addEventListener(type, handler) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(handler);
    }
    removeEventListener(type, handler) {
      const list = this._listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(handler);
      if (idx >= 0) list.splice(idx, 1);
    }
    fire(type, overrides = {}) {
      const list = this._listeners.get(type) || [];
      let defaultPrevented = false;
      const event = {
        type,
        target: overrides.target || this,
        currentTarget: this,
        defaultPrevented: false,
        preventDefault() {
          defaultPrevented = true;
          this.defaultPrevented = true;
        },
        ...overrides
      };
      let result;
      for (const fn of [...list]) {
        result = fn(event);
      }
      event.defaultPrevented = defaultPrevented;
      return result;
    }
    querySelectorAll(selector) {
      const found = [];
      const walk = (node) => {
        for (const child of node.childNodes) {
          if (child.nodeType === 1) {
            if (matchesSelector(child, selector)) found.push(child);
            walk(child);
          }
        }
      };
      walk(this);
      return found;
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    }
  }

  const body = new MockElement("body");
  const doc = {
    body,
    get activeElement() { return activeElement && activeElement.isConnected ? activeElement : body; },
    createElement: (tag) => new MockElement(tag),
    createTextNode: (text) => new MockTextNode(text),
    querySelector: (sel) => body.querySelector(sel),
    querySelectorAll: (sel) => body.querySelectorAll(sel)
  };

  function addShellEl(tag, id, parent = body, attrs = {}) {
    const node = new MockElement(tag);
    if (id) node.id = id;
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent.appendChild(node);
    return node;
  }

  addShellEl("nav", "product-nav");
  addShellEl("span", "progress-count");
  addShellEl("p", "progress-status", body, { "data-state": "partial" });
  const workspace = addShellEl("main", "workspace");
  addShellEl("p", "route-kicker", workspace);
  addShellEl("button", "open-evidence", workspace);
  addShellEl("button", "reset-data", workspace);
  addShellEl("div", "offline-banner", workspace, { hidden: "" });
  const loadingBanner = addShellEl("div", "loading-banner", workspace, { hidden: "", "aria-busy": "false" });
  addShellEl("span", "loading-text", loadingBanner);
  addShellEl("div", "error-banner", workspace, { hidden: "", role: "alert" });
  addShellEl("div", "permission-banner", workspace, { hidden: "", role: "alert" });
  const draftBanner = addShellEl("div", "draft-banner", workspace, { hidden: "" });
  addShellEl("span", "draft-banner-text", draftBanner);
  addShellEl("button", "cancel-draft-restore", draftBanner, { disabled: "" });
  addShellEl("div", "empty-state-region", workspace, { hidden: "" });
  addShellEl("section", "view", workspace);
  addShellEl("p", "pagination-live", workspace);
  const dialog = addShellEl("dialog", "evidence-dialog");
  addShellEl("button", "close-evidence", dialog);
  addShellEl("div", "toast");

  return { doc, MockElement };
}

function lab(globals = {}) {
  const { doc } = createDom();
  const listeners = new Map();
  const intervals = new Map();
  const timeouts = new Map();
  const storage = new Map();
  const sessionMap = new Map();
  let timerId = 0;

  const navObj = { onLine: true, ...(globals.navigator || {}) };
  const context = vm.createContext({
    structuredClone,
    console,
    URLSearchParams,
    AbortController: typeof AbortController === "function" ? AbortController : undefined,
    document: doc,
    location: { hash: "" },
    history: { replaceState(_state, _title, hash) { context.location.hash = hash; } },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key)
    },
    sessionStorage: {
      getItem: (key) => sessionMap.get(key) ?? null,
      setItem: (key, value) => sessionMap.set(key, String(value)),
      removeItem: (key) => sessionMap.delete(key)
    },
    setTimeout(fn) { const id = ++timerId; timeouts.set(id, fn); return id; },
    clearTimeout: (id) => timeouts.delete(id),
    setInterval(fn) { const id = ++timerId; intervals.set(id, fn); return id; },
    clearInterval: (id) => intervals.delete(id),
    ...globals,
    navigator: navObj
  });

  context.window = {
    addEventListener: (type, handler) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },
    scrollTo() {},
    confirm: () => true,
    ...(globals.speechSynthesis ? { speechSynthesis: globals.speechSynthesis } : {})
  };

  vm.runInContext(fs.readFileSync(path.join(__dirname, "../app.js"), "utf8"), context);
  const run = (code) => vm.runInContext(code, context);
  return {
    doc,
    element: (sel) => doc.querySelector(sel),
    elements: (sel) => doc.querySelectorAll(sel),
    run,
    intervals,
    timeouts,
    storage,
    sessionMap,
    navigator: navObj,
    event(type) { (listeners.get(type) || []).forEach((fn) => fn()); },
    hash(id) { context.location.hash = `#${id}`; this.event("hashchange"); },
    route(id) { run(`route(${JSON.stringify(id)})`); }
  };
}

// All media APIs are fixtures: no permission prompt, device, file, or network access.
function microphone(options = {}) {
  const requests = [], recorders = [], blobs = [], revoked = [], audio = [];
  class Recorder {
    constructor(stream) {
      if (options.constructError) throw new Error("fixture constructor failed");
      this.stream = stream;
      this.state = "inactive";
      this.mimeType = "audio/webm";
      this.events = new Map();
      this.stops = 0;
      recorders.push(this);
    }
    addEventListener(type, callback) { this.events.set(type, callback); }
    start() {
      if (options.startError) throw new Error("fixture start failed");
      this.state = "recording";
    }
    stop() {
      this.stops++;
      if (options.stopError) throw new Error("fixture stop failed");
      this.state = "inactive";
    }
    emit(type, event = {}) { this.events.get(type)?.(event); }
    finish(text = "sample") {
      this.emit("dataavailable", { data: new Blob(text ? [text] : []) });
      this.emit("stop");
    }
  }
  const app = lab({
    Blob,
    MediaRecorder: options.unsupported ? undefined : Recorder,
    navigator: { mediaDevices: { getUserMedia() {
      return new Promise((resolve, reject) => requests.push({ resolve, reject }));
    } } },
    URL: {
      createObjectURL(blob) { blobs.push(blob); return `blob:fixture-${blobs.length}`; },
      revokeObjectURL(url) { revoked.push(url); }
    },
    Audio: class {
      constructor(url) { this.url = url; this.pauses = 0; audio.push(this); }
      play() { return options.playError ? Promise.reject(new Error("fixture blocked playback")) : Promise.resolve(); }
      pause() { this.pauses++; }
    }
  });
  function stream() {
    const track = { stops: 0, stop() { this.stops++; } };
    return { track, getTracks: () => [track] };
  }
  async function begin() {
    app.route("tone");
    const pending = app.element("#record-tone").fire("click");
    const media = stream();
    requests.at(-1).resolve(media);
    await pending;
    return media;
  }
  return { app, requests, recorders, blobs, revoked, audio, stream, begin };
}

test("late microphone permission is released after leaving and returning", async () => {
  const { app, requests, recorders, stream } = microphone();
  app.route("tone");
  const pending = app.element("#record-tone").fire("click");
  app.hash("home");
  app.hash("tone");
  const media = stream();
  requests[0].resolve(media);
  await pending;
  assert.equal(media.track.stops, 1);
  assert.equal(recorders.length, 0);
  assert.equal(app.run("state.completed.tone"), undefined);
});

test("permission and stop finalization cannot be started twice", async () => {
  const { app, requests, recorders, stream } = microphone();
  app.route("tone");
  const pending = app.element("#record-tone").fire("click");
  assert.equal(app.element("#record-tone").disabled, true);
  app.element("#record-tone").fire("click");
  assert.equal(requests.length, 1);
  requests[0].resolve(stream());
  await pending;
  assert.equal(app.element("#record-tone").disabled, false);
  await app.element("#record-tone").fire("click");
  await app.element("#record-tone").fire("click");
  assert.equal(recorders[0].stops, 1);
  assert.equal(requests.length, 1);
  recorders[0].finish();
  assert.equal(app.element("#record-tone").disabled, false);
  assert.equal(app.run("state.completed.tone"), true);
});

for (const failure of ["constructError", "startError"]) {
  test(`${failure} releases the microphone and allows retry`, async () => {
    const options = { [failure]: true };
    const { app, begin, requests } = microphone(options);
    const media = await begin();
    assert.equal(media.track.stops, 1);
    assert.equal(app.element("#record-tone").disabled, false);
    assert.equal(app.run("state.completed.tone"), undefined);
    options[failure] = false;
    const retry = app.element("#record-tone").fire("click");
    requests.at(-1).resolve({ getTracks: () => [] });
    await retry;
    assert.equal(app.element("#record-tone").textContent, "■ Stop");
  });
}

test("permission denial enables retry without saving progress and shows permission guidance", async () => {
  const { app, requests } = microphone();
  app.route("tone");
  const pending = app.element("#record-tone").fire("click");
  requests[0].reject(new Error("NotAllowedError: fixture permission denied"));
  await pending;
  assert.equal(app.element("#record-tone").disabled, false);
  assert.equal(app.run("state.completed.tone"), undefined);
  assert.equal(app.element("#permission-banner").hidden, false);
  assert.match(app.element("#permission-banner").textContent, /Microphone permission denied/i);
});

test("unsupported recorder never requests microphone access", () => {
  const { app, requests } = microphone({ unsupported: true });
  app.route("tone");
  app.element("#record-tone").fire("click");
  assert.equal(requests.length, 0);
  assert.match(app.element("#record-status").textContent, /not available/i);
});

test("old recorder events cannot release or overwrite a newer recording", async () => {
  const { app, begin, requests, stream, recorders, blobs } = microphone();
  await begin();
  await app.element("#record-tone").fire("click");
  recorders[0].finish("first");
  const pending = app.element("#record-tone").fire("click");
  const media = stream();
  requests[1].resolve(media);
  await pending;
  recorders[0].finish("stale");
  assert.equal(blobs.length, 1);
  assert.equal(media.track.stops, 0);
  await app.element("#record-tone").fire("click");
  recorders[1].finish("second");
  assert.equal(await blobs[1].text(), "second");
  assert.equal(media.track.stops, 1);
});

test("late permission denial cannot interrupt the new recording", async () => {
  const { app, requests, stream, recorders } = microphone();
  app.route("tone");
  const old = app.element("#record-tone").fire("click");
  app.hash("home");
  app.hash("tone");
  const next = app.element("#record-tone").fire("click");
  const media = stream();
  requests[1].resolve(media);
  await next;
  requests[0].reject(new Error("fixture late denial"));
  await old;
  assert.equal(media.track.stops, 0);
  assert.equal(recorders[0].state, "recording");
  assert.equal(app.element("#record-tone").textContent, "■ Stop");
});

test("a throwing recorder stop still releases microphone tracks", async () => {
  const { app, begin } = microphone({ stopError: true });
  const media = await begin();
  await app.element("#record-tone").fire("click");
  assert.equal(media.track.stops, 1);
  assert.equal(app.element("#record-tone").disabled, false);
  assert.equal(app.run("state.completed.tone"), undefined);
});

test("a failed second capture keeps the last playable recording", async () => {
  const { app, begin, requests, recorders, revoked } = microphone();
  await begin();
  await app.element("#record-tone").fire("click");
  recorders[0].finish();
  const retry = app.element("#record-tone").fire("click");
  requests[1].reject(new Error("fixture permission denied"));
  await retry;
  assert.deepEqual(revoked, []);
  assert.equal(app.element("#play-recording").disabled, false);
});

test("tone question redraw cancels both pending and active recording", async () => {
  const { app, begin, requests, stream, recorders } = microphone();
  const active = await begin();
  app.run("renderTone()");
  assert.equal(active.track.stops, 1);
  assert.equal(recorders[0].stops, 1);
  const pending = app.element("#record-tone").fire("click");
  app.run("renderTone()");
  const late = stream();
  requests[1].resolve(late);
  await pending;
  assert.equal(late.track.stops, 1);
  assert.equal(recorders.length, 1);
});

test("recorder errors and empty recordings never mark practice complete", async () => {
  for (const type of ["error", "empty"]) {
    const { app, begin, recorders, blobs } = microphone();
    const media = await begin();
    if (type === "error") recorders[0].emit("error");
    else {
      await app.element("#record-tone").fire("click");
      recorders[0].finish("");
    }
    assert.equal(media.track.stops, 1, type);
    assert.equal(blobs.length, 0, type);
    assert.equal(app.run("state.completed.tone"), undefined, type);
    assert.equal(app.element("#record-tone").disabled, false, type);
  }
});

test("pagehide cancels capture and releases a saved playback URL", async () => {
  const { app, begin, recorders, revoked, audio } = microphone();
  const media = await begin();
  app.event("pagehide");
  assert.equal(media.track.stops, 1);
  recorders[0].finish();
  assert.equal(app.run("state.completed.tone"), undefined);
  await begin();
  await app.element("#record-tone").fire("click");
  recorders[1].finish();
  await app.element("#play-recording").fire("click");
  app.event("pagehide");
  assert.equal(audio[0].pauses, 1);
  assert.deepEqual(revoked, ["blob:fixture-1"]);
});

test("playback failure is handled and overlapping playback is paused", async () => {
  const options = { playError: true };
  const { app, begin, recorders, audio } = microphone(options);
  await begin();
  await app.element("#record-tone").fire("click");
  recorders[0].finish();
  await app.element("#play-recording").fire("click");
  assert.match(app.element("#toast").textContent, /playback|play recording/i);
  assert.equal(app.element("#error-banner").hidden, false);
  options.playError = false;
  await app.element("#play-recording").fire("click");
  await app.element("#play-recording").fire("click");
  assert.equal(audio.at(-2).pauses, 1);
  app.hash("home");
  assert.equal(audio.at(-1).pauses, 1);
});

function speech() {
  let voices = [];
  const waiting = new Set(), played = [], active = [];
  const app = lab({
    speechSynthesis: {
      getVoices: () => voices,
      addEventListener(_type, handler) { waiting.add(handler); },
      removeEventListener(_type, handler) { waiting.delete(handler); },
      cancel() { active.length = 0; },
      speak(utterance) { played.push(utterance); active.push(utterance); }
    },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } }
  });
  return { app, played, active, waiting, ready() {
    voices = [{ lang: "zh-CN" }];
    [...waiting].forEach((handler) => handler());
  } };
}

test("leaving an exercise cancels pending speech and clears loading indicator", async () => {
  const { app, ready, played } = speech();
  app.route("flow");
  const pending = app.run('speak("测试")');
  assert.equal(app.element("#loading-banner").hidden, false);
  assert.equal(app.element("#loading-banner").getAttribute("aria-busy"), "true");
  app.hash("home");
  assert.equal(app.element("#loading-banner").hidden, true);
  assert.equal(app.element("#loading-banner").getAttribute("aria-busy"), "false");
  ready();
  await pending;
  assert.equal(played.length, 0);
});

test("only the latest speech request plays and voice timers are released", async () => {
  const { app, ready, played, waiting, active } = speech();
  app.route("flow");
  const first = app.run('speak("first")');
  const second = app.run('speak("second")');
  ready();
  await Promise.all([first, second]);
  assert.deepEqual(played.map((item) => item.text), ["second"]);
  assert.equal(waiting.size, 0);
  assert.equal(app.timeouts.size, 0);
  assert.equal(app.element("#loading-banner").hidden, true);
  app.event("pagehide");
  assert.equal(active.length, 0);
});

test("history navigation stops the conversation timer", () => {
  const app = lab();
  app.route("talk");
  app.element("#start-talk").fire("click");
  assert.equal(app.intervals.size, 1);
  app.hash("home");
  assert.equal(app.intervals.size, 0);
  assert.equal(app.run("talkTimer"), null);
});

test("history navigation cancels sentence advance before returning to the exercise", () => {
  const app = lab();
  app.route("sentence");
  app.run("sentenceAnswer = [...sentenceTasks[0].chunks]");
  app.element("#check-sentence").fire("click");
  const pending = app.run("advanceTimer");
  assert.ok(app.timeouts.has(pending));
  app.hash("home");
  assert.equal(app.timeouts.has(pending), false);
  app.hash("sentence");
  assert.equal(app.run("sentenceQuestion"), 0);
});

test("history navigation stops the recorder and all microphone tracks", async () => {
  const { app, begin, recorders } = microphone();
  const stream = await begin();
  app.hash("home");
  assert.equal(recorders[0].stops, 1);
  assert.equal(stream.track.stops, 1);
  recorders[0].finish("discard this");
  assert.equal(app.run("state.completed.tone"), undefined);
});

test("reset cancels active practice timers and clears session drafts", () => {
  const app = lab();
  app.route("talk");
  app.element("#start-talk").fire("click");
  app.sessionMap.set("mandarin-field-lab-v1-drafts", JSON.stringify({ flow: { dictation: "你好" } }));
  app.element("#reset-data").fire("click");
  assert.equal(app.intervals.size, 0);
  assert.equal(app.sessionMap.size, 0);
});

test("unknown hash and skip link preserve the active route and timer", () => {
  const app = lab();
  app.route("talk");
  app.element("#start-talk").fire("click");
  app.hash("workspace");
  assert.equal(app.run("currentRoute"), "talk");
  assert.equal(app.intervals.size, 1);
});

for (const hash of ["#__proto__", "#constructor", "#toString", "#missing", "#workspace"]) {
  test(`initial hash ${hash} falls back to home`, () => {
    const app = lab({ location: { hash } });
    assert.equal(app.run("currentRoute"), "home");
    assert.match(app.element("#view").textContent, /Make your Chinese/);
    app.hash("flow");
    assert.equal(app.run("currentRoute"), "flow");
  });
}

test("a valid initial hash opens the requested exercise", () => {
  const app = lab({ location: { hash: "#cards" } });
  assert.equal(app.run("currentRoute"), "cards");
  assert.match(app.element("#view").textContent, /Make a context card/);
});

test("cloze replacement builds safe DOM text nodes without injecting HTML elements", () => {
  const app = lab();
  for (const [sentence, target, expectedText] of [
    ['lt <img src=x onerror="alert(1)"> lt', "lt", '＿＿ <img src=x onerror="alert(1)"> ＿＿'],
    ["amp & amp", "amp", "＿＿ & ＿＿"],
    ["我说<你好>，再说<你好>。", "<你好>", "我说＿＿，再说＿＿。"],
    ["我今天复习中文，明天复习。", "复习", "我今天＿＿中文，明天＿＿。"]
  ]) {
    app.run(`state.cards = [${JSON.stringify({ sentence, target, meaning: "<script>alert(1)</script>", due: 0, interval: 1 })}]`);
    app.route("cards");
    const clozeHeading = app.element('#view h2[lang="zh-CN"]');
    assert.ok(clozeHeading, sentence);
    assert.equal(clozeHeading.textContent, expectedText, sentence);
    assert.equal(app.elements("#view img").length, 0, "must never create <img> DOM node");
    assert.equal(app.elements("#view script").length, 0, "must never create <script> DOM node");
  }
});

for (const field of ["#fix-original", "#fix-corrected", "#fix-reason"]) {
  test(`Fixbook rejects whitespace in ${field} and preserves input`, () => {
    const app = lab();
    app.route("fixbook");
    app.element("#fix-original").value = "我昨天去超市";
    app.element("#fix-corrected").value = "我昨天去了超市";
    app.element("#fix-reason").value = "Completed event";
    app.element("#fix-source").value = "Teacher";
    app.element(field).value = " \n\t ";
    const count = app.run("state.fixes.length");
    app.element("#fix-form").fire("submit");
    assert.equal(app.run("state.fixes.length"), count);
    assert.equal(app.run("state.completed.fixbook"), undefined);
    assert.equal(app.storage.size, 0);
    assert.equal(app.element("#error-banner").hidden, false);
    assert.equal(app.element(field).value, " \n\t ");
  });
}

for (const field of ["#card-sentence", "#card-target", "#card-meaning"]) {
  test(`Context Cards rejects whitespace in ${field}`, () => {
    const app = lab();
    app.route("cards");
    app.element("#card-sentence").value = "我今天复习中文。";
    app.element("#card-target").value = "复习";
    app.element("#card-meaning").value = "review";
    app.element(field).value = " \n\t ";
    const count = app.run("state.cards.length");
    app.element("#card-form").fire("submit");
    assert.equal(app.run("state.cards.length"), count);
    assert.equal(app.storage.size, 0);
    assert.equal(app.element("#error-banner").hidden, false);
  });
}

for (const field of ["#proof-action", "#proof-context"]) {
  test(`Proof of Progress rejects whitespace in ${field}`, () => {
    const app = lab();
    app.route("proof");
    app.element("#proof-area").value = "listening";
    app.element("#proof-action").value = "Understood a message";
    app.element("#proof-context").value = "Practice";
    app.element(field).value = " \n\t ";
    app.element("#proof-form").fire("submit");
    assert.equal(app.run("state.proofs.length"), 0);
    assert.equal(app.storage.size, 0);
    assert.equal(app.element("#error-banner").hidden, false);
  });
}

test("valid form submissions trim, save, complete, and update partial progress status", () => {
  const app = lab();
  app.route("fixbook");
  for (const [id, value] of Object.entries({ "fix-original": " 我昨天去超市 ", "fix-corrected": " 我昨天去了超市 ", "fix-reason": " Completed event ", "fix-source": "Teacher" })) {
    app.element(`#${id}`).value = value;
  }
  app.element("#fix-form").fire("submit");
  assert.equal(app.run("state.fixes.at(-1).corrected"), "我昨天去了超市");
  assert.equal(app.element("#progress-status").dataset.state, "partial");

  app.route("cards");
  app.element("#card-sentence").value = " 我今天复习中文。 ";
  app.element("#card-target").value = " 复习 ";
  app.element("#card-meaning").value = " review ";
  app.element("#card-form").fire("submit");
  assert.equal(app.run("state.cards.at(-1).target"), "复习");

  app.route("proof");
  app.element("#proof-area").value = "listening";
  app.element("#proof-action").value = " Understood a message ";
  app.element("#proof-context").value = " Practice ";
  app.element("#proof-form").fire("submit");
  assert.equal(app.run("state.proofs[0].action"), "Understood a message");
  assert.equal(app.run("state.completed.fixbook && state.completed.cards && state.completed.proof"), true);
});

test("Hanzi recall rejects substrings and accepts exact meanings across all 7 bank items", () => {
  const app = lab();
  const cases = [
    [0, ["clear", "sunny", "clear / sunny"], "unclear"],
    [1, ["please", "invite", "please / invite"], "displeased"],
    [2, ["drink", "to drink"], "drinking"],
    [3, ["rest", "to rest"], "forest"],
    [4, ["accurate", "prepare", "accurate / prepare"], "inaccurate"],
    [5, ["discuss", "meeting", "discuss / meeting"], "discussing"],
    [6, ["change", "to change", "revise", "to change / revise"], "unchanged"]
  ];
  for (const [index, meanings, wrong] of cases) {
    app.run(`hanziQuestion = ${index}`);
    app.route("hanzi");
    app.element("#hanzi-meaning").value = wrong;
    app.element("#check-hanzi").fire("click");
    assert.equal(app.element("#hanzi-result").className, "result bad", wrong);
    for (const meaning of meanings) {
      app.element("#hanzi-meaning").value = ` ${meaning.toUpperCase()} `;
      app.element("#check-hanzi").fire("click");
      assert.equal(app.element("#hanzi-result").className, "result ok", meaning);
    }
  }
});

test("CJK IME guards block Enter during composition across all 7 CJK inputs", () => {
  const app = lab();

  // 1. Flow #dictation: Enter during isComposing/229/compositionstart must NOT check hearing
  app.route("flow");
  const dictation = app.element("#dictation");
  assert.equal(dictation.dataset.imeGuarded, "true");
  dictation.value = "你最近工作忙不忙？";
  dictation.fire("keydown", { key: "Enter", isComposing: true });
  assert.equal(app.element("#flow-result").textContent, "");
  dictation.fire("keydown", { key: "Enter", keyCode: 229 });
  assert.equal(app.element("#flow-result").textContent, "");
  dictation.fire("compositionstart");
  dictation.fire("keydown", { key: "Enter", isComposing: false });
  assert.equal(app.element("#flow-result").textContent, "");
  dictation.fire("compositionend");
  dictation.fire("keydown", { key: "Enter", isComposing: false });
  assert.match(app.element("#flow-result").textContent, /Exact match/);

  // 2-7. All other CJK inputs have IME guard active and preventDefault on composing Enter
  const routeFields = [
    ["fixbook", "#fix-original"],
    ["fixbook", "#fix-corrected"],
    ["bridge", "#bridge-input"],
    ["cards", "#card-sentence"],
    ["cards", "#card-target"],
    ["proof", "#proof-action"]
  ];
  for (const [routeId, selector] of routeFields) {
    app.route(routeId);
    const input = app.element(selector);
    assert.equal(input.dataset.imeGuarded, "true", `${routeId} ${selector}`);
    let prevented = false;
    input.fire("compositionstart");
    input.fire("keydown", { key: "Enter", isComposing: true, preventDefault() { prevented = true; } });
    assert.equal(prevented, true, `${routeId} ${selector} must preventDefault during composition`);
    input.fire("compositionend");
  }
});

test("accessible Evidence <dialog> opens, closes on Escape/backdrop, and returns focus", () => {
  const app = lab();
  const trigger = app.element("#open-evidence");
  const dialog = app.element("#evidence-dialog");
  assert.equal(dialog.open, false);
  trigger.fire("click");
  assert.equal(dialog.open, true);
  assert.equal(app.doc.activeElement, app.element("#close-evidence"));

  // Escape key closes and restores focus to trigger
  dialog.fire("keydown", { key: "Escape" });
  assert.equal(dialog.open, false);
  assert.equal(app.doc.activeElement, trigger);

  // Backdrop click closes dialog
  trigger.fire("click");
  assert.equal(dialog.open, true);
  dialog.fire("click", { target: dialog });
  assert.equal(dialog.open, false);
  assert.equal(app.doc.activeElement, trigger);
});

test("offline state, interrupted session draft recovery, and large-data pagination work cleanly", () => {
  const app = lab();

  // Offline banner reacts to navigator.onLine + offline/online events
  assert.equal(app.element("#offline-banner").hidden, true);
  app.navigator.onLine = false;
  app.event("offline");
  assert.equal(app.element("#offline-banner").hidden, false);
  app.navigator.onLine = true;
  app.event("online");
  assert.equal(app.element("#offline-banner").hidden, true);

  // Interrupted operation: draft saved in sessionStorage, restored after route switch, cancellable
  app.route("fixbook");
  const orig = app.element("#fix-original");
  orig.value = "我昨天去了喝咖啡";
  orig.fire("input");
  app.route("home");
  app.route("fixbook");
  assert.equal(app.element("#fix-original").value, "我昨天去了喝咖啡");
  assert.equal(app.element("#draft-banner").hidden, false);
  assert.equal(app.element("#cancel-draft-restore").disabled, false);
  app.element("#cancel-draft-restore").fire("click");
  assert.equal(app.element("#fix-original").value, "");
  assert.equal(app.element("#draft-banner").hidden, true);
  assert.equal(app.element("#cancel-draft-restore").disabled, true);

  // Large data: 26 fixes trigger cap notice, 5-per-page pagination, and search filter
  const manyFixes = Array.from({ length: 26 }, (_, i) => ({
    original: `原句${i + 1}`,
    corrected: `改句${i + 1}`,
    reason: i === 0 ? "special-keyword" : `reason ${i + 1}`,
    source: "Teacher",
    created: "2026-12-29"
  }));
  app.run(`state.fixes = ${JSON.stringify(manyFixes)}`);
  app.route("fixbook");
  assert.ok(app.element(".cap-notice"), "cap notice should render at >= 25 items");
  assert.equal(app.elements("#fix-list-host details.list-item").length, 5);
  assert.equal(app.element("#fix-prev").disabled, true);
  assert.equal(app.element("#fix-next").disabled, false);
  app.element("#fix-next").fire("click");
  assert.equal(app.element("#fix-prev").disabled, false);
  const search = app.element("#fix-search");
  search.focus();
  search.value = "special-keyword";
  search.fire("input");
  assert.equal(app.element("#fix-search"), search, "search input node must stay mounted across input events");
  assert.equal(app.doc.activeElement, search, "search input must retain focus");
  assert.equal(app.elements("#fix-list-host details.list-item").length, 1);
  search.value = "no-such-match-xyz";
  search.fire("input");
  assert.ok(app.element("#fix-list-host .empty-state"), "empty search state must render");
});

test("paginated search keeps input mounted, preserves multi-keystroke value & focus, and respects CJK IME", () => {
  const app = lab();
  app.run(`state.fixes = [
    { original: "我喝咖啡", corrected: "我在喝咖啡", reason: "ab-match", source: "Teacher", created: "2026-12-29" },
    { original: "我吃饭", corrected: "我在吃饭", reason: "other", source: "Teacher", created: "2026-12-29" }
  ]`);
  app.route("fixbook");
  const fixSearch = app.element("#fix-search");
  fixSearch.focus();
  assert.equal(app.doc.activeElement.id, "fix-search");

  // Type "a" then "ab" — node identity, value, and focus must all persist
  fixSearch.value = "a";
  fixSearch.fire("input");
  assert.equal(app.element("#fix-search"), fixSearch);
  assert.equal(fixSearch.value, "a");
  assert.equal(app.doc.activeElement.id, "fix-search");

  fixSearch.value = "ab";
  fixSearch.fire("input");
  assert.equal(app.element("#fix-search"), fixSearch);
  assert.equal(fixSearch.value, "ab");
  assert.equal(app.doc.activeElement.id, "fix-search");
  assert.equal(app.elements("#fix-list-host details.list-item").length, 1);

  // During CJK IME composition, input events must not re-render prematurely; compositionend commits filter
  fixSearch.fire("compositionstart");
  fixSearch.value = "zzz-composing";
  fixSearch.fire("input", { isComposing: true });
  assert.equal(app.elements("#fix-list-host details.list-item").length, 1, "must skip re-render during IME composition");
  fixSearch.value = "other";
  fixSearch.fire("compositionend");
  assert.equal(app.element("#fix-search"), fixSearch);
  assert.equal(app.doc.activeElement.id, "fix-search");
  assert.equal(app.elements("#fix-list-host details.list-item").length, 1);

  // Also verify #cards-search and #proof-search keep node & focus stable
  for (const [routeId, selector] of [["cards", "#cards-search"], ["proof", "#proof-search"]]) {
    app.route(routeId);
    const input = app.element(selector);
    input.focus();
    input.value = "a";
    input.fire("input");
    input.value = "ab";
    input.fire("input");
    assert.equal(app.element(selector), input, `${selector} must stay mounted`);
    assert.equal(input.value, "ab");
    assert.equal(app.doc.activeElement.id, selector.slice(1));
  }
});

test("SVG study plan export never emits lone surrogates and Markdown export escapes raw HTML", () => {
  const app = lab();
  app.run(`state.lastPlan = {
    area: "listening",
    context: ${JSON.stringify("😀".repeat(60))},
    tasks: planCatalog.listening,
    created: "2026-12-29T00:00:00Z"
  }`);
  const emojiSvg = app.run("buildStudyPlanSvg(state)");
  assert.equal(/[\uD800-\uDFFF]/.test(emojiSvg), false, "SVG must contain zero lone or raw UTF-16 surrogates");
  assert.equal(emojiSvg.isWellFormed(), true, "SVG must be well-formed Unicode");
  assert.ok(emojiSvg.includes("&#x1F600;"), "Emoji code points should be preserved as valid XML numeric entities");

  // Also check Extension-B CJK & pre-corrupted lone surrogate input
  app.run(`state.lastPlan.context = ${JSON.stringify("𠀀".repeat(60))}`);
  const extBSvg = app.run("buildStudyPlanSvg(state)");
  assert.equal(/[\uD800-\uDFFF]/.test(extBSvg), false, "Extension-B CJK truncation must not emit lone surrogates");

  app.run(`state.lastPlan.context = "broken\\uD83Dsurrogate"`);
  const brokenSvg = app.run("buildStudyPlanSvg(state)");
  assert.equal(/[\uD800-\uDFFF]/.test(brokenSvg), false, "Pre-corrupted lone surrogate must be sanitized");

  // Markdown export must escape raw HTML metacharacters in user-supplied fields
  app.run(`state.lastPlan.context = '<script>alert(1)</script> & <img src=x onerror=alert(2)>'`);
  app.run(`state.proofs = [{ area: "listening", action: "<b>Understood</b> <svg onload=alert(3)>", context: "<script>bad</script>", created: "2026-12-29T00:00:00Z" }]`);
  const md = app.run("buildStudyPlanMarkdown(state)");
  assert.equal(md.includes("<script>"), false, "Markdown must escape <script>");
  assert.equal(md.includes("<img"), false, "Markdown must escape <img");
  assert.equal(md.includes("<svg"), false, "Markdown must escape <svg");
  assert.equal(md.includes("<b>"), false, "Markdown must escape <b>");
  assert.ok(md.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(md.includes("&lt;svg onload=alert(3)&gt;"));
});

test("bottleneck-matched zturnsgo.com UTM CTA and dual JSON/Markdown/SVG exports work", async () => {
  const copied = [];
  const app = lab({
    navigator: {
      clipboard: {
        writeText: async (text) => { copied.push(text); }
      }
    }
  });

  // Verify every weakArea maps to zturnsgo.com UTM offers + Waffo pack with noopener noreferrer
  for (const area of ["listening", "tones", "speaking", "grammar", "characters"]) {
    app.route("next");
    app.element(`[data-area="${area}"]`).fire("click");
    const links = app.elements('#bottleneck-cta a[href^="https://zturnsgo.com/"]');
    assert.ok(links.length >= 4, `${area} must render 3 offers + Waffo pack`);
    for (const link of links) {
      const href = link.getAttribute("href");
      assert.match(href, /utm_source=mandarin-mvps/);
      assert.match(href, /utm_medium=tool/);
      assert.match(href, /utm_campaign=bottleneck/);
      assert.equal(link.getAttribute("rel"), "noopener noreferrer");
    }
    const packLink = links.find((l) => l.getAttribute("href").includes("pack="));
    assert.ok(packLink, `${area} must include Waffo ?pack= link`);
  }

  // Verify all external links across app use noopener noreferrer
  const allExternal = app.elements('a[target="_blank"]');
  for (const link of allExternal) {
    assert.equal(link.getAttribute("rel"), "noopener noreferrer");
  }

  // Verify Proof Export (JSON + Markdown + standalone SVG with XML escaping)
  app.run(`state.lastPlan = { area: "listening", context: "Call with <client> & team", tasks: planCatalog.listening, created: "2026-12-29T00:00:00Z" }`);
  app.route("proof");
  await app.element("#export-proof").fire("click");
  await app.element("#copy-plan-md").fire("click");
  assert.equal(copied.length, 2);
  const parsedJson = JSON.parse(copied[0]);
  assert.equal(parsedJson.weakArea, "characters");
  assert.match(copied[1], /# Mandarin Bottleneck & 15-Min Study Plan Card/);
  assert.match(copied[1], /zturnsgo\.com/);

  const svg = app.run("buildStudyPlanSvg(state)");
  assert.match(svg, /^<\?xml version="1\.0"/);
  assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.ok(svg.includes("Call with &lt;client&gt; &amp; team"), "SVG must XML-escape user context");
  assert.equal(svg.includes("<client>"), false);

  // Verify clipboard denial triggers permission-denied guidance banner
  const deniedApp = lab({
    navigator: {
      clipboard: {
        writeText: async () => { throw new Error("NotAllowedError"); }
      }
    }
  });
  deniedApp.route("proof");
  await deniedApp.element("#export-proof").fire("click");
  assert.equal(deniedApp.element("#permission-banner").hidden, false);
  assert.match(deniedApp.element("#permission-banner").textContent, /Clipboard permission denied/i);
});

test("practice banks have 6-8 items and zero city or brand-app literals", () => {
  const app = lab();
  assert.ok(app.run("flowPhrases.length >= 6 && flowPhrases.length <= 8"));
  assert.ok(app.run("tonePairs.length >= 6 && tonePairs.length <= 8"));
  assert.ok(app.run("scenarios.length >= 6 && scenarios.length <= 8"));
  assert.ok(app.run("sentenceTasks.length >= 6 && sentenceTasks.length <= 8"));
  assert.ok(app.run("hanziItems.length >= 6 && hanziItems.length <= 8"));
  const source = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
  assert.equal(/innerHTML/i.test(source), false, "app.js must have zero innerHTML usage");
  const blocked = Buffer.from("QmVpamluZ3xTaGFuZ2hhaXxTaGVuemhlbnxIYW5nemhvdXxHdWFuZ3pob3V8V2VDaGF0", "base64").toString("utf8");
  const blockedCjk = "\u5317\u4eac|\u4e0a\u6d77|\u6df1\u5733|\u676d\u5dde|\u5e7f\u5dde";
  assert.equal(new RegExp(`${blocked}|${blockedCjk}`, "i").test(source), false);
});

test("smoke runner closes its browser after an early test failure", async () => {
  let closed = 0;
  const messages = [];
  const fakeProcess = { env: {}, exitCode: 0 };
  const source = fs.readFileSync(path.join(__dirname, "smoke.cjs"), "utf8");
  await vm.runInNewContext(source, {
    __dirname,
    process: fakeProcess,
    console: { error: (message) => messages.push(message), log() {} },
    require(id) {
      if (id === "playwright") return { chromium: { launch: async () => ({
        newContext: async () => ({
          newPage: async () => { throw new Error("fixture page creation failed"); }
        }),
        newPage: async () => { throw new Error("fixture page creation failed"); },
        close: async () => { closed++; }
      }) } };
      if (id === "node:fs") return { mkdirSync() {}, writeFileSync() {} };
      if (id === "node:path") return path;
      throw new Error(`Unexpected dependency: ${id}`);
    }
  });
  assert.equal(fakeProcess.exitCode, 1);
  assert.match(messages[0], /fixture page creation failed/);
  assert.equal(closed, 1);
});
