const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

function createApp(serviceWorker = null) {
  const elements = new Map();
  const createdElements = [];
  function makeElement() {
    return {
      hidden: false,
      value: "",
      textContent: "",
      files: [],
      dataset: {},
      listeners: {},
      attributes: {},
      children: [],
      clickCount: 0,
      style: { setProperty() {} },
      classList: { toggle() {}, add() {}, remove() {} },
      addEventListener(type, callback) { this.listeners[type] = callback; },
      click() { this.clickCount++; if (this.listeners.click) return this.listeners.click({ currentTarget: this }); },
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; delete this[name]; },
      remove() { this.removed = true; },
      showModal() { this.open = true; },
      close() { this.open = false; if (this.listeners.close) this.listeners.close(); },
      append(...children) { this.children.push(...children); },
      prepend(child) { this.children.unshift(child); },
      insertBefore(child, reference) { this.children.splice(this.children.indexOf(reference), 0, child); },
      replaceChildren() {},
      focus() {},
      setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
    };
  }
  function element(selector) {
    if (!elements.has(selector)) {
      const item = makeElement();
      item.querySelector = () => element(`${selector}:child`);
      elements.set(selector, item);
    }
    return elements.get(selector);
  }
  const document = {
    visibilityState: "visible",
    listeners: {},
    documentElement: makeElement(),
    createElement(tag) {
      const item = makeElement();
      item.tagName = tag;
      createdElements.push(item);
      if (tag === "audio") {
        item.paused = true;
        item.play = async () => { item.paused = false; item.listeners.play(); };
        item.pause = () => { item.paused = true; item.listeners.pause(); };
      }
      return item;
    },
    body: makeElement(),
    querySelector: element,
    querySelectorAll() { return []; },
    addEventListener(type, callback) { this.listeners[type] = callback; }
  };
  const window = { setTimeout, clearTimeout, setInterval, clearInterval, listeners: {}, addEventListener(type, callback) { this.listeners[type] = callback; }, matchMedia: (query) => ({ matches: query === "(prefers-reduced-motion: reduce)" }), location: { href: "https://example.test/", reload() {} } };
  window.history = { state: null, replaceState(_state, _title, url) { window.location.href = url; } };
  const storage = new Map();
  class TestUrl extends URL {}
  TestUrl.createObjectURL = () => "blob:test";
  TestUrl.revokeObjectURL = () => {};
  class TestImage {
    constructor() { this.naturalWidth = 1000; this.naturalHeight = 500; }
    set src(value) { Promise.resolve().then(() => this.onload()); }
  }
  const context = vm.createContext({
    window, document, navigator: serviceWorker ? { serviceWorker } : {}, console, URL: TestUrl, Blob, Image: TestImage, Intl, atob, setTimeout, clearTimeout,
    IntersectionObserver: class { observe() {} disconnect() {} },
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) { storage.set(key, value); },
      removeItem(key) { storage.delete(key); }
    },
    crypto: { randomUUID: () => "test-file" }
  });
  const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8")
    .replace(/^bootApp\(\);$/m, "");
  vm.runInContext(`${source}\nthis.testApi = {
    state, views, AVATAR_PRESETS, CHAT_EMOJI_CATEGORIES, displayError, renderChatEmojiPicker, insertChatEmoji, isReadByAll, addReadReceipt, queueReadReceipt,
    flushReadReceipts, noteTyping, stopTyping, applyAppearance,
    setAttachment, clearAttachment, sendMessage, startRecording, addMediaToBubble,
    addReplyGesture, setReaction, applyReaction, loadReactions, loadReplyMessages, isSingleEmoji, selectReply,
    enableNotifications, disableNotifications, refreshNotificationButton, startMessageEdit, applyMessageUpdate, buildMessageElement,
    selectPhotoEmoji, startApp, showView, openRoom, loadRoomAppearance, saveRoomColor, colorText, saveMediaToGallery,
    saveProfile, updateProfileHeader, searchUsers, messageAuthor, chooseAvatarPreset, uploadProfileAvatar,
    loadAppearance, bootApp, checkUpdatesOnResume, scheduleDeferredUpdate,
    escapeMessageSearchTerm, fetchMessageSearchMatches, searchMessages, navigateToMessageSearchResult,
    subscribeToInbox, refreshOpenRoomMessages, loadConversations, rememberIncomingShare, loadIncomingShare, selectConversation
  };`, context);
  return { ...context.testApi, document, element, context, createdElements };
}

function setupRoom(app, rpc) {
  app.state.user = { id: "sender" };
  app.state.currentRoom = { id: "room" };
  app.state.client = { rpc };
  app.views.home.hidden = false;
}

test("message search escapes LIKE wildcards and pages all room results in chronological order", async () => {
  const app = createApp();
  const rows = Array.from({ length: 501 }, (_, index) => ({
    id: `message-${String(index).padStart(3, "0")}`,
    room_id: "room",
    sender_id: "sender",
    body: `needle ${index}`,
    created_at: new Date(Date.UTC(2025, 0, 1, 0, index)).toISOString(),
    message_kind: "text",
    attachment_path: null,
    attachment_mime: null,
    reply_to_id: null,
    edited_at: null
  }));
  const ranges = [];
  let pattern;
  app.state.client = {
    from(table) {
      assert.equal(table, "messages");
      return {
        select(columns, options) {
          assert.match(columns, /reply_to_id/);
          if (options) assert.equal(options.count, "exact");
          return this;
        },
        eq(column, value) { assert.deepEqual([column, value], ["room_id", "room"]); return this; },
        ilike(column, value) { assert.equal(column, "body"); pattern = value; return this; },
        order() { return this; },
        async range(start, end) {
          ranges.push([start, end]);
          return { data: rows.slice(start, end + 1), count: start === 0 ? rows.length : null, error: null };
        }
      };
    }
  };

  assert.equal(app.escapeMessageSearchTerm("a%_\\b"), String.raw`a\%\_\\b`);
  const matches = await app.fetchMessageSearchMatches("room", "a%_\\b");
  assert.equal(pattern, String.raw`%a\%\_\\b%`);
  assert.deepEqual(ranges, [[0, 499], [500, 999]]);
  assert.equal(matches.length, 501);
  assert.equal(matches[0].id, "message-000");
  assert.equal(matches[500].id, "message-500");
});

test("message editing does not submit a form and conversation search controls are present", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const dialog = html.match(/<dialog id="edit-message-dialog"[\s\S]*?<\/dialog>/)[0];
  assert.doesNotMatch(dialog, /<form\b/i);
  assert.match(dialog, /<button id="edit-message-save"[^>]*type="button"/);
  assert.match(html, /<textarea id="edit-message-input" name="edited-message" autocomplete="off"/);
  assert.match(html, /id="message-search-button"/);
  assert.match(html, /id="message-search-input"/);
  assert.match(html, /id="message-search-count"/);
  assert.match(html, /id="message-search-prev"/);
  assert.match(html, /id="message-search-next"/);
});

test("password fields are usable only on the authentication screen", () => {
  const app = createApp();
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /<input id="anon-key"[^>]*type="text"/);
  assert.match(html, /<input id="login-password"[^>]*disabled/);
  assert.match(html, /<input id="signup-password"[^>]*disabled/);
  app.showView("auth");
  for (const selector of ["#login-password", "#signup-password"]) {
    const input = app.element(selector);
    assert.equal(input.type, "password");
    assert.equal(input.disabled, false);
    input.value = "test password";
  }
  app.showView("home");
  for (const selector of ["#login-password", "#signup-password"]) {
    const input = app.element(selector);
    assert.equal(input.value, "");
    assert.equal(input.disabled, true);
    assert.equal(input.type, "text");
  }
  app.showView("auth");
  assert.equal(app.element("#login-password").type, "password");
  assert.equal(app.element("#login-password").disabled, false);
});

test("failed login keeps the password field active for retry", async () => {
  const app = createApp();
  app.showView("auth");
  app.element("#login-email").value = "test@example.test";
  app.element("#login-password").value = "test password";
  let received;
  app.state.client = { auth: { async signInWithPassword(credentials) {
    received = credentials;
    return { error: new Error("login failed") };
  } } };
  const form = app.element("#login-form");
  await form.listeners.submit({ currentTarget: form, preventDefault() {} });
  assert.equal(received.password, "test password");
  assert.equal(app.element("#login-password").value, "test password");
  assert.equal(app.element("#login-password").type, "password");
  assert.equal(app.element("#login-password").disabled, false);
});

test("message search navigation reports the selected result and stops at both ends", () => {
  const app = createApp();
  app.state.currentRoom = { id: "room" };
  app.state.messageSearchRoomId = "room";
  app.state.messageSearchQuery = "needle";
  app.state.messageSearchMatches = [{ id: "one" }, { id: "two" }];
  app.state.messages = app.state.messageSearchMatches.slice();

  app.navigateToMessageSearchResult(0);
  assert.equal(app.element("#message-search-count").textContent, "1 / 2 sonuç");
  assert.equal(app.element("#message-search-prev").disabled, true);
  assert.equal(app.element("#message-search-next").disabled, false);

  app.navigateToMessageSearchResult(1);
  assert.equal(app.element("#message-search-count").textContent, "2 / 2 sonuç");
  assert.equal(app.element("#message-search-prev").disabled, false);
  assert.equal(app.element("#message-search-next").disabled, true);
});

function mockServiceWorker(registration) {
  const listeners = {};
  return {
    controller: registration.active,
    ready: Promise.resolve(registration),
    async register() { return registration; },
    addEventListener(type, callback) { listeners[type] = callback; },
    changeController(worker) {
      this.controller = worker;
      listeners.controllerchange();
    }
  };
}

test("first installation starts without asking for an update", async () => {
  const registration = { active: null, waiting: null, async update() {} };
  const serviceWorker = mockServiceWorker(registration);
  serviceWorker.ready = Promise.resolve().then(() => { registration.active = {}; return registration; });
  const app = createApp(serviceWorker);
  await app.bootApp();
  assert.notEqual(app.element("#update-dialog").open, true);
  assert.equal(app.views.setup.hidden, false);
});

test("startup keeps the animation visible for two seconds unless motion is reduced", async () => {
  const registration = { active: {}, waiting: null, async update() {} };
  const app = createApp(mockServiceWorker(registration));
  let finishAnimation;
  app.context.window.matchMedia = () => ({ matches: false });
  app.context.window.setTimeout = (callback, delay) => {
    assert.equal(delay, 2000);
    finishAnimation = callback;
  };
  const boot = app.bootApp();
  await new Promise(setImmediate);
  assert.notEqual(app.element("#loading-view").hidden, true);
  finishAnimation();
  await boot;
  assert.equal(app.element("#loading-view").hidden, true);
});

test("a waiting update requires approval before activating and reloading", async () => {
  let message;
  const waiting = { postMessage(value) { message = value; } };
  const registration = { active: {}, waiting, async update() {} };
  const serviceWorker = mockServiceWorker(registration);
  const app = createApp(serviceWorker);
  let reloads = 0;
  app.context.window.location.reload = () => { reloads += 1; };
  await app.bootApp();
  assert.equal(app.element("#update-dialog").open, true);
  assert.equal(message, undefined);
  assert.equal(reloads, 0);
  app.element("#update-button").click();
  assert.equal(message.type, "ACTIVATE_UPDATE");
  assert.equal(reloads, 0);
  serviceWorker.changeController(waiting);
  assert.equal(reloads, 1);
});

test("a failed startup update check shows a retry and can recover", async () => {
  let failing = true;
  const registration = { active: {}, waiting: null, async update() {
    if (failing) throw new Error("offline");
  } };
  const app = createApp(mockServiceWorker(registration));
  await app.bootApp();
  assert.match(app.element("#startup-error").textContent, /offline/);
  assert.equal(app.element("#startup-retry").hidden, false);
  failing = false;
  await app.bootApp();
  assert.equal(app.element("#startup-retry").hidden, true);
  assert.equal(app.views.setup.hidden, false);
});

test("an update found on return waits until a message draft is finished", async () => {
  const registration = { active: {}, waiting: null, async update() {} };
  const app = createApp(mockServiceWorker(registration));
  await app.bootApp();
  setupRoom(app, async () => ({ error: null }));
  app.element("#message-input").value = "Gönderilmemiş mesaj";
  registration.waiting = {};
  await app.checkUpdatesOnResume();
  assert.notEqual(app.element("#update-dialog").open, true);
  assert.equal(app.element("#message-input").value, "Gönderilmemiş mesaj");
  app.element("#message-input").value = "";
  app.scheduleDeferredUpdate();
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(app.element("#update-dialog").open, true);
});

test("an update approved in another tab does not discard an active draft", async () => {
  const registration = { active: {}, waiting: null, async update() {} };
  const serviceWorker = mockServiceWorker(registration);
  const app = createApp(serviceWorker);
  await app.bootApp();
  setupRoom(app, async () => ({ error: null }));
  app.element("#message-input").value = "Taslak";
  serviceWorker.changeController({});
  assert.notEqual(app.element("#update-dialog").open, true);
  assert.equal(app.element("#message-input").value, "Taslak");
  app.element("#message-input").value = "";
  app.scheduleDeferredUpdate();
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(app.element("#update-dialog").open, true);
  let reloads = 0;
  app.context.window.location.reload = () => { reloads += 1; };
  app.element("#update-button").click();
  assert.equal(reloads, 1);
});

test("service worker waits for approval and serves the installed shell from its own cache", async () => {
  const listeners = {};
  const keysDeleted = [];
  const requested = [];
  let skips = 0;
  let claimed = 0;
  let added;
  const cache = {
    async addAll(requests) { added = requests; },
    async match(url) { requested.push(url); return url.endsWith("app.js") ? "cached app" : undefined; }
  };
  const caches = {
    async open(name) { assert.equal(name, "yanyana-shell-v42"); return cache; },
    async keys() { return ["yanyana-shell-v41", "yanyana-shell-v42", "unrelated-cache"]; },
    async delete(key) { keysDeleted.push(key); }
  };
  const self = {
    location: { origin: "https://example.test" },
    registration: { scope: "https://example.test/" },
    addEventListener(name, callback) { listeners[name] = callback; },
    async skipWaiting() { skips += 1; },
    clients: { async claim() { claimed += 1; } }
  };
  class TestRequest { constructor(url, options) { this.url = url; this.cache = options.cache; } }
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8"), { self, URL, Request: TestRequest, Response, caches });
  let pending;
  listeners.install({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.equal(skips, 0);
  assert.ok(added.some((request) => request.url === "./app.js" && request.cache === "reload"));
  for (const asset of ["./blond-run.png", "./blond-call.png", "./black-haired-run.png", "./black-haired-stand.png"]) {
    assert.ok(added.some((request) => request.url === asset));
  }
  for (const asset of ["./avatars/forest.jpg", "./avatars/lake.jpg", "./avatars/dog.jpg", "./avatars/cat.jpg", "./avatars/sports.jpg", "./avatars/classic.jpg"]) {
    assert.ok(added.some((request) => request.url === asset));
  }
  listeners.message({ data: { type: "ACTIVATE_UPDATE" }, waitUntil(promise) { pending = promise; } });
  await pending;
  assert.equal(skips, 1);
  listeners.activate({ waitUntil(promise) { pending = promise; } });
  await pending;
  assert.deepEqual(keysDeleted, ["yanyana-shell-v41"]);
  assert.equal(claimed, 1);
  listeners.fetch({ request: { method: "GET", url: "https://example.test/app.js?v=1" }, respondWith(promise) { pending = promise; } });
  assert.equal(await pending, "cached app");
  assert.deepEqual(requested, ["https://example.test/app.js"]);
  listeners.fetch({ request: { method: "GET", url: "https://example.test/styles.css" }, respondWith(promise) { pending = promise; } });
  assert.equal((await pending).status, 503);
});

test("splash animation uses separate character sprites and updated app icons", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const styles = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(html, /src="\.\/blond-run\.png"/);
  assert.match(html, /src="\.\/blond-call\.png"/);
  assert.match(html, /src="\.\/black-haired-run\.png"/);
  assert.match(html, /src="\.\/black-haired-stand\.png"/);
  assert.doesNotMatch(html, /<strong>yanyana<\/strong>/);
  assert.match(styles, /@keyframes blond-runs-in/);
  assert.match(styles, /@keyframes blond-calls/);
  assert.match(styles, /@keyframes friend-runs-in/);
  assert.match(styles, /@keyframes friend-stays/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  const animationEndTimes = [
    "loading-blond-run",
    "loading-blond-call",
    "loading-black-run",
    "loading-black-stand"
  ].map((className) => {
    const declaration = styles.match(new RegExp(`\\.${className} \\{ animation: ([^;]+); \\}`));
    assert.ok(declaration, `missing animation timing for ${className}`);
    return [...declaration[1].matchAll(/([\d.]+)s/g)].reduce((endTime, match) => endTime + Number(match[1]), 0);
  });
  assert.equal(Math.max(...animationEndTimes), 2);
  for (const file of ["blond-run.png", "blond-call.png", "black-haired-run.png", "black-haired-stand.png"]) {
    const png = fs.readFileSync(path.join(root, file));
    assert.equal(png.readUInt32BE(16), 512);
    assert.equal(png.readUInt32BE(20), 768);
  }
  for (const [file, size] of [["icon-v5-192.png", 192], ["icon-v5-512.png", 512]]) {
    const png = fs.readFileSync(path.join(root, file));
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});

test("startup shows loading instead of setup until the session and profile are ready", async () => {
  const app = createApp();
  Object.values(app.views).forEach((view) => { view.hidden = true; });
  app.element("#loading-view").hidden = false;
  app.context.window.YANYANA_CONFIG = { url: "https://example.supabase.co", key: "public-test-key" };
  let resolveSession;
  let resolveProfile;
  app.context.window.supabase = { createClient: () => ({
    auth: { getSession: () => new Promise((resolve) => { resolveSession = resolve; }) },
    from: (table) => table === "profiles"
      ? { select: () => ({ eq: () => ({ maybeSingle: () => new Promise((resolve) => { resolveProfile = resolve; }) }) }) }
      : { select: () => ({ eq: () => new Promise(() => {}) }) }
  }) };
  app.startApp();
  assert.equal(app.views.setup.hidden, true);
  assert.equal(app.element("#loading-view").hidden, false);
  resolveSession({ data: { session: { user: { id: "sender" } } }, error: null });
  await new Promise(setImmediate);
  assert.equal(app.views.setup.hidden, true);
  assert.equal(app.element("#loading-view").hidden, false);
  resolveProfile({ data: { display_name: "Test", username: "test" }, error: null });
  await new Promise(setImmediate);
  assert.equal(app.views.home.hidden, false);
  assert.equal(app.element("#loading-view").hidden, true);
});

test("startup shows sign-up when signed out and setup with an error on connection failure", async () => {
  for (const failure of [false, true]) {
    const app = createApp();
    Object.values(app.views).forEach((view) => { view.hidden = true; });
    app.context.window.YANYANA_CONFIG = { url: "https://example.supabase.co", key: "public-test-key" };
    app.context.window.supabase = { createClient: () => ({
      auth: { getSession: async () => failure
        ? { data: null, error: new Error("Bağlantı hatası") }
        : { data: { session: null }, error: null } }
    }) };
    await app.startApp();
    assert.equal(app.element("#loading-view").hidden, true);
    assert.equal(app.views.auth.hidden, failure);
    assert.equal(app.views.setup.hidden, !failure);
    if (failure) assert.match(app.element("#setup-error").textContent, /Bağlantı hatası/);
    else assert.equal(app.element("#signup-form").hidden, false);
  }
});

test("profiles and chat identity use usernames instead of display names", async () => {
  const app = createApp();
  app.state.user = { id: "sender" };
  let savedProfile;
  app.state.client = { from: () => ({
    upsert(profile) { savedProfile = profile; return this; },
    select() { return this; },
    single: async () => ({ data: { user_id: "sender", username: "ahmet_7" }, error: null })
  }) };
  await app.saveProfile("Ahmet_7");
  assert.equal(savedProfile.username, "ahmet_7");
  assert.equal(savedProfile.display_name, "ahmet_7");
  app.state.profile = { username: "ahmet_7" };
  app.updateProfileHeader();
  assert.equal(app.element("#profile-display-name").textContent, "ahmet_7");
  assert.equal(app.element("#profile-avatar").textContent, "A");
  app.state.user = { id: "sender" };
  app.state.members.set("friend", { display_name: "friend_user" });
  assert.equal(app.messageAuthor({ sender_id: "friend" }), "friend_user");
});

test("user search displays only usernames", async () => {
  const app = createApp();
  app.state.client = { rpc: async () => ({
    data: [{ user_id: "friend", username: "friend_user", display_name: "Old Display Name" }],
    error: null
  }) };
  await app.searchUsers("fr");
  const button = app.element("#search-results").children[0];
  const copy = button.children[1];
  assert.equal(copy.children.length, 1);
  assert.equal(copy.children[0].textContent, "friend_user");
  assert.equal(button.children[0].textContent, "F");
});

test("profile avatars use photo presets or a validated uploaded photo", async () => {
  const app = createApp();
  app.state.user = { id: "sender" };
  app.state.profile = { user_id: "sender", username: "sender", avatar_preset: "initial", avatar_path: null };
  let savedAvatar;
  const uploaded = [];
  app.state.client = {
    from: () => ({
      update(value) { savedAvatar = value; return this; },
      eq() { return this; },
      select() { return this; },
      single: async () => ({ data: { ...app.state.profile, ...savedAvatar }, error: null })
    }),
    storage: {
      from(bucket) {
        assert.equal(bucket, "yanyana-avatars");
        return {
          async upload(path, file, options) { uploaded.push({ path, file, options }); return { error: null }; },
          async remove() { return { error: null }; },
          getPublicUrl(path) { return { data: { publicUrl: `https://example.test/${path}` } }; }
        };
      }
    }
  };
  await app.chooseAvatarPreset("cat");
  assert.equal(savedAvatar.avatar_preset, "cat");
  assert.equal(savedAvatar.avatar_path, null);
  assert.equal(app.element("#settings-avatar").children[0].src, "./avatars/cat.jpg");
  assert.equal(app.AVATAR_PRESETS.forest, "forest.jpg");
  assert.equal(app.AVATAR_PRESETS.sports, "sports.jpg");
  assert.equal(app.AVATAR_PRESETS.initial, null);
  await app.uploadProfileAvatar(new Blob(["photo"], { type: "image/png" }));
  assert.equal(uploaded.length, 1);
  assert.match(uploaded[0].path, /^sender\/test-file\.png$/);
  assert.equal(uploaded[0].options.contentType, "image/png");
  assert.equal(app.state.profile.avatar_path, uploaded[0].path);
  await assert.rejects(app.uploadProfileAvatar(new Blob(["bad"], { type: "image/svg+xml" })), /JPG, PNG/);
  await assert.rejects(
    app.uploadProfileAvatar(new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: "image/png" })),
    /5 MB/
  );
});

test("legacy emoji profile choices now resolve to photographic avatars", () => {
  const app = createApp();
  app.state.profile = { username: "sender", avatar_preset: "flower", avatar_path: null };
  app.updateProfileHeader();
  assert.equal(app.element("#settings-avatar").dataset.avatarPreset, "lake");
  assert.equal(app.element("#settings-avatar").children[0].src, "./avatars/lake.jpg");
});

test("avatar images cannot receive long-press image menus or be dragged", () => {
  const app = createApp();
  app.state.profile = { username: "sender", avatar_preset: "dog", avatar_path: null };
  app.updateProfileHeader();
  assert.equal(app.element("#profile-avatar").children[0].draggable, false);
  const styles = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
  assert.match(styles, /\.avatar img\s*\{[^}]*pointer-events:\s*none/);
});

test("avatar database migration allows every photographic preset", () => {
  const migration = fs.readFileSync(path.join(__dirname, "..", "avatar-fotograflari-kisit-guncelleme.sql"), "utf8");
  const checks = migration.match(/check \(avatar_preset in \([\s\S]*?\)\)/g);
  assert.equal(checks.length, 2);
  for (const check of checks) {
    for (const preset of ["initial", "forest", "lake", "dog", "cat", "sports", "classic"]) {
      assert.ok(check.includes(`'${preset}'`));
    }
  }
});

test("avatar constraint errors point to the migration that resolves them", () => {
  const app = createApp();
  const message = 'new row for relation "profiles" violates check constraint "profiles_avatar_preset_check"';
  assert.match(app.displayError({ message }), /avatar-fotograflari-kisit-guncelleme\.sql/);
});

test("profile storage notices are removed and home text cannot trigger text selection", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const styles = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
  assert.doesNotMatch(html, /JPG, PNG veya WebP · en fazla 5 MB/);
  assert.doesNotMatch(html, /Profil fotoğrafın herkese açık olur; özel fotoğraf yükleme/);
  assert.match(styles, /#home-view,\s*#home-view \*\s*\{[^}]*user-select:\s*none;/);
  assert.match(styles, /#home-view input,\s*#home-view textarea,\s*#home-view \[contenteditable="true"\]\s*\{[^}]*user-select:\s*text;/);
});

test("emoji choices insert at the selected message-cursor position", () => {
  const app = createApp();
  const input = app.element("#message-input");
  input.value = "Merhaba!";
  input.selectionStart = 7;
  input.selectionEnd = 8;
  input.scrollHeight = 42;
  app.renderChatEmojiPicker("faces");
  assert.ok(app.createdElements.filter((item) => item.className === "chat-emoji-option").length > 16);
  assert.ok(app.CHAT_EMOJI_CATEGORIES.some((category) => category.id === "gestures"));
  assert.ok(!app.CHAT_EMOJI_CATEGORIES.some((category) => category.id === "yanyana"));
  app.insertChatEmoji("🥰");
  assert.equal(input.value, "Merhaba🥰");
  assert.equal(input.selectionStart, 9);
  assert.equal(input.selectionEnd, 9);
  assert.equal(app.element("#chat-emoji-picker").hidden, true);
  assert.equal(app.element("#chat-emoji-button").attributes["aria-expanded"], "false");
});

test("emoji-only messages are large and edits update their appearance", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  const message = {
    id: "emoji-message", room_id: "room", sender_id: "friend", body: "👨‍👩‍👧‍👦 🇹🇷 1️⃣ 👍🏽",
    created_at: "2026-01-02T00:00:00Z", message_kind: "text", edited_at: null
  };
  app.state.messages.push(message);
  const rendered = app.buildMessageElement(message);
  const body = rendered.children[0].children[0];
  assert.equal(body.className, "message-body emoji-only");
  const edited = { hidden: true };
  app.document.querySelectorAll = (selector) => selector === "#messages .message" ? [{
    dataset: { messageId: message.id },
    querySelector: (query) => query === ".message-body" ? body : edited
  }] : [];
  app.applyMessageUpdate({ ...message, body: "Merhaba 😊" });
  assert.equal(body.className, "message-body");
  app.applyMessageUpdate({ ...message, body: "❤️‍🔥 🫶" });
  assert.equal(body.className, "message-body emoji-only");
  app.applyMessageUpdate({ ...message, body: "123" });
  assert.equal(body.className, "message-body");
});

test("startup still shows setup when no connection is configured", async () => {
  const app = createApp();
  Object.values(app.views).forEach((view) => { view.hidden = true; });
  await app.startApp();
  assert.equal(app.views.setup.hidden, false);
  assert.equal(app.element("#loading-view").hidden, true);
});

test("direct messages become read only when the recipient has read them", () => {
  const app = createApp();
  const message = { id: "m1", sender_id: "sender", created_at: "2026-01-02T00:00:00Z" };
  app.state.members.set("sender", { joined_at: "2026-01-01T00:00:00Z" });
  app.state.members.set("friend", { joined_at: "2026-01-01T00:00:00Z" });
  assert.equal(app.isReadByAll(message), false);
  app.addReadReceipt({ message_id: "m1", user_id: "sender" });
  assert.equal(app.isReadByAll(message), false);
  app.addReadReceipt({ message_id: "m1", user_id: "friend" });
  assert.equal(app.isReadByAll(message), true);
});

test("group receipt requires every existing recipient, not members who joined later", () => {
  const app = createApp();
  const message = { id: "m1", sender_id: "sender", created_at: "2026-01-02T00:00:00Z" };
  for (const id of ["sender", "one", "two"]) {
    app.state.members.set(id, { joined_at: "2026-01-01T00:00:00Z" });
  }
  app.state.members.set("later", { joined_at: "2026-01-03T00:00:00Z" });
  app.addReadReceipt({ message_id: "m1", user_id: "one" });
  assert.equal(app.isReadByAll(message), false);
  app.addReadReceipt({ message_id: "m1", user_id: "two" });
  assert.equal(app.isReadByAll(message), true);
});

test("read receipts are sent only for the visible active conversation", async () => {
  const app = createApp();
  const calls = [];
  setupRoom(app, async (name, args) => {
    calls.push({ name, args });
    return { error: null };
  });
  app.document.visibilityState = "hidden";
  app.queueReadReceipt("m1");
  assert.equal(app.state.pendingReads.size, 0);
  app.document.visibilityState = "visible";
  app.state.pendingReads.add("m1");
  await app.flushReadReceipts("other-room");
  assert.equal(calls.length, 0);
  await app.flushReadReceipts("room");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, "mark_messages_read");
  assert.deepEqual(Array.from(calls[0].args.p_message_ids), ["m1"]);
  assert.equal(app.state.reads.get("m1").has("sender"), true);
});

test("failed read receipt remains queued and surfaces an error", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: { message: "network error" } }));
  app.state.pendingReads.add("m1");
  await app.flushReadReceipts("room");
  assert.equal(app.state.pendingReads.has("m1"), true);
  assert.match(app.element("#chat-error").textContent, /network error/);
});

test("realtime reconnection clears only its own warning and refreshes conversations", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.currentRoom = null;
  app.element("#home-error").textContent = "Başka bir hata";
  app.element("#home-error").hidden = false;
  let statusChanged;
  let loads = 0;
  const channel = {
    on() { return this; },
    subscribe(callback) { statusChanged = callback; return this; }
  };
  app.state.client.channel = () => channel;
  app.state.client.from = () => ({
    select() { return this; },
    async eq() { loads++; return { data: [], error: null }; }
  });
  app.subscribeToInbox();
  statusChanged("SUBSCRIBED");
  statusChanged("CHANNEL_ERROR");
  assert.equal(app.element("#home-connection").hidden, false);
  assert.match(app.element("#chat-connection").textContent, /Yeniden bağlanılıyor/);
  statusChanged("SUBSCRIBED");
  await new Promise(setImmediate);
  assert.equal(app.element("#home-connection").hidden, true);
  assert.equal(app.element("#chat-connection").hidden, true);
  assert.equal(app.element("#home-error").textContent, "Başka bir hata");
  assert.equal(app.element("#home-error").hidden, false);
  assert.equal(loads, 1);
});

test("a permanently closed channel is replaced, and its old callbacks are ignored", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.currentRoom = null;
  const callbacks = [];
  let retry;
  app.context.window.setTimeout = (callback) => { retry = callback; return 1; };
  app.state.client.channel = () => ({
    on() { return this; },
    subscribe(callback) { callbacks.push(callback); return this; }
  });
  app.subscribeToInbox();
  callbacks[0]("CLOSED");
  assert.equal(app.element("#home-connection").hidden, false);
  retry();
  assert.equal(callbacks.length, 2);
  callbacks[0]("SUBSCRIBED");
  assert.equal(app.element("#home-connection").hidden, false);
  app.state.user = null;
  callbacks[1]("SUBSCRIBED");
  assert.equal(app.element("#home-connection").hidden, false);
});

test("reconnection waits until the app is visible to refresh conversations", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.currentRoom = null;
  app.document.visibilityState = "hidden";
  let statusChanged;
  let loads = 0;
  app.state.client.channel = () => ({
    on() { return this; },
    subscribe(callback) { statusChanged = callback; return this; }
  });
  app.state.client.from = () => ({
    select() { return this; },
    async eq() { loads++; return { data: [], error: null }; }
  });
  app.subscribeToInbox();
  statusChanged("CHANNEL_ERROR");
  statusChanged("SUBSCRIBED");
  assert.equal(loads, 0);
  app.document.visibilityState = "visible";
  app.document.listeners.visibilitychange();
  await new Promise(setImmediate);
  assert.equal(loads, 1);
});

test("returning to the app reloads missed messages without discarding a draft", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.element("#message-input").value = "Gönderilmemiş taslak";
  const missed = {
    id: "missed", room_id: "room", sender_id: "friend", body: "Merhaba",
    created_at: "2026-01-02T00:00:00Z", message_kind: "text", edited_at: null
  };
  let messageLoads = 0;
  app.state.client.from = () => ({
    select() { return this; },
    eq() { return this; },
    order() { return this; },
    async limit() { messageLoads++; return { data: [missed], error: null }; },
    async range() { return { data: [], error: null }; },
    then(resolve) { return Promise.resolve({ data: [], error: null }).then(resolve); }
  });
  app.document.listeners.visibilitychange();
  await new Promise(setImmediate);
  assert.equal(messageLoads, 1);
  assert.equal(app.state.messages[0].id, "missed");
  assert.equal(app.element("#message-input").value, "Gönderilmemiş taslak");
});

test("room refresh ignores stale replies after changing conversations", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let finish;
  app.state.client.from = () => ({
    select() { return this; },
    eq() { return this; },
    order() { return this; },
    limit() { return new Promise((resolve) => { finish = resolve; }); }
  });
  const refresh = app.refreshOpenRoomMessages("room", "sender", 0);
  app.state.currentRoom = { id: "other" };
  finish({ data: [{ id: "old-room-message" }], error: null });
  await refresh;
  assert.equal(app.state.messages.length, 0);
});

test("failed conversation refresh keeps the existing list", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let cleared = false;
  app.element("#conversation-list").replaceChildren = () => { cleared = true; };
  app.state.client.from = () => ({
    select() { return this; },
    async eq() { return { data: null, error: new Error("offline") }; }
  });
  await assert.rejects(app.loadConversations(), /offline/);
  assert.equal(cleared, false);
});

test("typing sends start and stop to the current room, throttling repeated input", async () => {
  const app = createApp();
  const calls = [];
  setupRoom(app, async (name, args) => {
    calls.push({ name, args });
    return { error: null };
  });
  app.element("#message-input").value = "Merhaba";
  app.noteTyping();
  app.noteTyping();
  app.stopTyping();
  await app.state.typingRequests;
  assert.deepEqual(calls.map((call) => call.name), ["set_room_typing", "set_room_typing"]);
  assert.deepEqual(calls.map((call) => call.args.p_typing), [true, false]);
  assert.deepEqual(calls.map((call) => call.args.p_room_id), ["room", "room"]);
});

test("sending keeps the input active and preserves a new draft typed during the request", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let finishSend;
  app.state.client.from = () => ({
    insert: () => new Promise((resolve) => { finishSend = resolve; })
  });
  const input = app.element("#message-input");
  app.document.activeElement = input;
  input.value = "İlk mesaj";
  let prevented = false;
  app.element(".send-button").listeners.pointerdown({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  const form = app.element("#message-form");
  const sending = form.listeners.submit({ currentTarget: form, preventDefault() {} });
  assert.notEqual(input.disabled, true);
  assert.equal(input.value, "");
  input.value = "Yeni mesaj";
  finishSend({ error: null });
  await sending;
  assert.equal(input.value, "Yeni mesaj");
});

test("a failed send restores the original text without losing the new draft", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let finishSend;
  app.state.client.from = () => ({
    insert: () => new Promise((resolve) => { finishSend = resolve; })
  });
  const input = app.element("#message-input");
  input.value = "İlk mesaj";
  const form = app.element("#message-form");
  const sending = form.listeners.submit({ currentTarget: form, preventDefault() {} });
  input.value = "Yeni mesaj";
  finishSend({ error: new Error("network error") });
  await sending;
  assert.equal(input.value, "İlk mesaj\nYeni mesaj");
  assert.match(app.element("#chat-error").textContent, /network error/);
});

test("horizontal swipes select a reply but vertical scrolling does not", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.members.set("friend", { display_name: "Arkadaş" });
  const bubble = app.document.createElement("div");
  const message = { id: "m1", sender_id: "friend", body: "Merhaba" };
  app.addReplyGesture(bubble, message);
  bubble.listeners.touchstart({ touches: [{ clientX: 100, clientY: 100 }] });
  bubble.listeners.touchend({ changedTouches: [{ clientX: 106, clientY: 180 }] });
  assert.equal(app.state.replyTarget, null);
  bubble.listeners.touchstart({ touches: [{ clientX: 100, clientY: 100 }] });
  bubble.listeners.touchend({ changedTouches: [{ clientX: 35, clientY: 105 }] });
  assert.equal(app.state.replyTarget.id, "m1");
  assert.equal(app.element("#reply-preview-text").textContent, "Merhaba");
  app.state.replyTarget = null;
  bubble.listeners.touchstart({ touches: [{ clientX: 35, clientY: 100 }] });
  bubble.listeners.touchend({ changedTouches: [{ clientX: 100, clientY: 105 }] });
  assert.equal(app.state.replyTarget.id, "m1");
});

test("replies can load the original message even when it is outside the current message page", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  const query = {
    select() { return this; }, eq() { return this; },
    in(column, ids) {
      assert.equal(column, "id");
      assert.deepEqual(Array.from(ids), ["old"]);
      return Promise.resolve({ data: [{ id: "old", sender_id: "friend", body: "Eski mesaj" }], error: null });
    }
  };
  app.state.client.from = () => query;
  await app.loadReplyMessages("room", [{ reply_to_id: "old" }]);
  assert.equal(app.state.replyMessages.get("old").body, "Eski mesaj");
});

test("a reply is attached to the outgoing message and retained if sending fails", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.selectReply({ id: "original", sender_id: "sender", body: "Merhaba" });
  let inserted;
  app.state.client.from = () => ({
    insert: async (message) => { inserted = message; return { error: new Error("failed") }; }
  });
  app.element("#message-input").value = "Yanıt";
  const form = app.element("#message-form");
  await form.listeners.submit({ currentTarget: form, preventDefault() {} });
  assert.equal(inserted.reply_to_id, "original");
  assert.equal(app.state.replyTarget.id, "original");
  assert.equal(app.element("#message-input").value, "Yanıt");
});

test("only the sender can open editing and saved edits update the message", async () => {
  const app = createApp();
  const calls = [];
  const original = {
    id: "m1", room_id: "room", sender_id: "sender", body: "Merhba",
    created_at: "2026-01-02T00:00:00Z", message_kind: "text", edited_at: null
  };
  setupRoom(app, async (name, args) => {
    calls.push({ name, args });
    return { data: { ...original, body: args.p_body, edited_at: "2026-01-02T01:00:00Z" }, error: null };
  });
  app.state.messages.push(original);
  app.startMessageEdit({ ...original, sender_id: "friend" });
  assert.notEqual(app.element("#edit-message-dialog").open, true);
  app.startMessageEdit(original);
  assert.equal(app.element("#edit-message-dialog").open, true);
  app.element("#edit-message-input").value = "Merhaba";
  await app.element("#edit-message-save").click();
  assert.equal(calls[0].name, "edit_message");
  assert.equal(calls[0].args.p_original_body, "Merhba");
  assert.equal(calls[0].args.p_expected_edited_at, null);
  assert.equal(original.body, "Merhaba");
  assert.equal(app.element("#edit-message-dialog").open, false);
  const rendered = app.buildMessageElement(original);
  assert.equal(rendered.children[2].children[0].hidden, false);
  assert.equal(rendered.children[2].children[0].textContent, "Düzenlendi · ");
});

test("failed or conflicting edits retain the draft and show an error", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: new Error("Message changed since editing started") }));
  const original = { id: "m1", sender_id: "sender", body: "Eski", edited_at: null };
  app.startMessageEdit(original);
  app.element("#edit-message-input").value = "Yeni";
  await app.element("#edit-message-save").click();
  assert.equal(app.element("#edit-message-dialog").open, true);
  assert.equal(app.element("#edit-message-input").value, "Yeni");
  assert.match(app.element("#edit-message-error").textContent, /başka bir cihazda/);
  assert.equal(original.body, "Eski");
});

test("saving an empty edited message shows an error without sending it", async () => {
  const app = createApp();
  let calls = 0;
  setupRoom(app, async () => { calls++; return { error: null }; });
  app.startMessageEdit({ id: "m1", sender_id: "sender", body: "Eski", edited_at: null });
  app.element("#edit-message-input").value = "  ";
  await app.element("#edit-message-save").click();
  assert.equal(calls, 0);
  assert.equal(app.element("#edit-message-dialog").open, true);
  assert.match(app.element("#edit-message-error").textContent, /boş olamaz/);
});

test("realtime edits update the correct room and do not replace newer edits", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  const original = { id: "m1", room_id: "room", sender_id: "friend", body: "Yeni", edited_at: "2026-01-02T02:00:00Z" };
  app.state.messages.push(original);
  app.applyMessageUpdate({ ...original, body: "Eski", edited_at: "2026-01-02T01:00:00Z" });
  assert.equal(original.body, "Yeni");
  app.applyMessageUpdate({ ...original, room_id: "other", body: "Yanlış" });
  assert.equal(original.body, "Yeni");
  app.applyMessageUpdate({ ...original, body: "En yeni", edited_at: "2026-01-02T03:00:00Z" });
  assert.equal(original.body, "En yeni");
  app.applyMessageUpdate({ id: "old", room_id: "room", body: "Güncel", edited_at: "2026-01-02T03:00:00Z" });
  assert.equal(app.state.pendingMessageUpdates.get("old").body, "Güncel");
});

test("emoji selection supports combined emoji and toggles the user's reaction", async () => {
  const app = createApp();
  const calls = [];
  setupRoom(app, async (name, args) => { calls.push({ name, args }); return { error: null }; });
  assert.equal(app.isSingleEmoji("👨‍👩‍👧‍👦"), true);
  assert.equal(app.isSingleEmoji("🇹🇷"), true);
  assert.equal(app.isSingleEmoji("1️⃣"), true);
  assert.equal(app.isSingleEmoji("❤️😂"), false);
  assert.equal(app.isSingleEmoji("hello"), false);
  await app.setReaction("m1", "❤️");
  assert.equal(app.state.reactions.get("m1").get("sender"), "❤️");
  await app.setReaction("m1", "❤️");
  assert.equal(app.state.reactions.get("m1").has("sender"), false);
  assert.deepEqual(calls.map((call) => call.args.p_emoji), ["❤️", null]);
});

test("reaction loading does not overwrite a newer realtime update", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let finishLoad;
  const query = {
    select() { return this; }, eq() { return this; }, order() { return this; },
    range() { return new Promise((resolve) => { finishLoad = resolve; }); }
  };
  app.state.client.from = () => query;
  const loading = app.loadReactions("room");
  app.state.reactionVersion++;
  app.state.reactionVersions.set("m1:friend", app.state.reactionVersion);
  app.applyReaction({ message_id: "m1", user_id: "friend", emoji: "😂" });
  finishLoad({ data: [{ message_id: "m1", user_id: "friend", emoji: "👍" }], error: null });
  await loading;
  assert.equal(app.state.reactions.get("m1").get("friend"), "😂");
});

test("reaction loading does not overwrite a local reaction saved during the request", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let finishLoad;
  const query = {
    select() { return this; }, eq() { return this; }, order() { return this; },
    range() { return new Promise((resolve) => { finishLoad = resolve; }); }
  };
  app.state.client.from = () => query;
  const loading = app.loadReactions("room");
  await app.setReaction("m1", "😂");
  finishLoad({ data: [{ message_id: "m1", user_id: "sender", emoji: "👍" }], error: null });
  await loading;
  assert.equal(app.state.reactions.get("m1").get("sender"), "😂");
});

test("reaction errors preserve the existing reaction and are displayed", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: new Error("network error") }));
  app.applyReaction({ message_id: "m1", user_id: "sender", emoji: "👍" });
  await app.setReaction("m1", "❤️");
  assert.equal(app.state.reactions.get("m1").get("sender"), "👍");
  assert.match(app.element("#chat-error").textContent, /network error/);
});

test("enabling notifications registers only the current device and disabling removes it", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.context.window.isSecureContext = true;
  app.context.window.PushManager = function () {};
  app.context.window.Notification = { permission: "granted", requestPermission: async () => "granted" };
  let subscription = null;
  let saved;
  let removed;
  const device = {
    endpoint: "https://fcm.googleapis.com/fcm/send/device",
    toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "public", auth: "auth" } }; },
    async unsubscribe() { subscription = null; return true; }
  };
  app.context.navigator.serviceWorker = { ready: Promise.resolve({ pushManager: {
    async getSubscription() { return subscription; },
    async subscribe(options) {
      assert.equal(options.userVisibleOnly, true);
      assert.deepEqual(Array.from(options.applicationServerKey), [1, 2, 3]);
      subscription = device;
      return device;
    }
  } }) };
  app.state.client.functions = { invoke: async () => ({ data: { publicKey: "AQID" }, error: null }) };
  app.state.client.from = () => ({
    async upsert(row) { saved = row; return { error: null }; },
    delete() { return { async eq(column, value) { removed = { column, value }; return { error: null }; } }; }
  });
  await app.enableNotifications();
  assert.equal(saved.user_id, "sender");
  assert.equal(saved.endpoint, device.endpoint);
  await app.disableNotifications();
  assert.equal(removed.column, "endpoint");
  assert.equal(removed.value, device.endpoint);
  assert.equal(subscription, null);
});

test("notification permission denial does not create a subscription", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.context.window.isSecureContext = true;
  app.context.window.PushManager = function () {};
  app.context.window.Notification = { requestPermission: async () => "denied" };
  app.context.navigator.serviceWorker = {};
  await assert.rejects(app.enableNotifications(), /izni verilmedi/);
});

test("failed subscription storage removes the newly created device subscription", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.context.window.isSecureContext = true;
  app.context.window.PushManager = function () {};
  app.context.window.Notification = { requestPermission: async () => "granted" };
  let unsubscribed = false;
  const device = {
    toJSON: () => ({ endpoint: "endpoint", keys: { p256dh: "public", auth: "auth" } }),
    async unsubscribe() { unsubscribed = true; return true; }
  };
  app.context.navigator.serviceWorker = { ready: Promise.resolve({ pushManager: {
    getSubscription: async () => null,
    subscribe: async () => device
  } }) };
  app.state.client.functions = { invoke: async () => ({ data: { publicKey: "AQID" }, error: null }) };
  app.state.client.from = () => ({ upsert: async () => ({ error: new Error("storage failed") }) });
  await assert.rejects(app.enableNotifications(), /storage failed/);
  assert.equal(unsubscribed, true);
});

test("a previously enabled notification subscription is repaired without prompting", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.context.localStorage.setItem("yanyana.push-enabled.sender", "true");
  app.context.window.isSecureContext = true;
  app.context.window.PushManager = function () {};
  app.context.window.Notification = { permission: "granted", requestPermission() { throw new Error("unexpected prompt"); } };
  let subscription = null;
  let saved;
  const device = {
    endpoint: "https://fcm.googleapis.com/fcm/send/new",
    toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "public", auth: "auth" } }; }
  };
  app.context.navigator.serviceWorker = { ready: Promise.resolve({ pushManager: {
    async getSubscription() { return subscription; },
    async subscribe() { subscription = device; return device; }
  } }) };
  app.state.client.functions = { invoke: async () => ({ data: { publicKey: "AQID" }, error: null }) };
  app.state.client.from = () => ({ async upsert(row) { saved = row; return { error: null }; } });
  await app.refreshNotificationButton();
  assert.equal(saved.endpoint, device.endpoint);
  assert.equal(app.element("#notification-button").dataset.enabled, "true");
});

test("share target stores a single photo and redirects without sending it", async () => {
  const listeners = {};
  const stored = new Map();
  const cache = {
    async keys() { return []; },
    async put(key, value) { stored.set(key, value); },
    async match(key) { return stored.get(key); },
    async delete(key) { return stored.delete(key); }
  };
  const self = {
    location: { origin: "https://example.test" },
    registration: { scope: "https://example.test/app/" },
    addEventListener(name, callback) { listeners[name] = callback; }
  };
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
  assert.equal(manifest.share_target.method, "POST");
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8"), {
    self, URL, Request, Response, FormData, caches: { async open() { return cache; } },
    crypto: { randomUUID: () => "12345678-1234-1234-1234-123456789abc" }, console, Date
  });
  const form = new FormData();
  form.append("text", "Selam");
  form.append("files", new Blob(["photo"], { type: "image/png" }), "photo.png");
  let result;
  listeners.fetch({
    request: new Request("https://example.test/app/share-target", { method: "POST", body: form }),
    respondWith(promise) { result = promise; }
  });
  const response = await result;
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location"), /share=12345678-1234-1234-1234-123456789abc/);
  const saved = await stored.get("https://example.test/app/__incoming_share__/12345678-1234-1234-1234-123456789abc").formData();
  assert.equal(saved.get("text"), "Selam");
  assert.equal(saved.get("files").type, "image/png");

  form.append("files", new Blob(["second"], { type: "image/png" }), "second.png");
  listeners.fetch({
    request: new Request("https://example.test/app/share-target", { method: "POST", body: form }),
    respondWith(promise) { result = promise; }
  });
  assert.match((await result).headers.get("location"), /share_error=multiple/);
  assert.equal(stored.size, 1);
});

test("shared content waits for a conversation and does not replace a draft", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.currentRoom = null;
  const id = "12345678-1234-1234-1234-123456789abc";
  app.context.window.location.href = `https://example.test/?share=${id}`;
  app.rememberIncomingShare();
  app.context.window.location.href = "https://example.test/";
  const form = new FormData();
  form.append("text", "https://example.test/reel");
  form.append("url", "https://example.test/reel");
  form.append("files", new Blob(["photo"], { type: "image/png" }), "photo.png");
  const response = new Response(form, { headers: { "X-Yanyana-Expires": String(Date.now() + 60000) } });
  let deleted = false;
  app.context.caches = { async open() { return {
    async match() { return response.clone(); },
    async delete() { deleted = true; return true; }
  }; } };
  let releaseMembers;
  let delayMembers = false;
  app.state.client.from = (table) => ({
    select() { return this; }, eq() { return this; }, order() { return this; },
    async range() { return { data: [], error: null }; },
    async limit() { return { data: [], error: null }; },
    then(resolve) {
      if (table === "room_members" && delayMembers) {
        delayMembers = false;
        return new Promise((done) => { releaseMembers = () => done({ data: [], error: null }); }).then(resolve);
      }
      return Promise.resolve({ data: [], error: null }).then(resolve);
    }
  });
  await app.loadIncomingShare();
  assert.equal(app.element("#incoming-share").hidden, false);
  app.element("#message-input").value = "My draft";
  await app.selectConversation({ id: "room", chat_type: "direct" });
  assert.equal(app.element("#message-input").value, "My draft");
  assert.equal(deleted, false);
  app.element("#message-input").value = "";
  delayMembers = true;
  const opening = app.selectConversation({ id: "room", chat_type: "direct" });
  await Promise.resolve();
  app.element("#message-input").value = "Typed while opening";
  releaseMembers();
  await opening;
  assert.equal(app.element("#message-input").value, "Typed while opening");
  assert.equal(deleted, false);
  app.element("#message-input").value = "";
  await app.selectConversation({ id: "room", chat_type: "direct" });
  assert.equal(app.element("#message-input").value, "https://example.test/reel");
  assert.equal(app.state.pendingAttachment.kind, "image");
  assert.equal(deleted, true);
  assert.equal(app.state.incomingShare, null);
});

test("push notifications do not reveal message content and open the application", async () => {
  const listeners = {};
  const notifications = [];
  let opened;
  const self = {
    addEventListener(name, callback) { listeners[name] = callback; },
    registration: {
      scope: "https://example.test/",
      async showNotification(title, options) { notifications.push({ title, options }); }
    },
    clients: {
      async matchAll() { return []; },
      async openWindow(url) { opened = url; }
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8"), { self, URL });
  let pending;
  listeners.push({ data: { text: () => "private text" }, waitUntil(promise) { pending = promise; } });
  await pending;
  assert.equal(notifications[0].title, "Yanyana");
  assert.equal(notifications[0].options.body, "Yeni mesajın var");
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
  assert.ok(manifest.icons.some((icon) => new URL(icon.src, self.registration.scope).href === notifications[0].options.icon));
  let closed = false;
  listeners.notificationclick({ notification: { close() { closed = true; } }, waitUntil(promise) { pending = promise; } });
  await pending;
  assert.equal(closed, true);
  assert.equal(opened, "https://example.test/");
});

test("push notifications are suppressed only while this app is visible", async () => {
  const listeners = {};
  const notifications = [];
  let windows = [];
  const self = {
    addEventListener(name, callback) { listeners[name] = callback; },
    registration: {
      scope: "https://example.test/app/",
      async showNotification(title, options) { notifications.push({ title, options }); }
    },
    clients: { async matchAll() { return windows; } }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8"), { self, URL });
  async function push() {
    let pending;
    listeners.push({ waitUntil(promise) { pending = promise; } });
    await pending;
  }
  windows = [{ url: "https://example.test/app/", visibilityState: "visible" }];
  await push();
  assert.equal(notifications.length, 0);
  windows = [
    { url: "https://example.test/app/", visibilityState: "hidden" },
    { url: "https://example.test/other", visibilityState: "visible" }
  ];
  await push();
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].options.body, "Yeni mesajın var");
  windows = [];
  await push();
  assert.equal(notifications.length, 2);
});

test("photo messages open in a viewer, zoom, and clear on close", async () => {
  const app = createApp();
  app.state.client = { storage: { from: () => ({
    createSignedUrl: async () => ({ data: { signedUrl: "https://example.test/photo" }, error: null })
  }) } };
  const bubble = app.document.createElement("div");
  bubble.isConnected = true;
  app.addMediaToBubble(bubble, { message_kind: "image", attachment_path: "photo" });
  await new Promise(setImmediate);
  const button = bubble.children[0];
  assert.equal(button.attributes["aria-label"], "Fotoğrafı büyüt");
  await button.click();
  const viewer = app.element("#photo-viewer");
  const image = app.element("#photo-viewer-image");
  assert.equal(viewer.open, true);
  assert.equal(image.src, "https://example.test/photo");
  assert.equal(app.element("#photo-viewer-error").hidden, true);
  image.listeners.error();
  assert.equal(app.element("#photo-viewer-error").hidden, false);
  assert.equal(app.element("#photo-zoom-out").disabled, true);
  app.element("#photo-zoom-in").click();
  assert.equal(image.style.width, "150%");
  app.element("#photo-zoom-out").click();
  assert.equal(image.style.width, "");
  app.element("#photo-close").click();
  assert.equal(viewer.open, false);
  assert.equal(image.src, undefined);
});

test("video messages use an inline player with a signed URL", async () => {
  const app = createApp();
  app.state.client = { storage: { from: () => ({
    createSignedUrl: async () => ({ data: { signedUrl: "https://example.test/video" }, error: null })
  }) } };
  const bubble = app.document.createElement("div");
  bubble.isConnected = true;
  app.addMediaToBubble(bubble, { message_kind: "video", attachment_path: "clip" });
  await new Promise(setImmediate);
  const player = bubble.children[0];
  assert.equal(player.controls, true);
  assert.equal(player.playsInline, true);
  assert.equal(player.preload, "metadata");
  assert.equal(player.src, "https://example.test/video");
  assert.equal(bubble.children[1].hidden, true);
});

test("long-pressing image and video media opens only the save action and downloads the file", async () => {
  for (const [kind, mime, path] of [
    ["image", "image/jpeg", "photo"],
    ["video", "video/mp4", "clip"]
  ]) {
    const app = createApp();
    app.state.client = { storage: { from: () => ({
      createSignedUrl: async () => ({ data: { signedUrl: `https://example.test/${path}` }, error: null })
    }) } };
    app.context.fetch = async (url) => {
      assert.equal(url, `https://example.test/${path}`);
      return { ok: true, status: 200, blob: async () => new Blob(["media"], { type: mime }) };
    };
    app.context.window.setTimeout = () => 1;
    const bubble = app.document.createElement("div");
    bubble.isConnected = true;
    app.addMediaToBubble(bubble, { message_kind: kind, attachment_path: path, attachment_mime: mime });
    await new Promise(setImmediate);
    const media = kind === "image" ? bubble.children[0].children[0] : bubble.children[0];
    let prevented = false;
    media.listeners.contextmenu({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(app.element("#media-actions-dialog").open, true);
    assert.equal(app.state.mediaActionMessage.message_kind, kind);
    await app.element("#save-media-button").click();
    const download = app.createdElements.find((element) => element.tagName === "a");
    assert.match(download.download, new RegExp(`^yanyana-${kind}-\\d+\\.${kind === "image" ? "jpg" : "mp4"}$`));
    assert.equal(download.clickCount, 1);
    assert.equal(download.removed, true);
    assert.equal(app.element("#media-actions-dialog").open, false);
    assert.match(app.element("#toast").textContent, /cihaza indirildi/);
  }
});

test("photo viewer reports an expired link refresh failure", async () => {
  const app = createApp();
  let fails = false;
  app.state.client = { storage: { from: () => ({
    createSignedUrl: async () => fails
      ? { data: null, error: new Error("offline") }
      : { data: { signedUrl: "https://example.test/photo" }, error: null }
  }) } };
  const bubble = app.document.createElement("div");
  bubble.isConnected = true;
  app.addMediaToBubble(bubble, { message_kind: "image", attachment_path: "photo" });
  await new Promise(setImmediate);
  app.state.mediaUrls.clear();
  fails = true;
  await bubble.children[0].click();
  assert.match(bubble.children[1].textContent, /offline/);
  assert.notEqual(app.element("#photo-viewer").open, true);
});

test("voice messages play and pause on tap, and starting another pauses the first", async () => {
  const app = createApp();
  app.state.client = { storage: { from: () => ({
    createSignedUrl: async () => ({ data: { signedUrl: "https://example.test/audio" }, error: null })
  }) } };
  const firstBubble = app.document.createElement("div");
  const secondBubble = app.document.createElement("div");
  firstBubble.isConnected = secondBubble.isConnected = true;
  app.addMediaToBubble(firstBubble, { message_kind: "audio", attachment_path: "first" });
  app.addMediaToBubble(secondBubble, { message_kind: "audio", attachment_path: "second" });
  await new Promise(setImmediate);
  const first = firstBubble.children[0];
  const second = secondBubble.children[0];
  const firstAudio = first.children[3];
  await first.click();
  assert.equal(firstAudio.paused, false);
  assert.equal(first.attributes["aria-label"], "Ses kaydını duraklat");
  await second.click();
  assert.equal(firstAudio.paused, true);
  assert.equal(first.attributes["aria-label"], "Ses kaydını oynat");
  await second.click();
  assert.equal(second.children[3].paused, true);
});

test("voice playback errors are shown to the user", async () => {
  const app = createApp();
  app.state.client = { storage: { from: () => ({
    createSignedUrl: async () => ({ data: { signedUrl: "https://example.test/audio" }, error: null })
  }) } };
  const bubble = app.document.createElement("div");
  bubble.isConnected = true;
  app.addMediaToBubble(bubble, { message_kind: "audio", attachment_path: "first" });
  await new Promise(setImmediate);
  const player = bubble.children[0];
  player.children[3].play = async () => { throw new Error("playback failed"); };
  await player.click();
  assert.match(bubble.children[1].textContent, /playback failed/);
  assert.equal(bubble.children[1].hidden, false);
});

test("appearance settings apply locally and reject invalid values", () => {
  const app = createApp();
  const properties = {};
  app.document.documentElement.style.setProperty = (name, value) => { properties[name] = value; };
  app.applyAppearance("#eaf3ff", 150);
  assert.equal(properties["--chat-background"], "#eaf3ff");
  assert.equal(properties["--text-scale"], "1.5");
  assert.equal(app.element("#font-size-value").textContent, "150%");
  app.applyAppearance("invalid", 900);
  assert.equal(properties["--chat-background"], "#fdfdff");
  assert.equal(properties["--text-scale"], "1.2");
});

test("room colors persist separately and use readable text colors", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  const properties = {};
  app.document.documentElement.style.setProperty = (name, value) => { properties[name] = value; };
  app.loadRoomAppearance("room");
  app.saveRoomColor("background", "#123456");
  app.saveRoomColor("sent", "#ffffff");
  app.saveRoomColor("received", "#000000");
  assert.equal(properties["--sent-bubble-text"], "#000000");
  assert.equal(properties["--received-bubble-text"], "#ffffff");
  app.state.currentRoom = { id: "other-room" };
  app.loadRoomAppearance("other-room");
  assert.equal(properties["--chat-background"], "#fdfdff");
  app.saveRoomColor("background", "#abcdef");
  app.state.currentRoom = { id: "room" };
  app.loadRoomAppearance("room");
  assert.equal(properties["--chat-background"], "#123456");
  assert.equal(properties["--sent-bubble-background"], "#ffffff");
  app.state.user = { id: "other-user" };
  app.loadRoomAppearance("room");
  assert.equal(properties["--chat-background"], "#fdfdff");
});

test("custom colors choose text with at least 4.5:1 contrast", () => {
  const app = createApp();
  function luminance(hex) {
    const channels = [1, 3, 5].map((offset) => {
      const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  for (const color of ["#000000", "#777777", "#767676", "#ffff00", "#123456", "#ffffff"]) {
    const values = [luminance(color), luminance(app.colorText(color))].sort((a, b) => b - a);
    assert.ok((values[0] + 0.05) / (values[1] + 0.05) >= 4.5, color);
  }
});

test("settings show account details and retain font preference", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.user.email = "test@example.com";
  app.state.profile = { display_name: "Test", username: "test" };
  app.element("#settings-button").click();
  assert.equal(app.element("#settings-name").textContent, "test");
  assert.equal(app.element("#settings-email").textContent, "test@example.com");
  app.element("#font-family").value = "serif";
  app.element("#font-size").value = "130";
  app.element("#font-family").listeners.change();
  app.applyAppearance("#fdfdff", 120, "default");
  app.loadAppearance();
  assert.equal(app.element("#font-family").value, "serif");
  assert.equal(app.element("#font-size-value").textContent, "130%");
  assert.match(app.element("#install-status").textContent, /Uygulamayı yükle/);
});

test("settings offer the browser install prompt when available", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.profile = { display_name: "Test", username: "test" };
  let prompted = false;
  app.context.window.yanyanaInstallPrompt = {
    prompt: async () => { prompted = true; },
    userChoice: Promise.resolve({ outcome: "accepted" })
  };
  app.element("#settings-button").click();
  assert.equal(app.element("#install-button").hidden, false);
  await app.element("#install-button").click();
  assert.equal(prompted, true);
  assert.equal(app.element("#install-button").hidden, true);
});

test("failed room color storage preserves the previous color and reports the error", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.saveRoomColor("background", "#123456");
  app.context.localStorage.setItem = () => { throw new Error("storage full"); };
  app.saveRoomColor("background", "#abcdef");
  assert.equal(app.state.roomAppearance.background, "#123456");
  assert.match(app.element("#chat-settings-error").textContent, /storage full/);
});

test("opening home and a loaded conversation does not focus a text field", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.state.currentRoom = null;
  let focused = false;
  app.element("#user-search").focus = () => { focused = true; };
  app.element("#message-input").focus = () => { focused = true; };
  app.state.client.from = (table) => {
    let columns;
    return {
      select(value) { columns = value; return this; },
      eq() { return this; },
      order() { return this; },
      async limit() { return { data: [], error: null }; },
      async range() { return { data: [], error: null }; },
      then(resolve) {
        const data = table === "room_members" && columns !== "room_id"
          ? [
            { user_id: "sender", display_name: "test_user", joined_at: "2026-01-01" },
            { user_id: "friend", display_name: "friend_user", joined_at: "2026-01-01" }
          ] : [];
        return Promise.resolve({ data, error: null }).then(resolve);
      }
    };
  };
  app.showView("home");
  await app.openRoom({ id: "room", chat_type: "direct" });
  assert.equal(focused, false);
  assert.equal(app.state.currentRoom.id, "room");
  assert.equal(app.element("#chat-name").textContent, "friend_user");
});

test("attachments reject unsupported, empty and oversized files", () => {
  const app = createApp();
  assert.throws(() => app.setAttachment(new Blob(["x"], { type: "image/svg+xml" }), "image"), /desteklenmiyor/);
  assert.throws(() => app.setAttachment(new Blob([], { type: "image/png" }), "image"), /boş/);
  assert.throws(() => app.setAttachment(new Blob([Buffer.alloc(10 * 1024 * 1024 + 1)], { type: "image/png" }), "image"), /10 MB/);
  app.setAttachment(new Blob(["image"], { type: "image/png" }), "image");
  assert.equal(app.state.pendingAttachment.kind, "image");
  app.clearAttachment();
  assert.equal(app.state.pendingAttachment, null);
});

test("video attachments accept supported types up to 50 MB", () => {
  const app = createApp();
  const video = { type: "video/mp4", size: 50 * 1024 * 1024 };
  app.setAttachment(video, "video");
  assert.equal(app.state.pendingAttachment.kind, "video");
  assert.equal(app.state.pendingAttachment.mime, "video/mp4");
  assert.throws(() => app.setAttachment({ type: "video/quicktime", size: 1 }, "video"), /desteklenmiyor/);
  app.clearAttachment();
  assert.throws(() => app.setAttachment({ type: "video/mp4", size: 50 * 1024 * 1024 + 1 }, "video"), /50 MB/);
});

test("gallery and camera selections use the same attachment preview and can be cleared", () => {
  for (const [button, input] of [["#photo-button", "#photo-input"], ["#camera-button", "#camera-input"]]) {
    const app = createApp();
    setupRoom(app, async () => ({ error: null }));
    let opened = false;
    app.element(input).click = () => { opened = true; };
    app.element(button).click();
    assert.equal(opened, true);
    app.element(input).files = [new Blob(["image"], { type: "image/jpeg" })];
    app.element(input).value = "selected";
    app.element(input).listeners.change({ currentTarget: app.element(input) });
    assert.equal(app.state.pendingAttachment.kind, "image");
    assert.equal(app.element("#attachment-preview").hidden, false);
    app.clearAttachment();
    assert.equal(app.element(input).value, "");
  }
});

test("video camera and gallery selections create video attachments", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  app.element("#video-button").click();
  app.element("#video-input").files = [new Blob(["clip"], { type: "video/webm" })];
  app.element("#video-input").listeners.change({ currentTarget: app.element("#video-input") });
  assert.equal(app.state.pendingAttachment.kind, "video");
  assert.equal(app.state.pendingAttachment.mime, "video/webm");
  app.clearAttachment();
  app.element("#photo-button").click();
  app.element("#photo-input").files = [new Blob(["clip"], { type: "video/mp4" })];
  app.element("#photo-input").listeners.change({ currentTarget: app.element("#photo-input") });
  assert.equal(app.state.pendingAttachment.kind, "video");
});

test("photo pickers prevent replacement and discard a photo when the conversation changes", () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let opened = 0;
  app.element("#camera-input").click = () => { opened++; };
  app.state.recordingPending = true;
  app.element("#camera-button").click();
  assert.equal(opened, 0);
  assert.match(app.element("#chat-error").textContent, /ses kaydını/);
  app.state.recordingPending = false;
  app.setAttachment(new Blob(["image"], { type: "image/png" }), "image");
  app.element("#camera-button").click();
  assert.equal(opened, 0);
  assert.match(app.element("#chat-error").textContent, /mevcut eki/);
  app.clearAttachment();
  app.element("#camera-button").click();
  assert.equal(opened, 1);
  app.state.currentRoom = { id: "another-room" };
  app.element("#camera-input").files = [new Blob(["image"], { type: "image/jpeg" })];
  app.element("#camera-input").listeners.change({ currentTarget: app.element("#camera-input") });
  assert.equal(app.state.pendingAttachment, null);
  assert.match(app.element("#chat-error").textContent, /Sohbet değiştiği/);
});

function setupPhotoCanvas(app) {
  const canvas = app.element("#photo-editor-canvas");
  const calls = [];
  const context = {
    clearRect() {}, drawImage() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
    fillText(emoji, x, y) { calls.push({ emoji, x, y }); }
  };
  canvas.getContext = () => context;
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 500, height: 250 });
  canvas.setPointerCapture = () => {};
  canvas.toBlob = (callback, mime) => callback(new Blob(["edited"], { type: mime }));
  return { canvas, calls };
}

test("photo editor draws, places emoji, undoes and saves the edited attachment", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  const { canvas, calls } = setupPhotoCanvas(app);
  const original = new Blob(["original"], { type: "image/png" });
  app.setAttachment(original, "image");
  await app.element("#edit-photo").click();
  assert.equal(app.element("#photo-editor").open, true);
  const event = { currentTarget: canvas, button: 0, pointerId: 1, clientX: 260, clientY: 145, preventDefault() {} };
  canvas.listeners.pointerdown(event);
  canvas.listeners.pointermove({ ...event, clientX: 300 });
  canvas.listeners.pointerup(event);
  assert.equal(app.state.photoEditor.operations[0].points.length, 2);
  app.selectPhotoEmoji("❤️");
  canvas.listeners.pointerdown(event);
  assert.equal(calls[0].emoji, "❤️");
  assert.equal(calls[0].x, 500);
  assert.equal(calls[0].y, 250);
  app.element("#photo-editor-undo").click();
  assert.equal(app.state.photoEditor.operations.length, 1);
  canvas.listeners.pointerdown(event);
  await app.element("#photo-editor-save").click();
  assert.notEqual(app.state.pendingAttachment.blob, original);
  assert.equal(app.state.pendingAttachment.mime, "image/png");
  assert.equal(app.state.pendingAttachment.blob.size, 6);
  assert.equal(app.element("#photo-editor").open, false);
});

test("photo editor keeps the original on cancellation and export failure", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  const { canvas } = setupPhotoCanvas(app);
  const original = new Blob(["original"], { type: "image/jpeg" });
  app.setAttachment(original, "image");
  await app.element("#edit-photo").click();
  app.selectPhotoEmoji("not emoji");
  assert.match(app.element("#photo-editor-error").textContent, /tek bir emoji/);
  app.selectPhotoEmoji("🎉");
  canvas.listeners.pointerdown({ currentTarget: canvas, button: 0, pointerId: 1, clientX: 100, clientY: 100, preventDefault() {} });
  canvas.toBlob = (callback) => callback(null);
  await app.element("#photo-editor-save").click();
  assert.equal(app.state.pendingAttachment.blob, original);
  assert.match(app.element("#photo-editor-error").textContent, /kaydedilemedi/);
  assert.equal(app.element("#photo-editor").open, true);
  canvas.toBlob = (callback) => callback(new Blob([Buffer.alloc(10 * 1024 * 1024 + 1)], { type: "image/png" }));
  await app.element("#photo-editor-save").click();
  assert.equal(app.state.pendingAttachment.blob, original);
  assert.match(app.element("#photo-editor-error").textContent, /10 MB/);
  app.element("#photo-editor-cancel").click();
  assert.equal(app.state.pendingAttachment.blob, original);
});

test("media upload creates a message scoped to the sender and room", async () => {
  const app = createApp();
  const calls = [];
  setupRoom(app, async () => ({ error: null }));
  app.state.client.storage = {
    from(bucket) {
      return {
        async upload(path, blob, options) {
          calls.push({ bucket, path, size: blob.size, type: options.contentType });
          return { error: null };
        }
      };
    }
  };
  app.state.client.from = (table) => ({
    async insert(message) {
      calls.push({ table, ...message });
      return { error: null };
    }
  });
  const blob = new Blob(["image"], { type: "image/png" });
  await app.sendMessage("", { blob, kind: "image", mime: "image/png" });
  assert.equal(calls[0].path, "room/sender/test-file");
  assert.equal(calls[0].type, "image/png");
  assert.equal(calls[1].message_kind, "image");
  assert.equal(calls[1].attachment_path, calls[0].path);
  assert.equal(calls[1].body, "Fotoğraf");
});

test("video upload creates a video message", async () => {
  const app = createApp();
  const calls = [];
  setupRoom(app, async () => ({ error: null }));
  app.state.client.storage = {
    from: () => ({ upload: async (path, blob, options) => {
      calls.push({ path, type: options.contentType });
      return { error: null };
    } })
  };
  app.state.client.from = (table) => ({
    async insert(message) { calls.push({ table, ...message }); return { error: null }; }
  });
  await app.sendMessage("", {
    blob: new Blob(["clip"], { type: "video/mp4" }),
    kind: "video",
    mime: "video/mp4"
  });
  assert.equal(calls[0].type, "video/mp4");
  assert.equal(calls[1].message_kind, "video");
  assert.equal(calls[1].attachment_mime, "video/mp4");
  assert.equal(calls[1].body, "Video");
});

test("failed uploads do not create a message", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let inserted = false;
  app.state.client.storage = {
    from: () => ({ upload: async () => ({ error: new Error("upload failed") }) })
  };
  app.state.client.from = () => ({
    insert: async () => { inserted = true; return { error: null }; }
  });
  const blob = new Blob(["image"], { type: "image/png" });
  await assert.rejects(app.sendMessage("", { blob, kind: "image", mime: "image/png" }), /upload failed/);
  assert.equal(inserted, false);
});

test("recorded audio can be reviewed and microphone tracks are stopped", async () => {
  const app = createApp();
  setupRoom(app, async () => ({ error: null }));
  let trackStopped = false;
  app.context.navigator.mediaDevices = {
    async getUserMedia() {
      return { getTracks: () => [{ stop() { trackStopped = true; } }] };
    }
  };
  class Recorder {
    static isTypeSupported(type) { return type === "audio/webm"; }
    constructor() { this.state = "inactive"; this.mimeType = "audio/webm"; this.listeners = {}; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    start() { this.state = "recording"; }
    stop() {
      this.state = "inactive";
      this.listeners.dataavailable({ data: new Blob(["audio"], { type: "audio/webm" }) });
      this.listeners.stop();
    }
  }
  app.context.MediaRecorder = Recorder;
  await app.startRecording();
  assert.equal(app.state.recorder.state, "recording");
  app.state.recorder.stop();
  assert.equal(trackStopped, true);
  assert.equal(app.state.pendingAttachment.kind, "audio");
  assert.equal(app.state.pendingAttachment.mime, "audio/webm");
});
