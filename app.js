const CONFIG_KEY = "yanyana.supabase-config";
const PENDING_PROFILE_KEY = "yanyana.pending-profile";
const REFERRAL_KEY = "yanyana.pending-referral";
const APPEARANCE_KEY = "yanyana.appearance";
const ROOM_APPEARANCE_KEY = "yanyana.room-appearance";
const SHARED_CONTENT_KEY = "yanyana.pending-shared-content";
const SHARE_CACHE = "yanyana-shared-content-v1";
const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;
const MEDIA_BUCKET = "yanyana-chat-media";
const AVATAR_BUCKET = "yanyana-avatars";
const MAX_MEDIA_BYTES = 10 * 1024 * 1024;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_RECORDING_SECONDS = 120;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/3gpp"]);
const AUDIO_TYPES = new Set(["audio/webm", "audio/ogg", "audio/mp4"]);
const BACKGROUNDS = new Set(["#fdfdff", "#f3edff", "#e7f5ef", "#eaf3ff", "#fff1ed", "#fff7df"]);
const AVATAR_PRESETS = Object.freeze({
  initial: null,
  forest: "forest.jpg",
  lake: "lake.jpg",
  dog: "dog.jpg",
  cat: "cat.jpg",
  sports: "sports.jpg",
  classic: "classic.jpg"
});
const LEGACY_AVATAR_PRESETS = Object.freeze({
  smile: "forest",
  cool: "sports",
  flower: "lake",
  panda: "dog",
  rocket: "sports",
  star: "lake"
});
const CHAT_EMOJI_CATEGORIES = Object.freeze([
  {
    id: "faces",
    label: "Yüzler",
    emojis: [
      ["😀", "Gülümse"], ["😄", "Kahkaha"], ["😂", "Gülmekten ağla"], ["🥹", "Duygulandım"],
      ["😍", "Bayıldım"], ["🥰", "Sevgi"], ["😎", "Havalı"], ["🤔", "Düşünüyorum"],
      ["😴", "Uykum geldi"], ["🥳", "Kutluyorum"], ["😱", "Çok şaşırdım"], ["🤗", "Sarılıyorum"],
      ["😅", "Biraz utandım"], ["🙃", "Ters köşe"], ["🤩", "Harika"], ["😌", "Oh be"],
      ["😊", "Mutlu"], ["😉", "Göz kırpma"], ["🤣", "Kahkaha"], ["😆", "Neşeli"],
      ["😁", "Gülen yüz"], ["😃", "Sevinç"], ["😇", "Melek"], ["🙂", "Gülümseyen yüz"],
      ["😘", "Öpücük"], ["😋", "Lezzetli"], ["😜", "Şakacı"], ["🤪", "Çılgın"],
      ["🫠", "Eriyorum"], ["😏", "Muzip"], ["😔", "Üzgün"], ["😭", "Ağlıyorum"],
      ["😢", "Gözyaşı"], ["😡", "Kızgın"], ["😤", "Sinirli"], ["😳", "Utandım"],
      ["😲", "Şaşkın"], ["😯", "Hayret"], ["😬", "Gergin"], ["🤭", "Kıkırdama"],
      ["🤫", "Sessiz"], ["🫣", "Gizlice bakma"], ["🤨", "Şüpheli"], ["😷", "Hasta"],
      ["🤒", "Ateşli"], ["🤧", "Hapşırma"], ["🥱", "Esneme"], ["😵", "Başım dönüyor"]
    ]
  },
  {
    id: "hearts",
    label: "Kalpler",
    emojis: [
      ["❤️", "Kırmızı kalp"], ["🧡", "Turuncu kalp"], ["💛", "Sarı kalp"], ["💚", "Yeşil kalp"],
      ["🩵", "Açık mavi kalp"], ["💙", "Mavi kalp"], ["💜", "Mor kalp"], ["🩷", "Pembe kalp"],
      ["🤍", "Beyaz kalp"], ["🖤", "Siyah kalp"], ["💖", "Parıltılı kalp"], ["💞", "Dönen kalpler"],
      ["🤎", "Kahverengi kalp"], ["🩶", "Gri kalp"], ["💗", "Büyüyen kalp"], ["💓", "Atan kalp"],
      ["💕", "İki kalp"], ["💘", "Aşk oku"], ["💝", "Hediyeli kalp"], ["💔", "Kırık kalp"],
      ["❤️‍🔥", "Alevli kalp"], ["❤️‍🩹", "İyileşen kalp"], ["💌", "Aşk mektubu"], ["💟", "Kalp süsü"]
    ]
  },
  {
    id: "nature",
    label: "Doğa",
    emojis: [
      ["🌿", "Yaprak"], ["🌻", "Ayçiçeği"], ["🌈", "Gökkuşağı"], ["🌊", "Dalga"],
      ["🌙", "Ay"], ["☀️", "Güneş"], ["🌸", "Çiçek"], ["🍀", "Yonca"],
      ["🐱", "Kedi"], ["🐶", "Köpek"], ["🦋", "Kelebek"], ["🐼", "Panda"],
      ["🌺", "Hibiskus"], ["🌷", "Lale"], ["🌹", "Gül"], ["🌼", "Papatya"],
      ["🌴", "Palmiye"], ["🌵", "Kaktüs"], ["🌲", "Çam"], ["🍁", "Akçaağaç yaprağı"],
      ["⭐", "Yıldız"], ["🌟", "Parlayan yıldız"], ["☁️", "Bulut"], ["❄️", "Kar tanesi"],
      ["🐻", "Ayı"], ["🐰", "Tavşan"], ["🦊", "Tilki"], ["🦁", "Aslan"],
      ["🐯", "Kaplan"], ["🐸", "Kurbağa"], ["🐢", "Kaplumbağa"], ["🐬", "Yunus"],
      ["🐝", "Arı"], ["🐞", "Uğur böceği"], ["🦄", "Tek boynuzlu at"], ["🐾", "Pati"]
    ]
  },
  {
    id: "gestures",
    label: "Eller",
    emojis: [
      ["👋", "El salla"], ["🤚", "Kalkık el"], ["🖐️", "Açık el"], ["✋", "Dur"],
      ["👌", "Tamam"], ["🤌", "Parmaklar birleşik"], ["🤏", "Azıcık"], ["✌️", "Zafer"],
      ["🤞", "Şans"], ["🤟", "Seni seviyorum"], ["🤘", "Rock"], ["🤙", "Ara beni"],
      ["👈", "Sola işaret"], ["👉", "Sağa işaret"], ["👆", "Yukarı işaret"], ["👇", "Aşağı işaret"],
      ["👍", "Beğendim"], ["👎", "Beğenmedim"], ["✊", "Yumruk"], ["👊", "Yumruk tokuşturma"],
      ["👏", "Alkış"], ["🙌", "Yaşasın"], ["🫶", "Kalp eller"], ["🤝", "El sıkışma"],
      ["🙏", "Teşekkür"], ["💪", "Güçlü"], ["🫂", "Sarılma"], ["👀", "Gözler"]
    ]
  },
  {
    id: "food",
    label: "Yiyecek",
    emojis: [
      ["🍕", "Pizza"], ["🍔", "Hamburger"], ["🍟", "Patates kızartması"], ["🌮", "Taco"],
      ["🍣", "Suşi"], ["🍝", "Makarna"], ["🍜", "Erişte"], ["🥐", "Kruvasan"],
      ["🍎", "Elma"], ["🍓", "Çilek"], ["🍉", "Karpuz"], ["🍇", "Üzüm"],
      ["🍌", "Muz"], ["🍒", "Kiraz"], ["🍍", "Ananas"], ["🍑", "Şeftali"],
      ["🍰", "Pasta"], ["🎂", "Doğum günü pastası"], ["🍪", "Kurabiye"], ["🍫", "Çikolata"],
      ["🍦", "Dondurma"], ["🍩", "Donut"], ["☕", "Kahve"], ["🧋", "Baloncuklu çay"]
    ]
  },
  {
    id: "fun",
    label: "Eğlence",
    emojis: [
      ["🎉", "Kutlama"], ["🎂", "Doğum günü"], ["🎈", "Balon"], ["🎮", "Oyun"],
      ["🎵", "Müzik"], ["🚀", "Roket"], ["✨", "Parıltı"], ["🔥", "Alev"],
      ["⚽", "Futbol"], ["🏆", "Kupa"], ["🎁", "Hediye"], ["🎊", "Konfeti"],
      ["🎬", "Sinema"], ["🎤", "Mikrofon"], ["🎧", "Kulaklık"], ["🎸", "Gitar"],
      ["🎨", "Resim"], ["🎲", "Zar"], ["🧸", "Oyuncak ayı"], ["🪄", "Sihirli değnek"],
      ["💫", "Kayan yıldız"], ["🎯", "Hedef"], ["🚗", "Araba"], ["✈️", "Uçak"],
      ["🏀", "Basketbol"], ["🎾", "Tenis"], ["🏅", "Madalya"], ["🎶", "Notalar"]
    ]
  }
]);
const FONT_FAMILIES = {
  default: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  rounded: 'ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "Courier New", monospace'
};

const views = {
  setup: document.querySelector("#setup-view"),
  auth: document.querySelector("#auth-view"),
  profile: document.querySelector("#profile-view"),
  home: document.querySelector("#home-view")
};

const state = {
  client: null,
  user: null,
  profile: null,
  currentRoom: null,
  defaultChatBackground: "#fdfdff",
  roomAppearance: {},
  members: new Map(),
  messages: [],
  pendingMessageUpdates: new Map(),
  editTarget: null,
  editSaving: false,
  reads: new Map(),
  pendingReads: new Set(),
  readTimer: null,
  messageObserver: null,
  typingUsers: new Map(),
  typingExpiryTimer: null,
  typingStopTimer: null,
  lastTypingSent: 0,
  typingActiveRoom: null,
  typingRequests: Promise.resolve(),
  pendingAttachment: null,
  mediaActionMessage: null,
  photoEditor: null,
  mediaUrls: new Map(),
  playingAudio: null,
  replyTarget: null,
  replyMessages: new Map(),
  reactions: new Map(),
  reactionVersions: new Map(),
  reactionVersion: 0,
  reactionLoadToken: 0,
  reactionTargetId: null,
  reactionPending: new Set(),
  recorder: null,
  recordingStream: null,
  recordingPending: false,
  recordingTimer: null,
  recordingGeneration: 0,
  isSending: false,
  avatarSaving: false,
  inboxSubscription: null,
  incomingShare: null,
  sharePreparing: false,
  inboxDisconnected: false,
  inboxSyncSequence: 0,
  conversationLoadSequence: 0,
  selectedUsers: new Map(),
  groupMode: false,
  searchTimer: null,
  searchSequence: 0,
  messageSearchTimer: null,
  messageSearchSequence: 0,
  messageSearchQuery: "",
  messageSearchMatches: [],
  messageSearchIndex: -1,
  messageSearchRoomId: null,
  referralHandled: false,
  toastTimer: null
};

function showView(name) {
  const authVisible = name === "auth";
  ["#login-password", "#signup-password"].forEach((selector) => {
    const input = document.querySelector(selector);
    if (!authVisible) input.value = "";
    input.disabled = !authVisible;
    input.type = authVisible ? "password" : "text";
  });
  Object.entries(views).forEach(([key, element]) => {
    element.hidden = key !== name;
  });
  document.querySelector("#loading-view").hidden = true;
}

function showNotice(id, message, kind) {
  const notice = document.querySelector(`#${id}`);
  notice.textContent = message;
  notice.classList.toggle("notice-success", kind === "success");
  notice.hidden = false;
}

function clearNotice(id) {
  const notice = document.querySelector(`#${id}`);
  notice.textContent = "";
  notice.classList.remove("notice-success");
  notice.hidden = true;
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, 2800);
}

function setBusy(form, busy, busyText) {
  const button = form.querySelector('button[type="submit"]');
  if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.originalText;
}

function displayError(error) {
  const message = error && error.message ? error.message : "Beklenmeyen bir hata oluştu.";
  const normalized = message.toLowerCase();
  if (normalized.includes("failed to fetch")) {
    return "Bağlantı kurulamadı. İnternetinizi ve Supabase proje ayarlarınızı kontrol edin.";
  }
  if (normalized.includes("username") || normalized.includes("profiles_username")) {
    return "Bu kullanıcı adı alınmış veya biçimi hatalı. Başka bir kullanıcı adı deneyin.";
  }
  if (normalized.includes("profiles_avatar_preset_check") || normalized.includes("room_members_avatar_preset_check")) {
    return "Profil fotoğrafı seçenekleri veritabanında güncel değil. Supabase SQL Editor'de avatar-fotograflari-kisit-guncelleme.sql dosyasını çalıştırıp tekrar deneyin.";
  }
  if (normalized.includes("invalid login credentials")) {
    return "E-posta veya şifre hatalı.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Devam etmek için e-posta adresinize gönderilen doğrulama bağlantısına dokunun.";
  }
  if (normalized.includes("search query")) {
    return "Aramak için en az 2 harf yazın.";
  }
  return message;
}

function isValidConfig(url, key) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === "https:" && parsedUrl.hostname.endsWith(".supabase.co") && key.length > 10;
  } catch {
    return false;
  }
}

function usernameValue(value) {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function setAvatarContent(avatar, label, profile) {
  const savedPreset = profile?.avatar_preset;
  const preset = Object.hasOwn(AVATAR_PRESETS, savedPreset)
    ? savedPreset
    : LEGACY_AVATAR_PRESETS[savedPreset] || "initial";
  avatar.dataset.avatarPreset = profile?.avatar_path ? "photo" : preset;
  avatar.replaceChildren();
  const showPreset = () => {
    avatar.dataset.avatarPreset = preset;
    avatar.replaceChildren();
    const imageName = AVATAR_PRESETS[preset];
    if (imageName) {
      const image = document.createElement("img");
      image.alt = "";
      image.draggable = false;
      image.src = `./avatars/${imageName}`;
      image.addEventListener("error", () => {
        avatar.dataset.avatarPreset = "initial";
        avatar.replaceChildren();
        avatar.textContent = (label || "Y").trim().charAt(0).toLocaleUpperCase("tr-TR");
      }, { once: true });
      avatar.append(image);
      return;
    }
    avatar.textContent = (label || "Y").trim().charAt(0).toLocaleUpperCase("tr-TR");
  };
  if (profile?.avatar_path) {
    const image = document.createElement("img");
    image.alt = "";
    image.draggable = false;
    image.src = state.client.storage.from(AVATAR_BUCKET).getPublicUrl(profile.avatar_path).data.publicUrl;
    image.addEventListener("error", showPreset, { once: true });
    avatar.append(image);
    return;
  }
  showPreset();
}

function createAvatar(label, className, profile = null) {
  const avatar = document.createElement("div");
  avatar.className = className;
  setAvatarContent(avatar, label, profile);
  return avatar;
}

function normalizeRpcRow(data) {
  return Array.isArray(data) ? data[0] : data;
}

function applyAppearance(background, fontSize, fontFamily) {
  const color = BACKGROUNDS.has(background) ? background : "#fdfdff";
  const size = Number(fontSize);
  const percent = Number.isFinite(size) && size >= 100 && size <= 160 && size % 10 === 0 ? size : 120;
  const font = Object.prototype.hasOwnProperty.call(FONT_FAMILIES, fontFamily) ? fontFamily : "default";
  state.defaultChatBackground = color;
  if (!state.currentRoom) document.documentElement.style.setProperty("--chat-background", color);
  document.documentElement.style.setProperty("--text-scale", String(percent / 100));
  document.documentElement.style.setProperty("--app-font", FONT_FAMILIES[font]);
  document.querySelector("#font-family").value = font;
  document.querySelector("#font-size").value = String(percent);
  document.querySelector("#font-size-value").textContent = `${percent}%`;
}

function saveAppearance() {
  const background = state.defaultChatBackground;
  const fontSize = Number(document.querySelector("#font-size").value);
  const fontFamily = document.querySelector("#font-family").value;
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ background, fontSize, fontFamily }));
    applyAppearance(background, fontSize, fontFamily);
    clearNotice("settings-error");
  } catch (error) {
    showNotice("settings-error", `Ayarlar kaydedilemedi: ${displayError(error)}`);
  }
}

function loadAppearance() {
  let settings = null;
  try {
    settings = JSON.parse(localStorage.getItem(APPEARANCE_KEY) || "null");
  } catch {
    localStorage.removeItem(APPEARANCE_KEY);
  }
  applyAppearance(settings?.background, settings?.fontSize, settings?.fontFamily);
}

function roomAppearanceKey(roomId) {
  return `${ROOM_APPEARANCE_KEY}:${state.user.id}:${roomId}`;
}

function isColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function colorText(color) {
  const channels = [1, 3, 5].map((offset) => {
    const channel = parseInt(color.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.179 ? "#000000" : "#ffffff";
}

function applyRoomAppearance(settings) {
  const background = isColor(settings.background) ? settings.background : state.defaultChatBackground;
  const sent = isColor(settings.sent) ? settings.sent : null;
  const received = isColor(settings.received) ? settings.received : null;
  const style = document.documentElement.style;
  style.setProperty("--chat-background", background);
  style.setProperty("--chat-meta-text", colorText(background));
  style.setProperty("--sent-bubble-background", sent || "linear-gradient(145deg, #8469e8, #6d50d3)");
  style.setProperty("--sent-bubble-text", sent ? colorText(sent) : "#ffffff");
  style.setProperty("--received-bubble-background", received || "#ffffff");
  style.setProperty("--received-bubble-text", received ? colorText(received) : "#343449");
  document.querySelector("#chat-background").value = background;
  document.querySelector("#sent-bubble-color").value = sent || "#7657e8";
  document.querySelector("#received-bubble-color").value = received || "#ffffff";
}

function loadRoomAppearance(roomId) {
  state.roomAppearance = {};
  try {
    const saved = JSON.parse(localStorage.getItem(roomAppearanceKey(roomId)) || "null");
    if (saved !== null) {
      if (typeof saved !== "object" || Array.isArray(saved)
          || ["background", "sent", "received"].some((key) => saved[key] !== undefined && !isColor(saved[key]))) {
        throw new Error("Kayıtlı renkler geçersiz.");
      }
      state.roomAppearance = saved;
    }
  } catch (error) {
    showNotice("chat-error", `Sohbet renkleri okunamadı: ${displayError(error)}`);
  }
  applyRoomAppearance(state.roomAppearance);
}

function saveRoomColor(key, value) {
  if (!state.currentRoom) return;
  if (!isColor(value)) {
    showNotice("chat-settings-error", "Lütfen geçerli bir renk seçin.");
    return;
  }
  const settings = { ...state.roomAppearance, [key]: value };
  try {
    localStorage.setItem(roomAppearanceKey(state.currentRoom.id), JSON.stringify(settings));
    state.roomAppearance = settings;
    applyRoomAppearance(settings);
    clearNotice("chat-settings-error");
  } catch (error) {
    applyRoomAppearance(state.roomAppearance);
    showNotice("chat-settings-error", `Renk kaydedilemedi: ${displayError(error)}`);
  }
}

async function connectToSupabase(config) {
  if (!window.supabase || !window.supabase.createClient) {
    throw new Error("Supabase bağlantı kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.");
  }
  state.client = window.supabase.createClient(config.url, config.key);
  const { data, error } = await state.client.auth.getSession();
  if (error) throw error;
  if (!data.session) {
    switchAuthTab("signup");
    showView("auth");
    return;
  }
  state.user = data.session.user;
  await enterApp();
}

async function enterApp() {
  const { data: profile, error } = await state.client
    .from("profiles")
    .select("user_id, username, avatar_preset, avatar_path")
    .eq("user_id", state.user.id)
    .maybeSingle();
  if (error) throw error;

  if (profile) {
    state.profile = profile;
  } else {
    let pendingProfile = null;
    try {
      pendingProfile = JSON.parse(localStorage.getItem(PENDING_PROFILE_KEY) || "null");
    } catch (parseError) {
      localStorage.removeItem(PENDING_PROFILE_KEY);
    }
    if (
      pendingProfile
      && pendingProfile.email?.toLowerCase() === state.user.email?.toLowerCase()
      && USERNAME_PATTERN.test(pendingProfile.username)
    ) {
      state.profile = await saveProfile(pendingProfile.username);
      localStorage.removeItem(PENDING_PROFILE_KEY);
    } else {
      if (pendingProfile) localStorage.removeItem(PENDING_PROFILE_KEY);
      showView("profile");
      return;
    }
  }

  updateProfileHeader();
  showView("home");
  refreshNotificationButton().catch((error) => {
    showToast(`Bildirim ayarları alınamadı: ${displayError(error)}`);
  });
  try {
    await loadConversations();
  } catch (loadError) {
    showNotice("home-error", displayError(loadError));
  }
  subscribeToInbox();
  await loadIncomingShare();
  if (!state.incomingShare) await openReferralChat();
}

function notificationsSupported() {
  return window.isSecureContext && "serviceWorker" in navigator
    && "PushManager" in window && "Notification" in window;
}

function decodePushKey(key) {
  const padded = (key + "=".repeat((4 - key.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

function notificationPreferenceKey() {
  return `yanyana.push-enabled.${state.user.id}`;
}

async function refreshNotificationButton() {
  const button = document.querySelector("#notification-button");
  const status = document.querySelector("#notification-status");
  if (!notificationsSupported()) {
    button.disabled = true;
    status.textContent = "Bu cihazda desteklenmiyor";
    return;
  }
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  let enabled = false;
  if (window.Notification.permission === "granted") {
    if (subscription) {
      const { data, error } = await state.client.from("push_subscriptions")
        .select("endpoint").eq("endpoint", subscription.endpoint).maybeSingle();
      if (error) throw error;
      enabled = Boolean(data);
    }
    if (!enabled && (subscription || localStorage.getItem(notificationPreferenceKey()) === "true")) {
      await enableNotifications();
      enabled = true;
    }
    if (enabled) localStorage.setItem(notificationPreferenceKey(), "true");
  }
  button.dataset.enabled = String(enabled);
  button.disabled = false;
  status.textContent = enabled ? "Açık · Kapatmak için dokun"
    : window.Notification.permission === "denied"
      ? "İzin kapalı · Telefon ayarlarını kontrol et"
      : "Kapalı · Açmak için dokun";
}

async function enableNotifications() {
  if (!notificationsSupported()) throw new Error("Bu cihaz bildirimleri desteklemiyor.");
  const permission = window.Notification.permission === "granted"
    ? "granted" : await window.Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Bildirim izni verilmedi. Telefon ve tarayıcı bildirim ayarlarını kontrol edin.");
  }
  const { data, error } = await state.client.functions.invoke("yanyana-push", {
    body: { action: "public-key" }
  });
  if (error) throw new Error(`Bildirim sunucusuna bağlanılamadı: ${displayError(error)}`);
  if (!data?.publicKey) throw new Error("Bildirim anahtarı alınamadı.");
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription = existing || await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodePushKey(data.publicKey)
  });
  const saved = subscription.toJSON();
  if (!saved.endpoint || !saved.keys?.p256dh || !saved.keys?.auth) {
    if (!existing && !await subscription.unsubscribe()) {
      throw new Error("Bildirim kaydedilemedi ve telefon aboneliği kaldırılamadı.");
    }
    throw new Error("Telefonun bildirim aboneliği tamamlanamadı.");
  }
  const result = await state.client.from("push_subscriptions").upsert({
    user_id: state.user.id,
    endpoint: saved.endpoint,
    p256dh: saved.keys.p256dh,
    auth_key: saved.keys.auth,
    updated_at: new Date().toISOString()
  }, { onConflict: "endpoint" });
  if (result.error) {
    if (!existing) {
      const removed = await subscription.unsubscribe();
      if (!removed) throw new Error("Bildirim kaydedilemedi ve telefon aboneliği kaldırılamadı.");
    }
    throw result.error;
  }
  localStorage.setItem(notificationPreferenceKey(), "true");
}

async function disableNotifications() {
  if (!notificationsSupported()) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    localStorage.removeItem(notificationPreferenceKey());
    return;
  }
  const { error } = await state.client.from("push_subscriptions")
    .delete().eq("endpoint", subscription.endpoint);
  if (error) throw error;
  if (!await subscription.unsubscribe()) throw new Error("Telefonun bildirim aboneliği kaldırılamadı.");
  localStorage.removeItem(notificationPreferenceKey());
}

async function saveProfile(username) {
  const cleanUsername = usernameValue(username);
  const profile = {
    user_id: state.user.id,
    username: cleanUsername,
    display_name: cleanUsername
  };
  const { data, error } = await state.client
    .from("profiles")
    .upsert(profile, { onConflict: "user_id" })
    .select("user_id, username, avatar_preset, avatar_path")
    .single();
  if (error) throw error;
  return data;
}

function updateProfileHeader() {
  document.querySelector("#profile-display-name").textContent = state.profile.username;
  setAvatarContent(document.querySelector("#profile-avatar"), state.profile.username, state.profile);
  setAvatarContent(document.querySelector("#settings-avatar"), state.profile.username, state.profile);
  updateAvatarControls();
}

function updateAvatarControls() {
  const savedPreset = state.profile?.avatar_preset || "initial";
  const selectedPreset = state.profile?.avatar_path
    ? null
    : Object.hasOwn(AVATAR_PRESETS, savedPreset) ? savedPreset : LEGACY_AVATAR_PRESETS[savedPreset] || "initial";
  document.querySelectorAll("[data-avatar-preset]").forEach((button) => {
    button.disabled = state.avatarSaving;
    button.setAttribute("aria-pressed", String(button.dataset.avatarPreset === selectedPreset));
  });
  document.querySelector("#avatar-photo-input").disabled = state.avatarSaving;
  document.querySelector('label[for="avatar-photo-input"]').classList.toggle("is-disabled", state.avatarSaving);
}

async function saveProfileAvatar(preset, path) {
  const { data, error } = await state.client.from("profiles")
    .update({ avatar_preset: preset, avatar_path: path })
    .eq("user_id", state.user.id)
    .select("user_id, username, avatar_preset, avatar_path")
    .single();
  if (error) throw error;
  if (!data) throw new Error("Profil fotoğrafı güncellenemedi.");
  state.profile = data;
  const member = state.members.get(state.user.id);
  if (member) Object.assign(member, { avatar_preset: data.avatar_preset, avatar_path: data.avatar_path });
  updateProfileHeader();
}

async function removePreviousAvatar(path) {
  if (!path) return;
  try {
    const { error } = await state.client.storage.from(AVATAR_BUCKET).remove([path]);
    if (error) throw error;
  } catch (error) {
    showNotice("avatar-error", `Fotoğraf güncellendi ancak eski fotoğraf silinemedi: ${displayError(error)}`);
  }
}

async function chooseAvatarPreset(preset) {
  if (!Object.hasOwn(AVATAR_PRESETS, preset)) throw new Error("Seçilen profil resmi kullanılamıyor.");
  if (state.avatarSaving) return;
  const previousPath = state.profile.avatar_path;
  state.avatarSaving = true;
  clearNotice("avatar-error");
  updateAvatarControls();
  try {
    await saveProfileAvatar(preset, null);
    await removePreviousAvatar(previousPath);
    if (!document.querySelector("#avatar-error").hidden) return;
    showToast("Profil resmin güncellendi.");
  } catch (error) {
    showNotice("avatar-error", `Profil resmi kaydedilemedi: ${displayError(error)}`);
  } finally {
    state.avatarSaving = false;
    updateAvatarControls();
  }
}

async function uploadProfileAvatar(file) {
  const mime = file.type.split(";")[0].toLowerCase();
  if (!AVATAR_TYPES.has(mime)) throw new Error("JPG, PNG veya WebP fotoğrafı seçin.");
  if (!file.size) throw new Error("Seçilen fotoğraf boş.");
  if (file.size > MAX_AVATAR_BYTES) throw new Error("Profil fotoğrafı 5 MB'dan küçük olmalı.");
  if (state.avatarSaving) return;

  const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[mime];
  const path = `${state.user.id}/${crypto.randomUUID()}.${extension}`;
  const previousPath = state.profile.avatar_path;
  state.avatarSaving = true;
  clearNotice("avatar-error");
  updateAvatarControls();
  let uploaded = false;
  try {
    const { error: uploadError } = await state.client.storage.from(AVATAR_BUCKET).upload(path, file, {
      cacheControl: "3600",
      contentType: mime,
      upsert: false
    });
    if (uploadError) throw uploadError;
    uploaded = true;
    await saveProfileAvatar("initial", path);
    await removePreviousAvatar(previousPath);
  } catch (error) {
    if (uploaded) {
      const { error: cleanupError } = await state.client.storage.from(AVATAR_BUCKET).remove([path]);
      if (cleanupError) {
        throw new Error(`${displayError(error)} Fotoğraf yüklemesi temizlenemedi: ${displayError(cleanupError)}`);
      }
    }
    throw error;
  } finally {
    state.avatarSaving = false;
    updateAvatarControls();
  }
  if (!document.querySelector("#avatar-error").hidden) return;
  showToast("Profil fotoğrafın güncellendi.");
}

async function openReferralChat() {
  if (state.referralHandled) return;
  const referralUsername = usernameValue(
    new URL(window.location.href).searchParams.get("ref")
    || localStorage.getItem(REFERRAL_KEY)
    || ""
  );
  if (!USERNAME_PATTERN.test(referralUsername)) return;
  state.referralHandled = true;
  localStorage.removeItem(REFERRAL_KEY);

  const { data, error } = await state.client.rpc("search_users", { p_query: referralUsername });
  if (error) {
    showNotice("home-error", displayError(error));
    return;
  }
  const inviter = data.find((person) => person.username === referralUsername);
  if (!inviter) {
    showNotice("home-error", "Davet bağlantısını gönderen hesap bulunamadı. Kullanıcı adını aratıp sohbet başlatabilirsin.");
    return;
  }
  await startDirectChat(inviter.user_id);
}

async function loadConversations() {
  if (!state.user || !state.client) return;
  const userId = state.user.id;
  const sequence = ++state.conversationLoadSequence;
  const list = document.querySelector("#conversation-list");

  const { data: memberships, error: membershipsError } = await state.client
    .from("room_members")
    .select("room_id")
    .eq("user_id", userId);
  if (state.user?.id !== userId || sequence !== state.conversationLoadSequence) return;
  if (membershipsError) throw membershipsError;
  if (!memberships.length) {
    list.replaceChildren();
    document.querySelector("#empty-conversations").hidden = false;
    return;
  }

  const roomIds = memberships.map((membership) => membership.room_id);
  const [roomsResult, membersResult, messagesResult] = await Promise.all([
    state.client.from("rooms").select("id, chat_type, name, invite_code, created_at").in("id", roomIds),
    state.client.from("room_members").select("room_id, user_id, display_name, avatar_preset, avatar_path").in("room_id", roomIds),
    state.client.from("messages").select("room_id, body, created_at").in("room_id", roomIds).order("created_at", { ascending: false }).limit(500)
  ]);
  if (state.user?.id !== userId || sequence !== state.conversationLoadSequence) return;
  if (roomsResult.error) throw roomsResult.error;
  if (membersResult.error) throw membersResult.error;
  if (messagesResult.error) throw messagesResult.error;
  list.replaceChildren();
  document.querySelector("#empty-conversations").hidden = true;

  const membersByRoom = new Map();
  membersResult.data.forEach((member) => {
    if (!membersByRoom.has(member.room_id)) membersByRoom.set(member.room_id, []);
    membersByRoom.get(member.room_id).push(member);
  });
  const latestMessageByRoom = new Map();
  messagesResult.data.forEach((message) => {
    if (!latestMessageByRoom.has(message.room_id)) latestMessageByRoom.set(message.room_id, message);
  });

  roomsResult.data.sort((a, b) => {
    const aTime = latestMessageByRoom.get(a.id)?.created_at || a.created_at;
    const bTime = latestMessageByRoom.get(b.id)?.created_at || b.created_at;
    return new Date(bTime) - new Date(aTime);
  });

  roomsResult.data.forEach((room) => {
    const members = membersByRoom.get(room.id) || [];
    const otherMembers = members.filter((member) => member.user_id !== state.user.id);
    const title = room.chat_type === "group"
      ? (room.name || "Grup sohbeti")
      : (otherMembers[0]?.display_name || "Özel sohbet");
    const latestMessage = latestMessageByRoom.get(room.id);
    const preview = latestMessage
      ? `${latestMessage.sender_id === state.user.id ? "Sen: " : ""}${latestMessage.body}`
      : (room.chat_type === "group" ? `${members.length} kişi` : "Sohbete başla");
    const button = document.createElement("button");
    button.className = `conversation-item${state.currentRoom?.id === room.id ? " selected" : ""}`;
    button.type = "button";
    button.append(createAvatar(
      title,
      `avatar conversation-avatar${room.chat_type === "group" ? " group-avatar" : ""}`,
      room.chat_type === "direct" ? otherMembers[0] : null
    ));
    const copy = document.createElement("span");
    copy.className = "conversation-copy";
    const name = document.createElement("strong");
    name.textContent = title;
    const lastMessage = document.createElement("span");
    lastMessage.textContent = preview;
    copy.append(name, lastMessage);
    const time = document.createElement("time");
    time.textContent = latestMessage ? formatTime(latestMessage.created_at) : "";
    button.append(copy, time);
    button.addEventListener("click", () => selectConversation(room).catch((error) => {
      showNotice("home-error", `Sohbet açılamadı: ${displayError(error)}`);
    }));
    list.append(button);
  });
}

function shareLocation() {
  return new URL(window.location.href);
}

function rememberIncomingShare() {
  const id = shareLocation().searchParams.get("share");
  if (id && /^[0-9a-f-]{36}$/i.test(id)) localStorage.setItem(SHARED_CONTENT_KEY, id);
}

function clearShareLocation() {
  const url = shareLocation();
  url.searchParams.delete("share");
  url.searchParams.delete("share_error");
  window.history.replaceState(window.history.state, "", url.href);
}

async function loadIncomingShare() {
  const url = shareLocation();
  const shareError = url.searchParams.get("share_error");
  if (shareError) {
    const errors = {
      multiple: "Bir seferde yalnızca bir fotoğraf veya video paylaşabilirsin.",
      type: "Bu dosya türü desteklenmiyor.",
      size: "Fotoğraf 10 MB, video 50 MB boyutunu geçemez.",
      text: "Paylaşılan metin çok uzun.",
      empty: "Paylaşılacak içerik bulunamadı.",
      storage: "Paylaşılan içerik cihazda saklanamadı. Lütfen tekrar dene."
    };
    showNotice("home-error", errors[shareError] || "Paylaşılan içerik alınamadı.");
    clearShareLocation();
    return;
  }
  const id = url.searchParams.get("share") || localStorage.getItem(SHARED_CONTENT_KEY);
  if (!id) return;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    showNotice("home-error", "Paylaşılan içerik bağlantısı geçersiz.");
    clearShareLocation();
    localStorage.removeItem(SHARED_CONTENT_KEY);
    return;
  }
  try {
    const cache = await caches.open(SHARE_CACHE);
    const key = new URL(`./__incoming_share__/${id}`, window.location.href).href;
    const response = await cache.match(key);
    if (!response || Number(response.headers.get("X-Yanyana-Expires")) < Date.now()) {
      if (response) await cache.delete(key);
      clearShareLocation();
      localStorage.removeItem(SHARED_CONTENT_KEY);
      showNotice("home-error", "Paylaşılan içeriğin süresi doldu. Lütfen yeniden paylaş.");
      return;
    }
    const form = await response.formData();
    const parts = ["title", "text", "url"].map((name) => {
      const value = form.get(name);
      return typeof value === "string" ? value.trim() : "";
    });
    const text = parts.filter((value, index) => value && !parts.some(
      (other, otherIndex) => otherIndex !== index && other && other.includes(value)
        && (other.length > value.length || otherIndex < index)
    )).join("\n");
    const files = form.getAll("files").filter((file) => typeof file !== "string" && file.size > 0);
    const file = files[0] || null;
    const mime = file?.type.split(";")[0].toLowerCase();
    const kind = file && IMAGE_TYPES.has(mime) ? "image" : file && VIDEO_TYPES.has(mime) ? "video" : null;
    let error = "";
    if (files.length > 1) error = "Bir seferde yalnızca bir fotoğraf veya video paylaşabilirsin.";
    else if (file && !kind) error = "Bu dosya türü desteklenmiyor.";
    else if (file && file.size > (kind === "video" ? MAX_VIDEO_BYTES : MAX_MEDIA_BYTES)) error = "Paylaşılan dosya çok büyük.";
    else if (text.length > 4000) error = "Paylaşılan metin 4000 karakterden uzun.";
    else if (!text && !file) error = "Paylaşılacak içerik bulunamadı.";
    state.incomingShare = { id, key, cache, text, file, kind, error };
    document.querySelector("#incoming-share-preview").textContent = error || text || file.name || "Fotoğraf veya video";
    document.querySelector("#incoming-share").hidden = false;
  } catch (error) {
    showNotice("home-error", `Paylaşılan içerik açılamadı: ${displayError(error)}`);
  }
}

async function clearIncomingShare() {
  const share = state.incomingShare;
  if (!share) return;
  const removed = await share.cache.delete(share.key);
  if (!removed) throw new Error("Paylaşılan içerik cihazdan temizlenemedi.");
  state.incomingShare = null;
  localStorage.removeItem(SHARED_CONTENT_KEY);
  clearShareLocation();
  document.querySelector("#incoming-share").hidden = true;
}

async function selectConversation(room) {
  const share = state.incomingShare;
  if (!share) return openRoom(room);
  if (state.sharePreparing) return;
  if (share.error) {
    showNotice("home-error", share.error);
    return;
  }
  if (state.pendingAttachment || state.recorder || state.recordingPending || state.recordingStream
      || state.isSending || state.editSaving || document.querySelector("#message-input").value) {
    showNotice("home-error", "Önce mevcut mesaj taslağını veya ekini tamamla ya da kaldır.");
    return;
  }
  state.sharePreparing = true;
  try {
    await openRoom(room);
    if (state.currentRoom?.id !== room.id || state.incomingShare !== share) return;
    if (state.pendingAttachment || document.querySelector("#message-input").value) {
      showNotice("chat-error", "Önce mevcut mesaj taslağını veya ekini tamamla ya da kaldır.");
      return;
    }
    if (share.file) setAttachment(share.file, share.kind);
    const input = document.querySelector("#message-input");
    input.value = share.text;
    updateMessageDraft(input);
    try {
      await clearIncomingShare();
    } catch (error) {
      showNotice("chat-error", `Paylaşılan içerik hazır ancak cihazdan temizlenemedi: ${displayError(error)}`);
      return;
    }
    showToast("Paylaşım hazır. Göndermek için gönder düğmesine bas.");
  } finally {
    state.sharePreparing = false;
  }
}

async function searchUsers(query) {
  const term = usernameValue(query);
  const results = document.querySelector("#search-results");
  const searchSequence = ++state.searchSequence;
  results.replaceChildren();
  if (term.length < 2) return;

  const { data, error } = await state.client.rpc("search_users", { p_query: term });
  if (searchSequence !== state.searchSequence) return;
  if (error) throw error;
  if (!data.length) {
    const empty = document.createElement("p");
    empty.className = "search-empty";
    empty.textContent = "Bu kullanıcı adıyla kimse bulunamadı.";
    results.append(empty);
    return;
  }
  data.forEach((person) => {
    const button = document.createElement("button");
    button.className = "search-person";
    button.type = "button";
    button.setAttribute("role", "listitem");
    button.append(createAvatar(person.username, "avatar search-avatar", person));
    const copy = document.createElement("span");
    copy.className = "search-person-copy";
    const name = document.createElement("strong");
    name.textContent = person.username;
    copy.append(name);
    const action = document.createElement("span");
    action.className = "search-person-action";
    action.textContent = state.groupMode
      ? (state.selectedUsers.has(person.user_id) ? "✓" : "+")
      : "↗";
    button.append(copy, action);
    button.addEventListener("click", () => {
      if (state.groupMode) toggleSelectedUser(person);
      else startDirectChat(person.user_id).catch((error) => showNotice("home-error", displayError(error)));
    });
    results.append(button);
  });
}

function toggleSelectedUser(person) {
  if (state.selectedUsers.has(person.user_id)) state.selectedUsers.delete(person.user_id);
  else state.selectedUsers.set(person.user_id, person);
  renderSelectedUsers();
  searchUsers(document.querySelector("#user-search").value).catch((error) => {
    showNotice("home-error", displayError(error));
  });
}

function renderSelectedUsers() {
  const container = document.querySelector("#group-selected");
  container.replaceChildren();
  state.selectedUsers.forEach((person) => {
    const chip = document.createElement("span");
    chip.className = "selected-chip";
    chip.textContent = person.username;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", `${person.username} kişisini gruptan çıkar`);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      state.selectedUsers.delete(person.user_id);
      renderSelectedUsers();
      searchUsers(document.querySelector("#user-search").value).catch((error) => {
        showNotice("home-error", displayError(error));
      });
    });
    chip.append(remove);
    container.append(chip);
  });
}

async function startDirectChat(userId) {
  clearNotice("home-error");
  const { data, error } = await state.client.rpc("create_direct_chat", { p_user_id: userId });
  if (error) {
    showNotice("home-error", displayError(error));
    return;
  }
  const room = normalizeRpcRow(data);
  if (!room || !room.room_id) {
    showNotice("home-error", "Sohbet açılamadı. Lütfen tekrar deneyin.");
    return;
  }
  const { data: roomData, error: roomError } = await state.client
    .from("rooms")
    .select("id, chat_type, name, invite_code, created_at")
    .eq("id", room.room_id)
    .single();
  if (roomError) {
    showNotice("home-error", displayError(roomError));
    return;
  }
  await loadConversations();
  await openRoom(roomData);
  document.querySelector("#user-search").value = "";
  document.querySelector("#search-results").replaceChildren();
  document.querySelector("#clear-search").hidden = true;
}

async function createGroup(name) {
  const userIds = Array.from(state.selectedUsers.keys());
  if (!userIds.length) throw new Error("Grup oluşturmak için en az bir arkadaş seçin.");
  const { data, error } = await state.client.rpc("create_group_chat", {
    p_name: name.trim(),
    p_user_ids: userIds
  });
  if (error) throw error;
  const room = normalizeRpcRow(data);
  if (!room || !room.room_id) throw new Error("Grup oluşturuldu ancak oda bilgisi alınamadı.");
  const { data: roomData, error: roomError } = await state.client
    .from("rooms")
    .select("id, chat_type, name, invite_code, created_at")
    .eq("id", room.room_id)
    .single();
  if (roomError) throw roomError;
  state.selectedUsers.clear();
  state.groupMode = false;
  document.querySelector("#group-builder").hidden = true;
  document.querySelector("#group-form").reset();
  document.querySelector("#user-search").value = "";
  document.querySelector("#search-results").replaceChildren();
  document.querySelector("#clear-search").hidden = true;
  await loadConversations();
  await openRoom(roomData);
  showToast("Grubunuz hazır. Sohbete hoş geldiniz!");
}

async function joinGroup(inviteCode) {
  const { data, error } = await state.client.rpc("join_room", {
    p_invite_code: inviteCode.trim().toLowerCase()
  });
  if (error) throw error;
  const room = normalizeRpcRow(data);
  if (!room || !room.room_id) throw new Error("Bu davet koduyla bir grup bulunamadı.");
  const { data: roomData, error: roomError } = await state.client
    .from("rooms")
    .select("id, chat_type, name, invite_code, created_at")
    .eq("id", room.room_id)
    .single();
  if (roomError) throw roomError;
  document.querySelector("#join-code-form").reset();
  document.querySelector("#join-code-form").hidden = true;
  await loadConversations();
  await openRoom(roomData);
  showToast("Gruba katıldın.");
}

function formatTime(value) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(date);
  }
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(date);
}

function formatMessageTime(value) {
  return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function addReadReceipt(receipt) {
  if (!state.reads.has(receipt.message_id)) state.reads.set(receipt.message_id, new Set());
  state.reads.get(receipt.message_id).add(receipt.user_id);
}

function isReadByAll(message) {
  const recipients = Array.from(state.members.entries())
    .filter(([id, member]) => id !== message.sender_id
      && new Date(member.joined_at) <= new Date(message.created_at));
  const readers = state.reads.get(message.id);
  return recipients.length > 0 && recipients.every(([id]) => readers?.has(id));
}

function updateReadIndicators() {
  document.querySelectorAll(".message[data-message-id]").forEach((element) => {
    const message = state.messages.find((item) => item.id === element.dataset.messageId);
    const indicator = element.querySelector(".read-indicator");
    if (indicator && message) indicator.hidden = !isReadByAll(message);
  });
}

async function flushReadReceipts(roomId) {
  if (state.currentRoom?.id !== roomId || document.visibilityState !== "visible" || views.home.hidden) return;
  const ids = Array.from(state.pendingReads);
  state.pendingReads.clear();
  if (!ids.length) return;
  const { error } = await state.client.rpc("mark_messages_read", {
    p_room_id: roomId,
    p_message_ids: ids
  });
  if (error) {
    if (state.currentRoom?.id === roomId && state.user) {
      showNotice("chat-error", `Okundu bilgisi gönderilemedi: ${displayError(error)}`);
      ids.forEach((id) => state.pendingReads.add(id));
    }
    return;
  }
  if (state.currentRoom?.id === roomId) {
    ids.forEach((id) => addReadReceipt({ message_id: id, user_id: state.user.id }));
  }
}

function queueReadReceipt(messageId) {
  if (!state.currentRoom || document.visibilityState !== "visible" || views.home.hidden
      || state.reads.get(messageId)?.has(state.user.id)) return;
  state.pendingReads.add(messageId);
  window.clearTimeout(state.readTimer);
  const roomId = state.currentRoom.id;
  state.readTimer = window.setTimeout(() => {
    flushReadReceipts(roomId).catch((error) => showNotice("chat-error", displayError(error)));
  }, 200);
}

function observeVisibleMessages() {
  if (state.messageObserver) state.messageObserver.disconnect();
  if (!state.currentRoom || document.visibilityState !== "visible" || views.home.hidden) return;
  state.messageObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) queueReadReceipt(entry.target.dataset.messageId);
    });
  }, { root: document.querySelector("#messages"), threshold: 0.01 });
  document.querySelectorAll(".message.incoming[data-message-id]").forEach((element) => {
    state.messageObserver.observe(element);
  });
}

function updateTypingIndicator() {
  const now = Date.now();
  for (const [userId, expiresAt] of state.typingUsers) {
    if (expiresAt <= now) state.typingUsers.delete(userId);
  }
  const indicator = document.querySelector("#typing-indicator");
  const names = Array.from(state.typingUsers.keys())
    .map((userId) => state.members.get(userId)?.display_name || "Birisi");
  indicator.hidden = names.length === 0;
  indicator.textContent = names.length === 1 ? `${names[0]} yazıyor…` : `${names.length} kişi yazıyor…`;
  window.clearTimeout(state.typingExpiryTimer);
  if (names.length) {
    const nextExpiry = Math.min(...state.typingUsers.values());
    state.typingExpiryTimer = window.setTimeout(updateTypingIndicator, Math.max(0, nextExpiry - now));
  }
}

function sendTypingState(roomId, typing) {
  state.typingRequests = state.typingRequests.then(async () => {
    const { error } = await state.client.rpc("set_room_typing", {
      p_room_id: roomId,
      p_typing: typing
    });
    if (error) throw error;
  }).catch((error) => {
    if (state.currentRoom?.id === roomId) {
      showNotice("chat-error", `Yazıyor bilgisi gönderilemedi: ${displayError(error)}`);
    } else {
      console.error("Yazıyor bilgisi gönderilemedi:", error);
    }
  });
}

function stopTyping() {
  window.clearTimeout(state.typingStopTimer);
  if (state.typingActiveRoom) sendTypingState(state.typingActiveRoom, false);
  state.typingActiveRoom = null;
  state.lastTypingSent = 0;
}

function noteTyping() {
  if (!state.currentRoom || document.visibilityState !== "visible") return;
  if (!document.querySelector("#message-input").value.trim()) {
    stopTyping();
    return;
  }
  const roomId = state.currentRoom.id;
  const now = Date.now();
  if (state.typingActiveRoom !== roomId || now - state.lastTypingSent >= 1500) {
    state.typingActiveRoom = roomId;
    state.lastTypingSent = now;
    sendTypingState(roomId, true);
  }
  window.clearTimeout(state.typingStopTimer);
  state.typingStopTimer = window.setTimeout(stopTyping, 2500);
}

function clearAttachment() {
  if (state.pendingAttachment?.previewUrl) URL.revokeObjectURL(state.pendingAttachment.previewUrl);
  state.pendingAttachment = null;
  document.querySelector("#attachment-content").replaceChildren();
  document.querySelector("#attachment-preview").hidden = true;
  document.querySelector("#edit-photo").hidden = true;
  document.querySelector("#photo-input").value = "";
  document.querySelector("#camera-input").value = "";
  document.querySelector("#video-input").value = "";
  scheduleDeferredUpdate();
}

function setAttachment(blob, kind, replace = false) {
  const mime = blob.type.split(";")[0].toLowerCase();
  const allowed = kind === "image" ? IMAGE_TYPES : kind === "video" ? VIDEO_TYPES : AUDIO_TYPES;
  if (!allowed.has(mime)) throw new Error("Bu dosya türü desteklenmiyor.");
  const maxBytes = kind === "video" ? MAX_VIDEO_BYTES : MAX_MEDIA_BYTES;
  if (!blob.size) throw new Error("Dosya boş olamaz.");
  if (blob.size > maxBytes) {
    if (kind === "video") throw new Error("Video 50 MB boyutunu geçemez.");
    throw new Error("Dosya boş olamaz veya 10 MB boyutunu geçemez.");
  }
  if (state.pendingAttachment && !replace) throw new Error("Yeni dosya eklemeden önce mevcut eki kaldırın.");
  const previewUrl = URL.createObjectURL(blob);
  if (state.pendingAttachment?.previewUrl) URL.revokeObjectURL(state.pendingAttachment.previewUrl);
  state.pendingAttachment = { blob, kind, mime, previewUrl };
  const preview = document.createElement(kind === "image" ? "img" : kind === "video" ? "video" : "audio");
  preview.src = previewUrl;
  if (kind === "image") preview.alt = "Gönderilecek fotoğraf";
  else if (kind === "video") {
    preview.controls = true;
    preview.playsInline = true;
    preview.preload = "metadata";
    preview.setAttribute("aria-label", "Gönderilecek video");
  }
  else {
    preview.controls = true;
    preview.setAttribute("aria-label", "Gönderilecek ses kaydı");
  }
  document.querySelector("#attachment-content").replaceChildren(preview);
  document.querySelector("#attachment-preview").hidden = false;
  document.querySelector("#edit-photo").hidden = kind !== "image";
}

function drawPhotoOperation(context, operation) {
  if (operation.emoji) {
    context.font = `${operation.size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(operation.emoji, operation.x, operation.y);
    return;
  }
  context.strokeStyle = operation.color;
  context.lineWidth = operation.width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(operation.points[0].x, operation.points[0].y);
  if (operation.points.length === 1) {
    context.lineTo(operation.points[0].x + 0.01, operation.points[0].y);
  } else {
    operation.points.slice(1).forEach((point) => context.lineTo(point.x, point.y));
  }
  context.stroke();
}

function redrawPhotoEditor(editor) {
  const canvas = document.querySelector("#photo-editor-canvas");
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(editor.image, 0, 0, canvas.width, canvas.height);
  editor.operations.forEach((operation) => drawPhotoOperation(context, operation));
  document.querySelector("#photo-editor-undo").disabled = !editor.operations.length;
}

function photoEditorPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(canvas.width, (event.clientX - rect.left) * canvas.width / rect.width)),
    y: Math.max(0, Math.min(canvas.height, (event.clientY - rect.top) * canvas.height / rect.height))
  };
}

async function openPhotoEditor() {
  const attachment = state.pendingAttachment;
  if (!state.currentRoom || state.isSending || attachment?.kind !== "image") return;
  const editor = {
    attachment, roomId: state.currentRoom.id, image: new Image(),
    operations: [], color: "#ff4265", emoji: null, pointerId: null, ready: false, saving: false
  };
  state.photoEditor = editor;
  const dialog = document.querySelector("#photo-editor");
  const canvas = document.querySelector("#photo-editor-canvas");
  document.querySelector("#photo-editor-save").disabled = true;
  document.querySelector("#photo-editor-undo").disabled = true;
  document.querySelector("#photo-editor-custom-emoji").value = "";
  document.querySelector("#photo-editor-hint").textContent = attachment.mime === "image/gif"
    ? "GIF düzenlenirse yalnızca ilk kare gönderilir. Bir renk seçip çiz."
    : "Bir renk seçip fotoğrafın üzerine çiz.";
  document.querySelectorAll(".photo-colors button").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.color === editor.color));
  });
  clearNotice("photo-editor-error");
  dialog.showModal();
  try {
    await new Promise((resolve, reject) => {
      editor.image.onload = resolve;
      editor.image.onerror = () => reject(new Error("Fotoğraf açılamadı."));
      editor.image.src = attachment.previewUrl;
    });
    if (state.photoEditor !== editor || !dialog.open || state.pendingAttachment !== attachment) return;
    const scale = Math.min(1, 2048 / Math.max(editor.image.naturalWidth, editor.image.naturalHeight));
    canvas.width = Math.max(1, Math.round(editor.image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(editor.image.naturalHeight * scale));
    if (!canvas.getContext("2d")) throw new Error("Fotoğraf düzenleme bu tarayıcıda desteklenmiyor.");
    redrawPhotoEditor(editor);
    editor.ready = true;
    document.querySelector("#photo-editor-save").disabled = false;
  } catch (error) {
    if (state.photoEditor === editor && dialog.open) {
      showNotice("photo-editor-error", `Fotoğraf düzenlenemedi: ${displayError(error)}`);
    }
  }
}

function selectPhotoEmoji(emoji) {
  const editor = state.photoEditor;
  if (!editor || editor.saving) return;
  if (!isSingleEmoji(emoji)) {
    showNotice("photo-editor-error", "Lütfen klavyeden tek bir emoji seçin.");
    return;
  }
  clearNotice("photo-editor-error");
  editor.emoji = emoji;
  const input = document.querySelector("#photo-editor-custom-emoji");
  if (document.activeElement === input) input.blur();
  document.querySelectorAll(".photo-colors button").forEach((button) => button.setAttribute("aria-pressed", "false"));
  document.querySelector("#photo-editor-hint").textContent = `${emoji} eklemek için fotoğrafa dokun. Çizmek için bir renk seç.`;
}

document.querySelector("#edit-photo").addEventListener("click", openPhotoEditor);
document.querySelector("#photo-editor-cancel").addEventListener("click", () => {
  if (!state.photoEditor?.saving) document.querySelector("#photo-editor").close();
});
document.querySelector("#photo-editor").addEventListener("cancel", (event) => {
  if (state.photoEditor?.saving) event.preventDefault();
});
document.querySelector("#photo-editor").addEventListener("close", () => {
  state.photoEditor = null;
  const canvas = document.querySelector("#photo-editor-canvas");
  canvas.width = 1;
  canvas.height = 1;
});
document.querySelectorAll(".photo-colors button").forEach((button) => {
  button.addEventListener("click", () => {
    if (!state.photoEditor || state.photoEditor.saving) return;
    state.photoEditor.color = button.dataset.color;
    state.photoEditor.emoji = null;
    document.querySelectorAll(".photo-colors button").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    document.querySelector("#photo-editor-hint").textContent = "Fotoğrafın üzerine çiz.";
    clearNotice("photo-editor-error");
  });
});
document.querySelectorAll(".photo-emojis button").forEach((button) => {
  button.addEventListener("click", () => selectPhotoEmoji(button.dataset.emoji));
});
document.querySelector("#photo-editor-use-emoji").addEventListener("click", () => {
  selectPhotoEmoji(document.querySelector("#photo-editor-custom-emoji").value.trim());
});
document.querySelector("#photo-editor-undo").addEventListener("click", () => {
  const editor = state.photoEditor;
  if (!editor?.ready || editor.saving || editor.pointerId !== null) return;
  editor.operations.pop();
  redrawPhotoEditor(editor);
});
document.querySelector("#photo-editor-canvas").addEventListener("pointerdown", (event) => {
  const editor = state.photoEditor;
  if (!editor?.ready || editor.saving || editor.pointerId !== null || event.button !== 0) return;
  event.preventDefault();
  const canvas = event.currentTarget;
  const point = photoEditorPoint(event, canvas);
  const size = Math.min(canvas.width, canvas.height);
  if (editor.emoji) {
    editor.operations.push({ ...point, emoji: editor.emoji, size: Math.max(20, size * 0.15) });
    drawPhotoOperation(canvas.getContext("2d"), editor.operations[editor.operations.length - 1]);
  } else {
    const operation = { color: editor.color, width: Math.max(2, size * 0.012), points: [point] };
    editor.operations.push(operation);
    editor.pointerId = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    drawPhotoOperation(canvas.getContext("2d"), operation);
  }
  document.querySelector("#photo-editor-undo").disabled = false;
});
document.querySelector("#photo-editor-canvas").addEventListener("pointermove", (event) => {
  const editor = state.photoEditor;
  if (!editor || editor.pointerId !== event.pointerId) return;
  event.preventDefault();
  const canvas = event.currentTarget;
  const operation = editor.operations[editor.operations.length - 1];
  const point = photoEditorPoint(event, canvas);
  const previous = operation.points[operation.points.length - 1];
  operation.points.push(point);
  drawPhotoOperation(canvas.getContext("2d"), { ...operation, points: [previous, point] });
});
function finishPhotoStroke(event) {
  const editor = state.photoEditor;
  if (editor && editor.pointerId === event.pointerId) editor.pointerId = null;
}
document.querySelector("#photo-editor-canvas").addEventListener("pointerup", finishPhotoStroke);
document.querySelector("#photo-editor-canvas").addEventListener("pointercancel", finishPhotoStroke);
document.querySelector("#photo-editor-canvas").addEventListener("lostpointercapture", finishPhotoStroke);
document.querySelector("#photo-editor-save").addEventListener("click", async () => {
  const editor = state.photoEditor;
  if (!editor?.ready || editor.saving || editor.pointerId !== null) return;
  if (!editor.operations.length) {
    document.querySelector("#photo-editor").close();
    return;
  }
  editor.saving = true;
  document.querySelector("#photo-editor-save").disabled = true;
  document.querySelector("#photo-editor-cancel").disabled = true;
  clearNotice("photo-editor-error");
  try {
    const canvas = document.querySelector("#photo-editor-canvas");
    const mime = editor.attachment.mime === "image/jpeg" ? "image/jpeg" : "image/png";
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.9));
    if (!blob) throw new Error("Fotoğraf kaydedilemedi.");
    if (state.photoEditor !== editor || state.pendingAttachment !== editor.attachment
        || state.currentRoom?.id !== editor.roomId) throw new Error("Sohbet veya fotoğraf değişti.");
    setAttachment(blob, "image", true);
    document.querySelector("#photo-editor").close();
  } catch (error) {
    showNotice("photo-editor-error", `Fotoğraf kaydedilemedi: ${displayError(error)}`);
  } finally {
    editor.saving = false;
    document.querySelector("#photo-editor-save").disabled = false;
    document.querySelector("#photo-editor-cancel").disabled = false;
  }
});

function cancelRecording() {
  state.recordingGeneration += 1;
  state.recordingPending = false;
  window.clearInterval(state.recordingTimer);
  if (state.recorder && state.recorder.state !== "inactive") state.recorder.stop();
  if (state.recordingStream) state.recordingStream.getTracks().forEach((track) => track.stop());
  state.recorder = null;
  state.recordingStream = null;
  document.querySelector("#recording-status").hidden = true;
  const button = document.querySelector("#record-button");
  button.classList.remove("recording");
  button.setAttribute("aria-label", "Ses kaydı başlat");
  button.title = "Ses kaydı başlat";
  scheduleDeferredUpdate();
}

function prepareRoomChange() {
  if (state.isSending || state.editSaving || state.photoEditor?.saving) {
    showNotice("chat-error", "İşlem devam ediyor; lütfen bitmesini bekleyin.");
    return false;
  }
  if ((state.pendingAttachment || state.recorder || state.recordingStream || state.recordingPending)
      && !window.confirm("Gönderilmemiş ek veya ses kaydı silinecek. Devam edilsin mi?")) {
    return false;
  }
  if (state.playingAudio) state.playingAudio.pause();
  if (document.querySelector("#edit-message-dialog").open) document.querySelector("#edit-message-dialog").close();
  if (document.querySelector("#photo-editor").open) document.querySelector("#photo-editor").close();
  clearReplyTarget();
  closeReactionPicker();
  cancelRecording();
  clearAttachment();
  return true;
}

async function startRecording() {
  if (!state.currentRoom || state.isSending) return;
  if (state.pendingAttachment) throw new Error("Ses kaydı başlamadan önce mevcut eki kaldırın.");
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new Error("Bu tarayıcı ses kaydını desteklemiyor. Uygulamayı HTTPS üzerinden Chrome ile açın.");
  }
  const supportedType = ["audio/webm", "audio/ogg", "audio/mp4"]
    .find((type) => MediaRecorder.isTypeSupported(type));
  if (!supportedType) throw new Error("Bu telefonda desteklenen bir ses kayıt biçimi bulunamadı.");

  const generation = ++state.recordingGeneration;
  const roomId = state.currentRoom.id;
  state.recordingPending = true;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } finally {
    if (state.recordingGeneration === generation) state.recordingPending = false;
  }
  if (state.recordingGeneration !== generation || state.currentRoom?.id !== roomId) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }
  let recorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType: supportedType, audioBitsPerSecond: 64000 });
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    throw error;
  }
  const chunks = [];
  let totalBytes = 0;
  let recordingError = null;
  state.recordingStream = stream;
  state.recorder = recorder;
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size) {
      chunks.push(event.data);
      totalBytes += event.data.size;
      if (totalBytes > MAX_MEDIA_BYTES && recorder.state !== "inactive") {
        recordingError = "Ses kaydı 10 MB sınırını aştı.";
        recorder.stop();
      }
    }
  });
  recorder.addEventListener("error", () => {
    recordingError = "Ses kaydı sırasında bir hata oluştu.";
  });
  recorder.addEventListener("stop", () => {
    stream.getTracks().forEach((track) => track.stop());
    if (state.recordingGeneration !== generation) return;
    window.clearInterval(state.recordingTimer);
    state.recorder = null;
    state.recordingStream = null;
    document.querySelector("#recording-status").hidden = true;
    const button = document.querySelector("#record-button");
    button.classList.remove("recording");
    button.setAttribute("aria-label", "Ses kaydı başlat");
    button.title = "Ses kaydı başlat";
    if (recordingError) {
      showNotice("chat-error", recordingError);
      return;
    }
    try {
      setAttachment(new Blob(chunks, { type: recorder.mimeType || supportedType }), "audio");
    } catch (error) {
      showNotice("chat-error", displayError(error));
    }
  });
  try {
    recorder.start(1000);
  } catch (error) {
    cancelRecording();
    throw error;
  }
  const startedAt = Date.now();
  const button = document.querySelector("#record-button");
  button.classList.add("recording");
  button.setAttribute("aria-label", "Ses kaydını bitir");
  button.title = "Ses kaydını bitir";
  document.querySelector("#recording-time").textContent = "00:00";
  document.querySelector("#recording-status").hidden = false;
  state.recordingTimer = window.setInterval(() => {
    const elapsed = Math.floor((Date.now() - startedAt) / 1000);
    document.querySelector("#recording-time").textContent = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
    if (elapsed >= MAX_RECORDING_SECONDS && recorder.state !== "inactive") recorder.stop();
  }, 1000);
}

async function getMediaUrl(path, refresh = false) {
  const cached = state.mediaUrls.get(path);
  if (!refresh && cached && cached.expiresAt > Date.now()) return cached.url;
  const { data, error } = await state.client.storage.from(MEDIA_BUCKET).createSignedUrl(path, 600);
  if (error) throw error;
  if (!data?.signedUrl) throw new Error("Dosya bağlantısı alınamadı.");
  state.mediaUrls.set(path, { url: data.signedUrl, expiresAt: Date.now() + 8 * 60 * 1000 });
  return data.signedUrl;
}

let photoZoom = 1;

function setPhotoZoom(value) {
  photoZoom = Math.min(3, Math.max(1, value));
  const image = document.querySelector("#photo-viewer-image");
  image.classList.toggle("zoomed", photoZoom > 1);
  image.style.width = photoZoom > 1 ? `${photoZoom * 100}%` : "";
  document.querySelector("#photo-zoom-out").disabled = photoZoom === 1;
  document.querySelector("#photo-zoom-in").disabled = photoZoom === 3;
}

document.querySelector("#photo-zoom-in").addEventListener("click", () => setPhotoZoom(photoZoom + 0.5));
document.querySelector("#photo-zoom-out").addEventListener("click", () => setPhotoZoom(photoZoom - 0.5));
document.querySelector("#photo-close").addEventListener("click", () => document.querySelector("#photo-viewer").close());
document.querySelector("#photo-viewer").addEventListener("close", () => {
  document.querySelector("#photo-viewer-image").removeAttribute("src");
});
document.querySelector("#photo-viewer-image").addEventListener("error", () => {
  document.querySelector("#photo-viewer-error").hidden = false;
});

async function saveMediaToGallery(message) {
  if (!message || !["image", "video"].includes(message.message_kind) || !message.attachment_path) {
    throw new Error("Kaydedilecek fotoğraf veya video bulunamadı.");
  }
  const url = await getMediaUrl(message.attachment_path);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Dosya indirilemedi (HTTP ${response.status}).`);
  const blob = await response.blob();
  if (!blob.size) throw new Error("İndirilen dosya boş.");
  const mime = (message.attachment_mime || blob.type || "application/octet-stream").split(";")[0].toLowerCase();
  const extension = ({
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/3gpp": "3gp"
  })[mime];
  if (!extension) throw new Error("Bu medya türü cihaza kaydedilemiyor.");
  const objectUrl = URL.createObjectURL(blob);
  const download = document.createElement("a");
  download.href = objectUrl;
  download.download = `yanyana-${message.message_kind}-${Date.now()}.${extension}`;
  download.hidden = true;
  document.body.append(download);
  download.click();
  download.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

document.querySelector("#save-media-button").addEventListener("click", async () => {
  const button = document.querySelector("#save-media-button");
  const message = state.mediaActionMessage;
  button.disabled = true;
  try {
    await saveMediaToGallery(message);
    document.querySelector("#media-actions-dialog").close();
    showToast("Dosya cihaza indirildi. Galeride görünmesi cihazınıza bağlıdır.");
  } catch (error) {
    document.querySelector("#media-actions-error").textContent = `Dosya kaydedilemedi: ${displayError(error)}`;
    document.querySelector("#media-actions-error").hidden = false;
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#media-actions-dialog").addEventListener("close", () => {
  state.mediaActionMessage = null;
  document.querySelector("#media-actions-error").hidden = true;
});
document.querySelector("#media-actions-dialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

function addMediaToBubble(bubble, message) {
  const status = document.createElement("span");
  status.className = "media-error";
  status.textContent = "Dosya yükleniyor…";
  bubble.append(status);
  const isImage = message.message_kind === "image";
  const isVideo = message.message_kind === "video";
  const media = document.createElement(isImage ? "img" : isVideo ? "video" : "audio");
  media.className = "message-media";
  if (isImage || isVideo) {
    media.draggable = false;
    media.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      state.mediaActionMessage = message;
      document.querySelector("#media-actions-error").hidden = true;
      document.querySelector("#media-actions-dialog").showModal();
    });
  }
  let content = media;
  if (isImage) {
    media.alt = "Sohbette paylaşılan fotoğraf";
    media.loading = "lazy";
    const openPhoto = document.createElement("button");
    openPhoto.type = "button";
    openPhoto.className = "message-photo";
    openPhoto.setAttribute("aria-label", "Fotoğrafı büyüt");
    openPhoto.append(media);
    openPhoto.addEventListener("click", async () => {
      try {
        const url = await getMediaUrl(message.attachment_path);
        document.querySelector("#photo-viewer-error").hidden = true;
        document.querySelector("#photo-viewer-image").src = url;
        setPhotoZoom(1);
        document.querySelector("#photo-viewer").showModal();
      } catch (error) {
        status.hidden = false;
        status.textContent = `Fotoğraf açılamadı: ${displayError(error)}`;
      }
    });
    content = openPhoto;
  } else if (isVideo) {
    media.controls = true;
    media.playsInline = true;
    media.preload = "metadata";
  } else {
    media.preload = "metadata";
    media.hidden = true;
    const player = document.createElement("button");
    player.type = "button";
    player.className = "voice-message";
    player.setAttribute("aria-label", "Ses kaydını oynat");
    const icon = document.createElement("span");
    icon.className = "voice-message-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "▶";
    const label = document.createElement("span");
    label.className = "voice-message-label";
    label.textContent = "Ses kaydı";
    const time = document.createElement("span");
    time.className = "voice-message-time";
    time.textContent = "0:00";
    player.append(icon, label, time, media);
    player.addEventListener("click", async () => {
      try {
        if (media.paused) await media.play();
        else media.pause();
      } catch (error) {
        status.hidden = false;
        status.textContent = `Ses kaydı oynatılamadı: ${displayError(error)}`;
      }
    });
    media.addEventListener("play", () => {
      if (state.playingAudio && state.playingAudio !== media) state.playingAudio.pause();
      state.playingAudio = media;
      status.hidden = true;
      icon.textContent = "❚❚";
      player.setAttribute("aria-label", "Ses kaydını duraklat");
    });
    media.addEventListener("pause", () => {
      if (state.playingAudio === media) state.playingAudio = null;
      icon.textContent = "▶";
      player.setAttribute("aria-label", "Ses kaydını oynat");
    });
    media.addEventListener("timeupdate", () => {
      const seconds = Math.floor(media.currentTime);
      time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    });
    content = player;
  }
  let retried = false;
  const load = async (refresh) => {
    try {
      media.src = await getMediaUrl(message.attachment_path, refresh);
      status.hidden = true;
      if (!content.isConnected && bubble.isConnected) bubble.insertBefore(content, status);
    } catch (error) {
      status.hidden = false;
      status.textContent = `Dosya yüklenemedi: ${displayError(error)}`;
    }
  };
  media.addEventListener("error", () => {
    if (!retried) {
      retried = true;
      load(true);
    } else {
      status.hidden = false;
      status.textContent = "Dosya açılamadı. Sohbeti yeniden açıp tekrar deneyin.";
    }
  });
  load(false);
}

function messageSummary(message) {
  if (!message) return "Mesaj bulunamadı";
  return message.body || (message.message_kind === "image" ? "Fotoğraf" : message.message_kind === "video" ? "Video" : "Ses kaydı");
}

function messageAuthor(message) {
  return message.sender_id === state.user.id
    ? "Sen"
    : (state.members.get(message.sender_id)?.display_name || "Katılımcı");
}

function findReplyMessage(id) {
  return state.messages.find((message) => message.id === id) || state.replyMessages.get(id);
}

function updateReplyQuote(quote, id) {
  const message = findReplyMessage(id);
  const author = document.createElement("strong");
  author.textContent = message ? messageAuthor(message) : "Yanıtlanan mesaj";
  const text = document.createElement("span");
  text.textContent = messageSummary(message);
  quote.replaceChildren(author, text);
}

async function loadReplyMessages(roomId, messages) {
  const ids = [...new Set(messages.map((message) => message.reply_to_id).filter(
    (id) => id && !findReplyMessage(id) && !state.replyMessages.has(id)
  ))];
  if (!ids.length) return;
  const { data, error } = await state.client.from("messages")
    .select("id, sender_id, body, message_kind").eq("room_id", roomId).in("id", ids);
  if (state.currentRoom?.id !== roomId) return;
  if (error) {
    showNotice("chat-error", `Yanıtlanan mesajlar alınamadı: ${displayError(error)}`);
    return;
  }
  ids.forEach((id) => state.replyMessages.set(id, null));
  data.forEach((message) => state.replyMessages.set(message.id, state.pendingMessageUpdates.get(message.id) || message));
  document.querySelectorAll("#messages .reply-quote").forEach((quote) => {
    if (ids.includes(quote.dataset.replyId)) updateReplyQuote(quote, quote.dataset.replyId);
  });
}

function clearReplyTarget() {
  state.replyTarget = null;
  document.querySelector("#reply-preview").hidden = true;
  scheduleDeferredUpdate();
}

function selectReply(message) {
  if (state.isSending) {
    showNotice("chat-error", "Mesaj gönderiliyor; lütfen bitmesini bekleyin.");
    return;
  }
  state.replyTarget = message;
  document.querySelector("#reply-preview-author").textContent = messageAuthor(message);
  document.querySelector("#reply-preview-text").textContent = messageSummary(message);
  document.querySelector("#reply-preview").hidden = false;
  document.querySelector("#message-input").focus({ preventScroll: true });
}

function addReplyGesture(bubble, message) {
  let start = null;
  bubble.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) {
      start = null;
      return;
    }
    start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  bubble.addEventListener("touchcancel", () => { start = null; }, { passive: true });
  bubble.addEventListener("touchend", (event) => {
    if (!start || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      bubble.dataset.replySwipedAt = String(Date.now());
      selectReply(message);
    }
  }, { passive: true });
}

function startMessageEdit(message) {
  if (!state.currentRoom || message.sender_id !== state.user.id || state.editSaving) return;
  state.editTarget = {
    id: message.id, roomId: state.currentRoom.id, body: message.body,
    editedAt: message.edited_at || null
  };
  document.querySelector("#edit-message-input").value = message.body;
  clearNotice("edit-message-error");
  document.querySelector("#edit-message-dialog").showModal();
  document.querySelector("#edit-message-input").focus();
}

function setMessageBody(body, text) {
  const emojiOnly = /^(?=[\s\S]*[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3])(?:\s|(?:\p{Regional_Indicator}{2}|[#*0-9]\ufe0f?\u20e3|\p{Extended_Pictographic}[\ufe0e\ufe0f]?\p{Emoji_Modifier}?(?:\u200d\p{Extended_Pictographic}[\ufe0e\ufe0f]?\p{Emoji_Modifier}?)*)(?:[\u{e0020}-\u{e007e}]*\u{e007f})?)+$/u.test(text);
  body.className = `message-body${emojiOnly ? " emoji-only" : ""}`;
  body.textContent = text;
}

function applyMessageUpdate(update) {
  if (state.currentRoom?.id !== update.room_id) return;
  const message = state.messages.find((item) => item.id === update.id);
  if (message?.edited_at && update.edited_at
      && Date.parse(message.edited_at) > Date.parse(update.edited_at)) return;
  if (message) Object.assign(message, update);
  else {
    const pending = state.pendingMessageUpdates.get(update.id);
    if (pending?.edited_at && update.edited_at
        && Date.parse(pending.edited_at) > Date.parse(update.edited_at)) return;
    state.pendingMessageUpdates.set(update.id, update);
  }
  if (state.replyMessages.has(update.id)) state.replyMessages.set(update.id, update);
  document.querySelectorAll("#messages .message").forEach((element) => {
    if (element.dataset.messageId !== update.id) return;
    const body = element.querySelector(".message-body");
    setMessageBody(body, update.body);
    body.hidden = update.attachment_path && (
      (update.message_kind === "audio" && update.body === "Ses kaydı")
      || (update.message_kind === "video" && update.body === "Video")
    );
    element.querySelector(".edited-label").hidden = !update.edited_at;
  });
  document.querySelectorAll("#messages .reply-quote").forEach((quote) => {
    if (quote.dataset.replyId === update.id) updateReplyQuote(quote, update.id);
  });
  if (state.replyTarget?.id === update.id) {
    state.replyTarget = message || update;
    document.querySelector("#reply-preview-text").textContent = messageSummary(state.replyTarget);
  }
  if (state.messageSearchQuery && state.messageSearchMatches.some((item) => item.id === update.id)) {
    scheduleMessageSearch();
  }
}

document.querySelector("#edit-message-close").addEventListener("click", () => {
  if (!state.editSaving) document.querySelector("#edit-message-dialog").close();
});
document.querySelector("#edit-message-cancel").addEventListener("click", () => {
  if (!state.editSaving) document.querySelector("#edit-message-dialog").close();
});
document.querySelector("#edit-message-dialog").addEventListener("cancel", (event) => {
  if (state.editSaving) event.preventDefault();
});
document.querySelector("#edit-message-dialog").addEventListener("close", () => {
  state.editTarget = null;
});
document.querySelector("#edit-message-save").addEventListener("click", async () => {
  const target = state.editTarget;
  if (!target || state.editSaving || state.currentRoom?.id !== target.roomId) return;
  const input = document.querySelector("#edit-message-input");
  const body = input.value.trim();
  if (!body) {
    showNotice("edit-message-error", "Mesaj boş olamaz.");
    return;
  }
  if (body === target.body) {
    document.querySelector("#edit-message-dialog").close();
    return;
  }
  clearNotice("edit-message-error");
  state.editSaving = true;
  input.disabled = true;
  document.querySelector("#edit-message-save").disabled = true;
  document.querySelector("#edit-message-close").disabled = true;
  document.querySelector("#edit-message-cancel").disabled = true;
  try {
    const { data, error } = await state.client.rpc("edit_message", {
      p_room_id: target.roomId, p_message_id: target.id, p_body: body,
      p_original_body: target.body, p_expected_edited_at: target.editedAt
    });
    if (error) throw error;
    if (!data?.id || !data.edited_at) throw new Error("Düzenlenen mesaj alınamadı.");
    applyMessageUpdate(data);
    document.querySelector("#edit-message-dialog").close();
  } catch (error) {
    const message = displayError(error);
    showNotice("edit-message-error", message.includes("changed since editing started")
      ? "Mesaj başka bir cihazda değiştirildi. Kapatıp tekrar düzenleyin."
      : `Mesaj kaydedilemedi: ${message}`);
  } finally {
    state.editSaving = false;
    input.disabled = false;
    document.querySelector("#edit-message-save").disabled = false;
    document.querySelector("#edit-message-close").disabled = false;
    document.querySelector("#edit-message-cancel").disabled = false;
    scheduleDeferredUpdate();
  }
});

function applyReaction(reaction) {
  let users = state.reactions.get(reaction.message_id);
  if (!users) {
    users = new Map();
    state.reactions.set(reaction.message_id, users);
  }
  if (reaction.emoji) users.set(reaction.user_id, reaction.emoji);
  else users.delete(reaction.user_id);
}

function renderReactions(container, messageId) {
  const grouped = new Map();
  const users = state.reactions.get(messageId) || new Map();
  users.forEach((emoji, userId) => {
    const group = grouped.get(emoji) || { count: 0, mine: false };
    group.count += 1;
    if (userId === state.user.id) group.mine = true;
    grouped.set(emoji, group);
  });
  container.replaceChildren();
  grouped.forEach((group, emoji) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `reaction-badge${group.mine ? " mine" : ""}`;
    button.textContent = `${emoji} ${group.count}`;
    button.setAttribute("aria-label", `${emoji} tepkisi, ${group.count} kişi`);
    button.addEventListener("click", () => setReaction(messageId, emoji));
    container.append(button);
  });
}

function updateReactionDisplay(messageId) {
  document.querySelectorAll("#messages .message").forEach((wrapper) => {
    if (wrapper.dataset.messageId === messageId) {
      renderReactions(wrapper.querySelector(".reaction-badges"), messageId);
    }
  });
}

async function loadReactions(roomId) {
  const token = ++state.reactionLoadToken;
  const version = state.reactionVersion;
  const pageSize = 1000;
  const changed = new Set();
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await state.client.from("message_reactions")
      .select("message_id, user_id, emoji").eq("room_id", roomId)
      .order("message_id").order("user_id").range(offset, offset + pageSize - 1);
    if (state.currentRoom?.id !== roomId || state.reactionLoadToken !== token) return;
    if (error) {
      showNotice("chat-error", `Emoji tepkileri alınamadı: ${displayError(error)}`);
      return;
    }
    data.forEach((reaction) => {
      const key = `${reaction.message_id}:${reaction.user_id}`;
      if ((state.reactionVersions.get(key) || 0) <= version) {
        applyReaction(reaction);
        changed.add(reaction.message_id);
      }
    });
    if (data.length < pageSize) break;
  }
  changed.forEach(updateReactionDisplay);
}

function closeReactionPicker() {
  state.reactionTargetId = null;
  document.querySelector("#reaction-picker").hidden = true;
  document.querySelector("#custom-reaction").value = "";
}

let selectedChatEmojiCategory = "faces";

function renderChatEmojiPicker(category = selectedChatEmojiCategory) {
  const selected = CHAT_EMOJI_CATEGORIES.find((item) => item.id === category);
  if (!selected) throw new Error("Emoji kategorisi bulunamadı.");
  selectedChatEmojiCategory = selected.id;
  document.querySelectorAll("[data-emoji-category]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.emojiCategory === selected.id));
  });
  const grid = document.querySelector("#chat-emoji-grid");
  grid.replaceChildren();
  selected.emojis.forEach(([emoji, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chat-emoji-option";
    button.textContent = emoji;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.addEventListener("click", () => insertChatEmoji(emoji));
    grid.append(button);
  });
}

function closeChatEmojiPicker() {
  document.querySelector("#chat-emoji-picker").hidden = true;
  document.querySelector("#chat-emoji-button").setAttribute("aria-expanded", "false");
}

function openChatEmojiPicker() {
  if (!state.currentRoom || state.isSending) return;
  closeReactionPicker();
  renderChatEmojiPicker();
  document.querySelector("#chat-emoji-picker").hidden = false;
  document.querySelector("#chat-emoji-button").setAttribute("aria-expanded", "true");
}

function insertChatEmoji(emoji) {
  const input = document.querySelector("#message-input");
  const start = Number.isInteger(input.selectionStart) ? input.selectionStart : input.value.length;
  const end = Number.isInteger(input.selectionEnd) ? input.selectionEnd : start;
  input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
  const caret = start + emoji.length;
  if (typeof input.setSelectionRange === "function") input.setSelectionRange(caret, caret);
  updateMessageDraft(input);
  input.focus({ preventScroll: true });
  closeChatEmojiPicker();
}

function openReactionPicker(messageId) {
  closeChatEmojiPicker();
  state.reactionTargetId = messageId;
  document.querySelector("#custom-reaction").value = "";
  document.querySelector("#reaction-picker").hidden = false;
}

function isSingleEmoji(value) {
  if (!value || Array.from(value).length > 64) return false;
  if (!/[\p{Extended_Pictographic}\p{Regional_Indicator}]|[#*0-9]\uFE0F?\u20E3/u.test(value)) return false;
  if (Intl.Segmenter && Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)).length !== 1) return false;
  return true;
}

async function setReaction(messageId, emoji) {
  if (!state.currentRoom || state.reactionPending.has(messageId)) return;
  const roomId = state.currentRoom.id;
  const userId = state.user.id;
  const previous = state.reactions.get(messageId)?.get(userId);
  const next = previous === emoji ? null : emoji;
  const key = `${messageId}:${userId}`;
  const version = state.reactionVersion;
  state.reactionPending.add(messageId);
  try {
    const { error } = await state.client.rpc("set_message_reaction", {
      p_room_id: roomId, p_message_id: messageId, p_emoji: next
    });
    if (error) throw error;
    if (state.currentRoom?.id !== roomId) return;
    if ((state.reactionVersions.get(key) || 0) <= version) {
      state.reactionVersion += 1;
      state.reactionVersions.set(key, state.reactionVersion);
      applyReaction({ message_id: messageId, user_id: userId, emoji: next });
      updateReactionDisplay(messageId);
    }
    if (state.reactionTargetId === messageId) closeReactionPicker();
  } catch (error) {
    showNotice("chat-error", `Emoji tepkisi kaydedilemedi: ${displayError(error)}`);
  } finally {
    state.reactionPending.delete(messageId);
  }
}

function buildMessageElement(message) {
  const wrapper = document.createElement("article");
  wrapper.className = `message${message.sender_id === state.user.id ? " mine" : " incoming"}`;
  wrapper.dataset.messageId = message.id;
  if (state.currentRoom?.chat_type === "group" && message.sender_id !== state.user.id) {
    const author = document.createElement("div");
    author.className = "message-author";
    author.dataset.userId = message.sender_id;
    const member = state.members.get(message.sender_id);
    const username = member?.display_name || "Katılımcı";
    author.append(createAvatar(username, "avatar message-avatar", member));
    const label = document.createElement("span");
    label.textContent = username;
    author.append(label);
    wrapper.append(author);
  }
  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  if (message.reply_to_id) {
    const quote = document.createElement("div");
    quote.className = "reply-quote";
    quote.dataset.replyId = message.reply_to_id;
    updateReplyQuote(quote, message.reply_to_id);
    bubble.append(quote);
  }
  addReplyGesture(bubble, message);
  if (message.sender_id === state.user.id) {
    bubble.addEventListener("click", (event) => {
      if (event.target.closest("button, audio, video, a") || Date.now() - Number(bubble.dataset.replySwipedAt || 0) < 700) return;
      startMessageEdit(message);
    });
  }
  if (["image", "video", "audio"].includes(message.message_kind) && message.attachment_path) {
    addMediaToBubble(bubble, message);
  }
  const body = document.createElement("span");
  setMessageBody(body, message.body);
  body.hidden = message.attachment_path && (
    (message.message_kind === "audio" && message.body === "Ses kaydı")
    || (message.message_kind === "video" && message.body === "Video")
  );
  bubble.append(body);
  const time = document.createElement("time");
  time.className = "message-time";
  time.dateTime = message.created_at;
  const edited = document.createElement("span");
  edited.className = "edited-label";
  edited.textContent = "Düzenlendi · ";
  edited.hidden = !message.edited_at;
  const clock = document.createElement("span");
  clock.textContent = formatMessageTime(message.created_at);
  time.append(edited, clock);
  const tools = document.createElement("div");
  tools.className = "message-tools";
  const replyButton = document.createElement("button");
  replyButton.type = "button";
  replyButton.className = "message-action";
  replyButton.textContent = "↩";
  replyButton.setAttribute("aria-label", "Mesajı yanıtla");
  replyButton.addEventListener("click", () => selectReply(message));
  const reactionButton = document.createElement("button");
  reactionButton.type = "button";
  reactionButton.className = "message-action";
  reactionButton.textContent = "☺+";
  reactionButton.setAttribute("aria-label", "Emoji tepkisi ekle");
  reactionButton.addEventListener("click", () => openReactionPicker(message.id));
  const badges = document.createElement("div");
  badges.className = "reaction-badges";
  renderReactions(badges, message.id);
  tools.append(replyButton, reactionButton, badges);
  if (message.sender_id === state.user.id) {
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "message-action";
    editButton.textContent = "Düzenle";
    editButton.setAttribute("aria-label", "Mesajı düzenle");
    editButton.addEventListener("click", () => startMessageEdit(message));
    tools.append(editButton);
  }
  wrapper.append(bubble, tools, time);
  if (message.sender_id === state.user.id) {
    const indicator = document.createElement("span");
    indicator.className = "read-indicator";
    indicator.textContent = " ✓✓";
    indicator.setAttribute("aria-label", "Okundu");
    indicator.title = "Okundu";
    indicator.hidden = !isReadByAll(message);
    time.append(indicator);
  }
  return wrapper;
}

function escapeMessageSearchTerm(term) {
  return term.replace(/[\\%_]/g, "\\$&");
}

async function fetchMessageSearchMatches(roomId, term) {
  const pageSize = 500;
  const pattern = `%${escapeMessageSearchTerm(term)}%`;
  const matches = [];
  let offset = 0;
  let total = null;
  while (true) {
    const selection = offset === 0 ? { count: "exact" } : undefined;
    const { data, error, count } = await state.client.from("messages")
      .select("id, room_id, sender_id, body, created_at, message_kind, attachment_path, attachment_mime, reply_to_id, edited_at", selection)
      .eq("room_id", roomId)
      .ilike("body", pattern)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("Mesaj arama sonucu geçersiz.");
    if (typeof count === "number") total = count;
    matches.push(...data);
    offset += data.length;
    if (!data.length || (total !== null && offset >= total) || data.length < pageSize) break;
  }
  return matches;
}

function updateMessageSearchCount(message) {
  const count = document.querySelector("#message-search-count");
  const previous = document.querySelector("#message-search-prev");
  const next = document.querySelector("#message-search-next");
  const total = state.messageSearchMatches.length;
  count.textContent = message || (total
    ? `${state.messageSearchIndex + 1} / ${total} sonuç`
    : state.messageSearchQuery ? "0 sonuç" : "Kelime yaz");
  previous.disabled = total < 2 || state.messageSearchIndex <= 0;
  next.disabled = total < 2 || state.messageSearchIndex < 0 || state.messageSearchIndex >= total - 1;
}

function clearMessageSearchHighlights() {
  document.querySelectorAll("#messages .message-search-current").forEach((element) => {
    element.classList.remove("message-search-current");
  });
  document.querySelectorAll("#messages .message-body").forEach((body) => {
    body.textContent = body.textContent;
  });
}

function applyMessageSearchHighlights() {
  if (!state.messageSearchQuery || !state.messageSearchMatches.length) return;
  clearMessageSearchHighlights();
  const matchingIds = new Set(state.messageSearchMatches.map((message) => message.id));
  const needle = state.messageSearchQuery.toLocaleLowerCase("tr");
  document.querySelectorAll("#messages .message").forEach((element) => {
    if (!matchingIds.has(element.dataset.messageId)) return;
    const body = element.querySelector(".message-body");
    if (!body) return;
    const text = body.textContent || "";
    const searchableText = text.toLocaleLowerCase("tr");
    const parts = [];
    let cursor = 0;
    let matchIndex = searchableText.indexOf(needle);
    while (matchIndex !== -1) {
      parts.push(document.createTextNode(text.slice(cursor, matchIndex)));
      const mark = document.createElement("mark");
      mark.className = "message-search-hit";
      mark.textContent = text.slice(matchIndex, matchIndex + needle.length);
      parts.push(mark);
      cursor = matchIndex + needle.length;
      matchIndex = searchableText.indexOf(needle, cursor);
    }
    if (!parts.length) return;
    parts.push(document.createTextNode(text.slice(cursor)));
    body.replaceChildren(...parts);
  });
}

function navigateToMessageSearchResult(index) {
  const message = state.messageSearchMatches[index];
  if (!message || state.currentRoom?.id !== state.messageSearchRoomId) return;
  state.messageSearchIndex = index;
  if (!state.messages.some((item) => item.id === message.id)) {
    state.messages.push(message);
    state.messages.sort((left, right) => {
      const dateOrder = Date.parse(left.created_at) - Date.parse(right.created_at);
      return dateOrder || String(left.id).localeCompare(String(right.id));
    });
    renderMessages();
  } else {
    applyMessageSearchHighlights();
  }
  document.querySelectorAll("#messages .message-search-current").forEach((element) => {
    element.classList.remove("message-search-current");
  });
  let target = null;
  document.querySelectorAll("#messages .message").forEach((element) => {
    if (element.dataset.messageId === message.id) target = element;
  });
  if (target) {
    target.classList.add("message-search-current");
    target.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  updateMessageSearchCount();
}

async function searchMessages(query) {
  const term = String(query || "").trim();
  const roomId = state.currentRoom?.id;
  const request = ++state.messageSearchSequence;
  state.messageSearchQuery = term;
  state.messageSearchMatches = [];
  state.messageSearchIndex = -1;
  state.messageSearchRoomId = roomId;
  clearMessageSearchHighlights();
  if (!term || !roomId) {
    updateMessageSearchCount();
    return;
  }
  updateMessageSearchCount("Aranıyor…");
  try {
    const matches = await fetchMessageSearchMatches(roomId, term);
    if (request !== state.messageSearchSequence || state.currentRoom?.id !== roomId) return;
    state.messageSearchMatches = matches;
    if (matches.length) navigateToMessageSearchResult(0);
    else updateMessageSearchCount();
  } catch (error) {
    if (request !== state.messageSearchSequence || state.currentRoom?.id !== roomId) return;
    updateMessageSearchCount("Arama başarısız");
    showNotice("chat-error", `Mesajlar aranamadı: ${displayError(error)}`);
  }
}

function scheduleMessageSearch() {
  window.clearTimeout(state.messageSearchTimer);
  const input = document.querySelector("#message-search-input");
  const term = input.value.trim();
  state.messageSearchSequence += 1;
  state.messageSearchQuery = term;
  state.messageSearchMatches = [];
  state.messageSearchIndex = -1;
  state.messageSearchRoomId = state.currentRoom?.id || null;
  clearMessageSearchHighlights();
  updateMessageSearchCount(term ? "Aranıyor…" : undefined);
  state.messageSearchTimer = window.setTimeout(() => {
    searchMessages(input.value);
  }, 250);
}

function closeMessageSearch() {
  window.clearTimeout(state.messageSearchTimer);
  state.messageSearchSequence += 1;
  state.messageSearchQuery = "";
  state.messageSearchMatches = [];
  state.messageSearchIndex = -1;
  state.messageSearchRoomId = null;
  document.querySelector("#message-search-bar").hidden = true;
  document.querySelector("#message-search-button").setAttribute("aria-expanded", "false");
  document.querySelector("#message-search-input").value = "";
  clearMessageSearchHighlights();
  updateMessageSearchCount();
}

function toggleMessageSearch() {
  if (!state.currentRoom) return;
  const bar = document.querySelector("#message-search-bar");
  if (!bar.hidden) {
    closeMessageSearch();
    return;
  }
  bar.hidden = false;
  document.querySelector("#message-search-button").setAttribute("aria-expanded", "true");
  document.querySelector("#message-search-input").focus();
}

function renderMessages() {
  const container = document.querySelector("#messages");
  if (state.playingAudio) state.playingAudio.pause();
  if (state.messageObserver) state.messageObserver.disconnect();
  container.replaceChildren();
  if (!state.messages.length) {
    const empty = document.createElement("div");
    empty.className = "chat-first-message";
    empty.innerHTML = '<span class="first-message-icon" aria-hidden="true">✦</span><strong>Sohbet başladı!</strong><span>Güzel bir mesajla merhaba de.</span>';
    container.append(empty);
    return;
  }
  state.messages.forEach((message) => container.append(buildMessageElement(message)));
  container.scrollTop = container.scrollHeight;
  observeVisibleMessages();
  applyMessageSearchHighlights();
}

function appendNewMessage(message) {
  const container = document.querySelector("#messages");
  const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
  container.querySelector(".chat-first-message")?.remove();
  const element = buildMessageElement(message);
  container.append(element);
  if (nearBottom || message.sender_id === state.user.id) container.scrollTop = container.scrollHeight;
  if (message.sender_id !== state.user.id && state.messageObserver) state.messageObserver.observe(element);
  else if (message.sender_id !== state.user.id) observeVisibleMessages();
  if (state.messageSearchQuery) scheduleMessageSearch();
}

async function openRoom(room) {
  if (state.currentRoom?.id !== room.id && !prepareRoomChange()) return;
  clearNotice("chat-error");
  closeMessageSearch();
  closeChatEmojiPicker();
  stopTyping();
  window.clearTimeout(state.readTimer);
  if (state.messageObserver) state.messageObserver.disconnect();
  state.currentRoom = room;
  loadRoomAppearance(room.id);
  state.messages = [];
  state.pendingMessageUpdates.clear();
  state.members = new Map();
  state.replyMessages = new Map();
  state.reactions = new Map();
  state.reactionVersions = new Map();
  state.reactionVersion = 0;
  state.reactionLoadToken += 1;
  state.reads = new Map();
  state.pendingReads.clear();
  state.typingUsers.clear();
  updateTypingIndicator();
  document.querySelector("#chat-empty").hidden = true;
  document.querySelector("#chat-active").hidden = false;
  document.querySelector("#chat-active").classList.add("is-open");
  document.querySelector("#home-view").classList.add("chat-selected");
  document.querySelector("#share-invite").hidden = room.chat_type !== "group";
  document.querySelector("#messages").replaceChildren();

  const { data: members, error: membersError } = await state.client
    .from("room_members")
    .select("user_id, display_name, avatar_preset, avatar_path, joined_at")
    .eq("room_id", room.id);
  if (state.currentRoom?.id !== room.id) return;
  if (membersError) {
    showNotice("chat-error", displayError(membersError));
    return;
  }
  members.forEach((member) => state.members.set(member.user_id, member));
  const others = members.filter((member) => member.user_id !== state.user.id);
  const title = room.chat_type === "group"
    ? (room.name || "Grup sohbeti")
    : (others[0]?.display_name || "Özel sohbet");
  document.querySelector("#chat-name").textContent = title;
  setAvatarContent(
    document.querySelector("#chat-avatar"),
    title,
    room.chat_type === "direct" ? others[0] : null
  );
  document.querySelector("#chat-subtitle").textContent = room.chat_type === "group"
    ? `${members.length} kişi`
    : (others.length ? "Özel sohbet" : "Sohbet");
  const { data: messages, error: messagesError } = await state.client
    .from("messages")
    .select("id, sender_id, body, created_at, message_kind, attachment_path, attachment_mime, reply_to_id, edited_at")
    .eq("room_id", room.id)
    .order("created_at", { ascending: false })
    .limit(500);
  if (state.currentRoom?.id !== room.id) return;
  if (messagesError) {
    showNotice("chat-error", displayError(messagesError));
    return;
  }
  const mergedMessages = new Map(
    [...messages, ...state.messages].map((message) => [message.id, message])
  );
  state.messages = Array.from(mergedMessages.values())
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const pendingUpdates = Array.from(state.pendingMessageUpdates.values());
  state.pendingMessageUpdates.clear();
  pendingUpdates.forEach(applyMessageUpdate);
  await loadReplyMessages(room.id, state.messages);
  if (state.currentRoom?.id !== room.id) return;
  renderMessages();
  await loadReactions(room.id);
  if (state.currentRoom?.id !== room.id) return;
  await loadReadReceipts(room.id);
  if (state.currentRoom?.id !== room.id) return;
  try {
    await loadConversations();
  } catch (loadError) {
    showNotice("home-error", displayError(loadError));
  }
}

async function loadReadReceipts(roomId) {
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await state.client
      .from("message_reads")
      .select("message_id, user_id")
      .eq("room_id", roomId)
      .order("message_id")
      .order("user_id")
      .range(offset, offset + pageSize - 1);
    if (state.currentRoom?.id !== roomId) return;
    if (error) {
      showNotice("chat-error", `Okundu bilgileri alınamadı: ${displayError(error)}`);
      return;
    }
    data.forEach(addReadReceipt);
    if (data.length < pageSize) break;
  }
  updateReadIndicators();
}

async function sendMessage(body, attachment, replyToId = null) {
  const roomId = state.currentRoom.id;
  const userId = state.user.id;
  const message = {
    room_id: roomId,
    sender_id: userId,
    body: body || (attachment?.kind === "image" ? "Fotoğraf" : attachment?.kind === "video" ? "Video" : "Ses kaydı")
  };
  if (replyToId) message.reply_to_id = replyToId;
  if (attachment) {
    const path = `${roomId}/${userId}/${crypto.randomUUID()}`;
    const { error: uploadError } = await state.client.storage.from(MEDIA_BUCKET)
      .upload(path, attachment.blob, { contentType: attachment.mime, upsert: false });
    if (uploadError) throw uploadError;
    message.message_kind = attachment.kind;
    message.attachment_path = path;
    message.attachment_mime = attachment.mime;
  }
  const { error } = await state.client.from("messages").insert(message);
  if (error) {
    if (attachment) {
      throw new Error(`Mesaj gönderilemedi; yüklenen dosya depolamada kalmış olabilir. ${displayError(error)}`);
    }
    throw error;
  }
}

function updateInboxConnectionNotice() {
  for (const id of ["home-connection", "chat-connection"]) {
    const notice = document.querySelector(`#${id}`);
    notice.hidden = !state.inboxDisconnected;
    notice.textContent = state.inboxDisconnected ? "Canlı bağlantı kesildi. Yeniden bağlanılıyor…" : "";
  }
}

async function refreshOpenRoomMessages(roomId, userId, sequence) {
  const { data, error } = await state.client.from("messages")
    .select("id, room_id, sender_id, body, created_at, message_kind, attachment_path, attachment_mime, reply_to_id, edited_at")
    .eq("room_id", roomId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (state.user?.id !== userId || state.currentRoom?.id !== roomId
      || sequence !== state.inboxSyncSequence) return;
  if (error) throw error;

  const newMessages = [];
  let edited = false;
  for (const message of data) {
    const existing = state.messages.find((item) => item.id === message.id);
    if (!existing) {
      const pending = state.pendingMessageUpdates.get(message.id);
      if (pending && (!message.edited_at || Date.parse(pending.edited_at) >= Date.parse(message.edited_at))) {
        Object.assign(message, pending);
      }
      state.pendingMessageUpdates.delete(message.id);
      state.messages.push(message);
      newMessages.push(message);
    } else if (message.edited_at && (!existing.edited_at
        || Date.parse(message.edited_at) > Date.parse(existing.edited_at))) {
      applyMessageUpdate(message);
      edited = true;
    }
  }
  if (!newMessages.length) {
    if (edited && state.messageSearchQuery) scheduleMessageSearch();
    return;
  }
  state.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const container = document.querySelector("#messages");
  const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
  const previousScrollTop = container.scrollTop;
  const newIds = new Set(newMessages.map((message) => message.id));
  const tail = state.messages.slice(-newMessages.length);
  if (tail.every((message) => newIds.has(message.id))) {
    tail.forEach(appendNewMessage);
  } else {
    renderMessages();
    if (!atBottom) container.scrollTop = previousScrollTop;
  }
  if (state.messageSearchQuery) scheduleMessageSearch();
  await loadReplyMessages(roomId, newMessages);
}

function refreshInboxData() {
  if (!state.user || !state.client || views.home.hidden || document.visibilityState !== "visible") return;
  const userId = state.user.id;
  const roomId = state.currentRoom?.id;
  const sequence = ++state.inboxSyncSequence;
  loadConversations().then(() => {
    const notice = document.querySelector("#home-error");
    if (state.user?.id === userId && sequence === state.inboxSyncSequence
        && notice.textContent.startsWith("Sohbetler yenilenemedi:")) clearNotice("home-error");
  }).catch((error) => {
    if (state.user?.id === userId && sequence === state.inboxSyncSequence) {
      showNotice("home-error", `Sohbetler yenilenemedi: ${displayError(error)}`);
    }
  });
  if (roomId) {
    refreshOpenRoomMessages(roomId, userId, sequence).then(() => {
      const notice = document.querySelector("#chat-error");
      if (state.user?.id === userId && state.currentRoom?.id === roomId
          && sequence === state.inboxSyncSequence
          && notice.textContent.startsWith("Mesajlar yenilenemedi:")) clearNotice("chat-error");
    }).catch((error) => {
      if (state.user?.id === userId && state.currentRoom?.id === roomId
          && sequence === state.inboxSyncSequence) {
        showNotice("chat-error", `Mesajlar yenilenemedi: ${displayError(error)}`);
      }
    });
    loadReadReceipts(roomId).catch((error) => {
      if (state.currentRoom?.id === roomId) showNotice("chat-error", displayError(error));
    });
    loadReactions(roomId).catch((error) => {
      if (state.currentRoom?.id === roomId) showNotice("chat-error", displayError(error));
    });
  }
}

function subscribeToInbox() {
  if (state.inboxSubscription) state.client.removeChannel(state.inboxSubscription);
  const channel = state.client.channel(`inbox-${state.user.id}`);
  state.inboxSubscription = channel;
  let subscribed = false;
  channel
    .on("postgres_changes", {
      event: "UPDATE",
      schema: "public",
      table: "messages"
    }, (payload) => {
      if (state.currentRoom?.id === payload.new.room_id) applyMessageUpdate(payload.new);
      loadConversations().catch((error) => showNotice("home-error", displayError(error)));
    })
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "messages"
    }, (payload) => {
      if (state.currentRoom?.id === payload.new.room_id) {
        if (!state.messages.some((item) => item.id === payload.new.id)) {
          state.messages.push(payload.new);
          state.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
          if (state.messages[state.messages.length - 1].id === payload.new.id) appendNewMessage(payload.new);
          else renderMessages();
          loadReplyMessages(payload.new.room_id, [payload.new]).catch((error) => {
            showNotice("chat-error", `Yanıtlanan mesaj alınamadı: ${displayError(error)}`);
          });
        }
      } else {
        loadConversations().catch((error) => showNotice("home-error", displayError(error)));
      }
    })
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "message_reactions"
    }, (payload) => {
      const reaction = payload.new;
      if (!reaction || state.currentRoom?.id !== reaction.room_id) return;
      const key = `${reaction.message_id}:${reaction.user_id}`;
      state.reactionVersion += 1;
      state.reactionVersions.set(key, state.reactionVersion);
      applyReaction(reaction);
      updateReactionDisplay(reaction.message_id);
    })
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "message_reads"
    }, (payload) => {
      if (state.currentRoom?.id !== payload.new.room_id) return;
      addReadReceipt(payload.new);
      updateReadIndicators();
    })
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "room_typing"
    }, (payload) => {
      const typing = payload.new;
      if (!typing || state.currentRoom?.id !== typing.room_id || typing.user_id === state.user.id) return;
      if (typing.typing_at) state.typingUsers.set(typing.user_id, Date.now() + 5000);
      else state.typingUsers.delete(typing.user_id);
      updateTypingIndicator();
    })
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "room_members"
    }, (payload) => {
      const member = payload.new;
      if (!member || state.currentRoom?.id !== member.room_id) return;
      state.members.set(member.user_id, member);
      const others = [...state.members.values()].filter((item) => item.user_id !== state.user.id);
      if (state.currentRoom.chat_type === "direct") {
        const other = others[0];
        const title = other?.display_name || "Özel sohbet";
        document.querySelector("#chat-name").textContent = title;
        setAvatarContent(document.querySelector("#chat-avatar"), title, other);
      } else {
        document.querySelectorAll(".message-author").forEach((author) => {
          if (author.dataset.userId !== member.user_id) return;
          const label = member.display_name || "Katılımcı";
          setAvatarContent(author.children[0], label, member);
          author.children[1].textContent = label;
        });
      }
      updateTypingIndicator();
      updateReadIndicators();
      loadConversations().catch((error) => showNotice("home-error", displayError(error)));
    })
    .subscribe((status) => {
      if (state.inboxSubscription !== channel || !state.user) return;
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        state.inboxDisconnected = true;
        updateInboxConnectionNotice();
        if (status === "CLOSED") {
          window.setTimeout(() => {
            if (state.inboxSubscription !== channel || !state.user || !state.inboxDisconnected) return;
            state.inboxSubscription = null;
            subscribeToInbox();
          }, 3000);
        }
      } else if (status === "SUBSCRIBED") {
        const reconnecting = subscribed || state.inboxDisconnected;
        subscribed = true;
        state.inboxDisconnected = false;
        updateInboxConnectionNotice();
        if (reconnecting) refreshInboxData();
        if (!reconnecting && state.currentRoom && document.visibilityState === "visible") {
          loadReadReceipts(state.currentRoom.id).catch((error) => showNotice("chat-error", displayError(error)));
          loadReactions(state.currentRoom.id).catch((error) => showNotice("chat-error", displayError(error)));
        }
      }
    });
}

async function copyGroupInvite() {
  if (!state.currentRoom) return;
  try {
    await navigator.clipboard.writeText(state.currentRoom.invite_code);
    showToast("Davet kodu kopyalandı. Arkadaşına gönderebilirsin.");
  } catch (error) {
    showNotice("chat-error", `Davet kodu kopyalanamadı: ${state.currentRoom.invite_code}`);
  }
}

async function shareAppInvite() {
  if (window.location.protocol !== "https:") {
    showNotice("application-error", "Davet bağlantısı oluşturmak için uygulamayı önce HTTPS adresinde yayınlamalısın.");
    return;
  }
  const inviteUrl = new URL(window.location.href);
  inviteUrl.search = "";
  inviteUrl.hash = "";
  inviteUrl.searchParams.set("ref", state.profile.username);
  const shareData = {
    title: "Yanyana'da sohbete katıl",
    text: `${state.profile.username} seni Yanyana'da sohbete davet ediyor.`,
    url: inviteUrl.href
  };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
    } else {
      await navigator.clipboard.writeText(inviteUrl.href);
      showToast("Davet bağlantısı kopyalandı; arkadaşına gönderebilirsin.");
    }
  } catch (error) {
    if (error.name === "AbortError") return;
    try {
      await navigator.clipboard.writeText(inviteUrl.href);
      showToast("Davet bağlantısı kopyalandı; arkadaşına gönderebilirsin.");
    } catch {
      showNotice("application-error", "Davet bağlantısı kopyalanamadı. Sayfa adresini kopyalayıp gönderebilirsin.");
    }
  }
}

function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.querySelector("#login-form").hidden = !isLogin;
  document.querySelector("#signup-form").hidden = isLogin;
  document.querySelector("#login-tab").classList.toggle("active", isLogin);
  document.querySelector("#signup-tab").classList.toggle("active", !isLogin);
  document.querySelector("#login-tab").setAttribute("aria-selected", String(isLogin));
  document.querySelector("#signup-tab").setAttribute("aria-selected", String(!isLogin));
  clearNotice("auth-error");
  clearNotice("auth-notice");
}

document.querySelector("#setup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const url = document.querySelector("#project-url").value.trim().replace(/\/+$/, "");
  const key = document.querySelector("#anon-key").value.trim();
  clearNotice("setup-error");
  if (!isValidConfig(url, key)) {
    showNotice("setup-error", "Project URL veya publishable/anon key biçimini kontrol edin.");
    return;
  }
  const config = { url, key };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  setBusy(form, true, "Bağlanıyor…");
  try {
    await connectToSupabase(config);
  } catch (error) {
    state.client = null;
    showNotice("setup-error", displayError(error));
  } finally {
    setBusy(form, false);
  }
});

document.querySelector("#login-tab").addEventListener("click", () => switchAuthTab("login"));
document.querySelector("#signup-tab").addEventListener("click", () => switchAuthTab("signup"));

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  clearNotice("auth-error");
  clearNotice("auth-notice");
  setBusy(form, true, "Giriş yapılıyor…");
  try {
    const { data, error } = await state.client.auth.signInWithPassword({
      email: document.querySelector("#login-email").value.trim(),
      password: document.querySelector("#login-password").value
    });
    if (error) throw error;
    state.user = data.user;
    await enterApp();
  } catch (error) {
    showNotice("auth-error", displayError(error));
  } finally {
    setBusy(form, false);
  }
});

document.querySelector("#signup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const username = usernameValue(document.querySelector("#signup-username").value);
  const email = document.querySelector("#signup-email").value.trim().toLowerCase();
  clearNotice("auth-error");
  clearNotice("auth-notice");
  if (!USERNAME_PATTERN.test(username)) {
    showNotice("auth-error", "Kullanıcı adı 3–24 karakter olmalı; küçük harf, rakam ve alt çizgi kullanın.");
    return;
  }
  const referralUsername = usernameValue(new URL(window.location.href).searchParams.get("ref") || "");
  if (USERNAME_PATTERN.test(referralUsername)) {
    localStorage.setItem(REFERRAL_KEY, referralUsername);
  } else {
    localStorage.removeItem(REFERRAL_KEY);
  }
  localStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify({ email, username }));
  setBusy(form, true, "Hesap oluşturuluyor…");
  try {
    const emailRedirectUrl = new URL(window.location.href);
    emailRedirectUrl.search = "";
    emailRedirectUrl.hash = "";
    const { data, error } = await state.client.auth.signUp({
      email,
      password: document.querySelector("#signup-password").value,
      options: {
        data: { username },
        emailRedirectTo: emailRedirectUrl.href
      }
    });
    if (error) throw error;
    if (!data.session) {
      showNotice("auth-notice", "Hesabın oluşturuldu. E-postana gelen doğrulama bağlantısına tıkla, sonra giriş yap.");
      switchAuthTab("login");
      showNotice("auth-notice", "E-postanı doğruladıktan sonra giriş yap. Kullanıcı adın kayıt sırasında saklandı.", "success");
      return;
    }
    state.user = data.user;
    state.profile = await saveProfile(username);
    localStorage.removeItem(PENDING_PROFILE_KEY);
    await enterApp();
  } catch (error) {
    showNotice("auth-error", displayError(error));
  } finally {
    setBusy(form, false);
  }
});

document.querySelector("#profile-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const username = usernameValue(document.querySelector("#profile-username").value);
  clearNotice("profile-error");
  if (!USERNAME_PATTERN.test(username)) {
    showNotice("profile-error", "Kullanıcı adı 3–24 karakter olmalı; küçük harf, rakam ve alt çizgi kullanın.");
    return;
  }
  setBusy(form, true, "Kaydediliyor…");
  try {
    state.profile = await saveProfile(username);
    await enterApp();
  } catch (error) {
    showNotice("profile-error", displayError(error));
  } finally {
    setBusy(form, false);
  }
});

document.querySelector("#search-form").addEventListener("submit", (event) => event.preventDefault());
document.querySelector("#user-search").addEventListener("input", (event) => {
  const query = event.currentTarget.value;
  document.querySelector("#clear-search").hidden = !query;
  window.clearTimeout(state.searchTimer);
  state.searchTimer = window.setTimeout(() => {
    searchUsers(query).catch((error) => showNotice("home-error", displayError(error)));
  }, 250);
});

document.querySelector("#clear-search").addEventListener("click", () => {
  document.querySelector("#user-search").value = "";
  document.querySelector("#clear-search").hidden = true;
  document.querySelector("#search-results").replaceChildren();
  document.querySelector("#user-search").focus();
});

document.querySelector("#group-mode-button").addEventListener("click", () => {
  state.groupMode = !state.groupMode;
  state.selectedUsers.clear();
  document.querySelector("#group-builder").hidden = !state.groupMode;
  document.querySelector("#group-mode-button").classList.toggle("active", state.groupMode);
  document.querySelector("#group-name").value = "";
  renderSelectedUsers();
  if (state.groupMode) {
    document.querySelector("#user-search").placeholder = "Gruba eklemek için ara";
    document.querySelector("#user-search").focus();
  } else {
    document.querySelector("#user-search").placeholder = "Kullanıcı adı ara";
  }
  searchUsers(document.querySelector("#user-search").value).catch((error) => {
    showNotice("home-error", displayError(error));
  });
});

document.querySelector("#cancel-group").addEventListener("click", () => {
  state.groupMode = false;
  state.selectedUsers.clear();
  document.querySelector("#group-builder").hidden = true;
  document.querySelector("#group-mode-button").classList.remove("active");
  document.querySelector("#user-search").placeholder = "Kullanıcı adı ara";
  renderSelectedUsers();
  searchUsers(document.querySelector("#user-search").value).catch((error) => {
    showNotice("home-error", displayError(error));
  });
});

document.querySelector("#group-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  setBusy(form, true, "Grup oluşturuluyor…");
  try {
    await createGroup(document.querySelector("#group-name").value);
  } catch (error) {
    showNotice("home-error", displayError(error));
  } finally {
    setBusy(form, false);
  }
});

document.querySelector("#font-size").addEventListener("input", saveAppearance);
document.querySelector("#font-family").addEventListener("change", saveAppearance);

function refreshInstallStatus() {
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  document.querySelector("#install-status").textContent = standalone
    ? "Uygulama modunda kullanıyorsun."
    : "Google çubuğu görünüyorsa Chrome menüsünden «Uygulamayı yükle» seçeneğini kullan; ardından uygulamayı yeni simgesinden aç.";
  document.querySelector("#install-button").hidden = standalone || !window.yanyanaInstallPrompt;
}

window.addEventListener("yanyana-install-available", refreshInstallStatus);
window.addEventListener("appinstalled", () => {
  window.yanyanaInstallPrompt = null;
  refreshInstallStatus();
});
document.querySelector("#install-button").addEventListener("click", async () => {
  const prompt = window.yanyanaInstallPrompt;
  if (!prompt) return;
  try {
    await prompt.prompt();
    await prompt.userChoice;
    window.yanyanaInstallPrompt = null;
    refreshInstallStatus();
  } catch (error) {
    showNotice("application-error", `Uygulama yüklenemedi: ${displayError(error)}`);
  }
});
document.querySelector("#settings-button").addEventListener("click", () => {
  if (!state.profile || !state.user) return;
  setAvatarContent(document.querySelector("#settings-avatar"), state.profile.username, state.profile);
  document.querySelector("#settings-name").textContent = state.profile.username;
  document.querySelector("#settings-email").textContent = state.user.email || "E-posta bulunamadı";
  clearNotice("settings-error");
  clearNotice("avatar-error");
  clearNotice("application-error");
  updateAvatarControls();
  refreshInstallStatus();
  document.querySelector("#settings-dialog").showModal();
});
document.querySelectorAll("[data-avatar-preset]").forEach((button) => {
  button.addEventListener("click", () => chooseAvatarPreset(button.dataset.avatarPreset));
});
document.querySelector("#avatar-photo-input").addEventListener("change", async (event) => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  try {
    await uploadProfileAvatar(file);
  } catch (error) {
    showNotice("avatar-error", `Profil fotoğrafı yüklenemedi: ${displayError(error)}`);
  } finally {
    input.value = "";
  }
});
document.querySelector("#settings-close").addEventListener("click", () => {
  document.querySelector("#settings-dialog").close();
});
document.querySelector("#chat-settings-button").addEventListener("click", () => {
  if (!state.currentRoom) return;
  clearNotice("chat-settings-error");
  document.querySelector("#chat-settings-dialog").showModal();
});
document.querySelector("#chat-settings-close").addEventListener("click", () => {
  document.querySelector("#chat-settings-dialog").close();
});
document.querySelector("#chat-background").addEventListener("change", (event) => saveRoomColor("background", event.currentTarget.value));
document.querySelector("#sent-bubble-color").addEventListener("change", (event) => saveRoomColor("sent", event.currentTarget.value));
document.querySelector("#received-bubble-color").addEventListener("change", (event) => saveRoomColor("received", event.currentTarget.value));
document.querySelector("#reset-chat-colors").addEventListener("click", () => {
  if (!state.currentRoom) return;
  try {
    localStorage.removeItem(roomAppearanceKey(state.currentRoom.id));
    state.roomAppearance = {};
    applyRoomAppearance(state.roomAppearance);
    clearNotice("chat-settings-error");
  } catch (error) {
    showNotice("chat-settings-error", `Renkler sıfırlanamadı: ${displayError(error)}`);
  }
});

document.querySelector("#notification-button").addEventListener("click", async () => {
  const button = document.querySelector("#notification-button");
  const enabled = button.dataset.enabled === "true";
  button.disabled = true;
  clearNotice("application-error");
  try {
    if (enabled) await disableNotifications();
    else await enableNotifications();
    await refreshNotificationButton();
    showToast(enabled ? "Bildirimler kapatıldı." : "Bildirimler açıldı.");
  } catch (error) {
    showNotice("application-error", `Bildirim ayarı değiştirilemedi: ${displayError(error)}`);
    button.disabled = false;
  }
});

function openPhotoPicker(selector) {
  if (!state.currentRoom || state.isSending) return;
  clearNotice("chat-error");
  if (state.recorder || state.recordingStream || state.recordingPending) {
    showNotice("chat-error", "Önce ses kaydını bitirin veya iptal edin.");
    return;
  }
  if (state.pendingAttachment) {
    showNotice("chat-error", "Yeni dosya seçmeden önce mevcut eki kaldırın.");
    return;
  }
  const input = document.querySelector(selector);
  input.dataset.roomId = state.currentRoom.id;
  input.click();
}

function handleAttachmentSelection(event) {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  clearNotice("chat-error");
  if (input.dataset.roomId !== state.currentRoom?.id) {
    input.value = "";
    showNotice("chat-error", "Sohbet değiştiği için dosya eklenmedi. Lütfen yeniden seçin.");
    return;
  }
  try {
    const mime = file.type.split(";")[0].toLowerCase();
    setAttachment(file, VIDEO_TYPES.has(mime) ? "video" : "image");
  } catch (error) {
    input.value = "";
    showNotice("chat-error", displayError(error));
  }
}

document.querySelector("#photo-button").addEventListener("click", () => openPhotoPicker("#photo-input"));
document.querySelector("#camera-button").addEventListener("click", () => openPhotoPicker("#camera-input"));
document.querySelector("#video-button").addEventListener("click", () => openPhotoPicker("#video-input"));
document.querySelector("#photo-input").addEventListener("change", handleAttachmentSelection);
document.querySelector("#camera-input").addEventListener("change", handleAttachmentSelection);
document.querySelector("#video-input").addEventListener("change", handleAttachmentSelection);

document.querySelector("#cancel-reply").addEventListener("click", clearReplyTarget);
document.querySelector("#close-reaction-picker").addEventListener("click", closeReactionPicker);
document.querySelector("#chat-emoji-button").addEventListener("click", () => {
  if (document.querySelector("#chat-emoji-picker").hidden) openChatEmojiPicker();
  else closeChatEmojiPicker();
});
document.querySelector("#chat-emoji-close").addEventListener("click", closeChatEmojiPicker);
document.querySelectorAll("[data-emoji-category]").forEach((button) => {
  button.addEventListener("click", () => renderChatEmojiPicker(button.dataset.emojiCategory));
});
document.querySelectorAll(".reaction-options button").forEach((button) => {
  button.addEventListener("click", () => {
    if (state.reactionTargetId) setReaction(state.reactionTargetId, button.dataset.emoji);
  });
});
document.querySelector("#custom-reaction-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const emoji = document.querySelector("#custom-reaction").value.trim();
  if (!isSingleEmoji(emoji)) {
    showNotice("chat-error", "Lütfen klavyeden tek bir emoji seçin.");
    return;
  }
  if (state.reactionTargetId) setReaction(state.reactionTargetId, emoji);
});

document.querySelector("#remove-attachment").addEventListener("click", clearAttachment);
document.querySelector("#cancel-recording").addEventListener("click", cancelRecording);
document.querySelector("#record-button").addEventListener("click", async () => {
  clearNotice("chat-error");
  if (state.recordingPending) return;
  if (state.recorder && state.recorder.state !== "inactive") {
    state.recorder.stop();
    return;
  }
  try {
    await startRecording();
  } catch (error) {
    const message = error.name === "NotAllowedError"
      ? "Mikrofon izni verilmedi. Telefon ve tarayıcı ayarlarından mikrofon iznine izin verin."
      : `Ses kaydı başlatılamadı: ${displayError(error)}`;
    showNotice("chat-error", message);
  }
});

document.querySelector(".send-button").addEventListener("pointerdown", (event) => {
  if (document.activeElement === document.querySelector("#message-input")) event.preventDefault();
});

document.querySelector("#message-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const input = document.querySelector("#message-input");
  const body = input.value.trim();
  if (!state.currentRoom || state.isSending) return;
  if (state.recorder || state.recordingStream || state.recordingPending) {
    showNotice("chat-error", "Göndermeden önce ses kaydını bitirin.");
    return;
  }
  if (!body && !state.pendingAttachment) {
    showNotice("chat-error", "Bir mesaj yazın veya fotoğraf, video ya da ses kaydı ekleyin.");
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  const submittedText = input.value;
  const replyTarget = state.replyTarget;
  state.isSending = true;
  button.disabled = true;
  document.querySelector("#cancel-reply").disabled = true;
  document.querySelector("#photo-button").disabled = true;
  document.querySelector("#camera-button").disabled = true;
  document.querySelector("#video-button").disabled = true;
  document.querySelector("#record-button").disabled = true;
  document.querySelector("#chat-emoji-button").disabled = true;
  document.querySelector("#remove-attachment").disabled = true;
  document.querySelector("#edit-photo").disabled = true;
  clearNotice("chat-error");
  stopTyping();
  input.value = "";
  input.style.height = "auto";
  try {
    await sendMessage(body, state.pendingAttachment, replyTarget?.id);
    clearAttachment();
    if (state.replyTarget === replyTarget) clearReplyTarget();
  } catch (error) {
    input.value = [submittedText, input.value].filter(Boolean).join("\n");
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 130)}px`;
    showNotice("chat-error", displayError(error));
  } finally {
    state.isSending = false;
    button.disabled = false;
    document.querySelector("#cancel-reply").disabled = false;
    document.querySelector("#photo-button").disabled = false;
    document.querySelector("#camera-button").disabled = false;
    document.querySelector("#video-button").disabled = false;
    document.querySelector("#record-button").disabled = false;
    document.querySelector("#chat-emoji-button").disabled = false;
    document.querySelector("#remove-attachment").disabled = false;
    document.querySelector("#edit-photo").disabled = false;
    scheduleDeferredUpdate();
  }
});

function updateMessageDraft(input) {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 130)}px`;
  noteTyping();
  scheduleDeferredUpdate();
}

document.querySelector("#message-input").addEventListener("input", (event) => {
  updateMessageDraft(event.currentTarget);
});

document.querySelector("#message-input").addEventListener("blur", stopTyping);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.querySelector("#chat-emoji-picker").hidden) closeChatEmojiPicker();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    observeVisibleMessages();
    refreshInboxData();
    if (state.currentRoom && state.pendingReads.size) {
      flushReadReceipts(state.currentRoom.id).catch((error) => showNotice("chat-error", displayError(error)));
    }
    checkUpdatesOnResume();
  } else {
    stopTyping();
    if (state.recorder && state.recorder.state !== "inactive") {
      state.recorder.stop();
      showNotice("chat-error", "Uygulama arka plana geçtiği için ses kaydı durduruldu.");
    } else if (state.recordingPending) {
      cancelRecording();
      showNotice("chat-error", "Uygulama arka plana geçtiği için ses kaydı başlatılmadı.");
    }
    if (state.messageObserver) state.messageObserver.disconnect();
  }
});

window.addEventListener("online", () => {
  if (document.visibilityState === "visible") refreshInboxData();
});

document.querySelector("#join-by-code-button").addEventListener("click", () => {
  const form = document.querySelector("#join-code-form");
  form.hidden = !form.hidden;
  if (!form.hidden) document.querySelector("#invite-code").focus();
});

document.querySelector("#incoming-share-cancel").addEventListener("click", () => {
  clearIncomingShare().catch((error) => showNotice("home-error", `Paylaşım iptal edilemedi: ${displayError(error)}`));
});

document.querySelector("#join-code-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  setBusy(form, true, "Katılınıyor…");
  try {
    await joinGroup(document.querySelector("#invite-code").value);
  } catch (error) {
    showNotice("home-error", displayError(error));
  } finally {
    setBusy(form, false);
  }
});

document.querySelector("#back-to-list").addEventListener("click", () => {
  if (!prepareRoomChange()) return;
  closeMessageSearch();
  stopTyping();
  window.clearTimeout(state.readTimer);
  if (state.messageObserver) state.messageObserver.disconnect();
  state.pendingReads.clear();
  state.typingUsers.clear();
  updateTypingIndicator();
  document.querySelector("#chat-active").classList.remove("is-open");
  document.querySelector("#home-view").classList.remove("chat-selected");
  state.currentRoom = null;
  loadConversations().catch((error) => showNotice("home-error", displayError(error)));
});

document.querySelector("#message-search-button").addEventListener("click", toggleMessageSearch);
document.querySelector("#message-search-close").addEventListener("click", closeMessageSearch);
document.querySelector("#message-search-input").addEventListener("input", scheduleMessageSearch);
document.querySelector("#message-search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  window.clearTimeout(state.messageSearchTimer);
  searchMessages(document.querySelector("#message-search-input").value);
});
document.querySelector("#message-search-prev").addEventListener("click", () => {
  navigateToMessageSearchResult(state.messageSearchIndex - 1);
});
document.querySelector("#message-search-next").addEventListener("click", () => {
  navigateToMessageSearchResult(state.messageSearchIndex + 1);
});

document.querySelector("#share-invite").addEventListener("click", copyGroupInvite);
document.querySelector("#refresh-button").addEventListener("click", () => {
  loadConversations().catch((error) => showNotice("home-error", displayError(error)));
});
document.querySelector("#start-chat-button").addEventListener("click", () => {
  document.querySelector("#user-search").focus();
  document.querySelector("#sidebar").classList.add("show-sidebar");
});

document.querySelector("#signout-button").addEventListener("click", async () => {
  if (!prepareRoomChange()) return;
  clearNotice("application-error");
  if (state.incomingShare) {
    try {
      await clearIncomingShare();
    } catch (error) {
      showNotice("application-error", `Paylaşım temizlenemediği için çıkış yapılmadı: ${displayError(error)}`);
      return;
    }
  }
  stopTyping();
  await state.typingRequests;
  try {
    await disableNotifications();
  } catch (error) {
    showNotice("application-error", `Bildirimler kapatılamadığı için çıkış yapılmadı: ${displayError(error)}`);
    return;
  }
  const { error } = await state.client.auth.signOut();
  if (error) {
    showNotice("application-error", displayError(error));
    return;
  }
  const subscription = state.inboxSubscription;
  state.inboxSubscription = null;
  state.inboxSyncSequence += 1;
  state.inboxDisconnected = false;
  updateInboxConnectionNotice();
  if (subscription) await state.client.removeChannel(subscription);
  state.user = null;
  state.mediaUrls.clear();
  state.profile = null;
  state.currentRoom = null;
  document.querySelector("#chat-active").classList.remove("is-open");
  document.querySelector("#chat-active").hidden = true;
  document.querySelector("#home-view").classList.remove("chat-selected");
  document.querySelector("#chat-empty").hidden = false;
  document.querySelector("#settings-dialog").close();
  switchAuthTab("login");
  showView("auth");
});

document.querySelector("#share-app-button").addEventListener("click", shareAppInvite);

document.querySelector("#edit-profile-button").addEventListener("click", () => {
  if (!prepareRoomChange()) return;
  document.querySelector("#settings-dialog").close();
  stopTyping();
  if (state.messageObserver) state.messageObserver.disconnect();
  document.querySelector("#profile-username").value = state.profile.username;
  showView("profile");
});

async function startApp() {
  try {
    rememberIncomingShare();
    loadAppearance();
    const deployedConfig = window.YANYANA_CONFIG;
    let config = deployedConfig && isValidConfig(deployedConfig.url, deployedConfig.key)
      ? { url: deployedConfig.url, key: deployedConfig.key }
      : null;
    try {
      if (!config) config = JSON.parse(localStorage.getItem(CONFIG_KEY) || "null");
    } catch (error) {
      localStorage.removeItem(CONFIG_KEY);
    }
    if (!config) {
      showView("setup");
      return;
    }
    document.querySelector("#project-url").value = config.url || "";
    document.querySelector("#anon-key").value = config.key || "";
    await connectToSupabase(config);
  } catch (error) {
    if (!views.home.hidden) {
      showNotice("home-error", displayError(error));
    } else {
      showView("setup");
      showNotice("setup-error", displayError(error));
    }
  }
}

let startupAnimation = null;
let startupRunning = false;
let appStarted = false;
let updateRegistration = null;
let pendingUpdate = null;
let updateChecking = false;
let updateApplying = false;
let updateTimer = null;
let controllerChangedBeforeStart = false;
let controlledWorker = navigator.serviceWorker?.controller || null;

async function waitForInstalling(registration) {
  const worker = registration.installing;
  if (!worker) return;
  await new Promise((resolve, reject) => {
    const check = () => {
      if (worker.state === "installed" || worker.state === "activated") {
        worker.removeEventListener("statechange", check);
        resolve();
      } else if (worker.state === "redundant") {
        worker.removeEventListener("statechange", check);
        reject(new Error("Yeni sürüm indirilemedi."));
      }
    };
    worker.addEventListener("statechange", check);
    check();
  });
}

async function findUpdate() {
  if (!navigator.serviceWorker) throw new Error("Bu tarayıcı uygulama güncellemelerini desteklemiyor.");
  const registration = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
  updateRegistration = registration;
  await waitForInstalling(registration);
  if (registration.waiting && registration.active) return registration;
  if (!registration.active) await navigator.serviceWorker.ready;
  await registration.update();
  await waitForInstalling(registration);
  return registration.waiting && registration.active ? registration : null;
}

function hasPendingWork() {
  return Boolean(state.isSending || state.editSaving || state.pendingAttachment || state.photoEditor
    || state.recorder || state.recordingPending || state.recordingStream || state.replyTarget
    || (state.currentRoom && document.querySelector("#message-input").value)
    || document.querySelectorAll("dialog[open]:not(#update-dialog)").length);
}

function showRequiredUpdate(registration) {
  pendingUpdate = registration;
  if (appStarted && hasPendingWork()) {
    showToast("Yeni sürüm hazır. Taslağını tamamladıktan sonra güncelleyebilirsin.");
    return;
  }
  const dialog = document.querySelector("#update-dialog");
  clearNotice("update-error");
  if (!dialog.open) dialog.showModal();
}

function scheduleDeferredUpdate() {
  if (!appStarted || !pendingUpdate) return;
  window.setTimeout(() => {
    if (pendingUpdate && !hasPendingWork()) showRequiredUpdate(pendingUpdate);
  }, 0);
}

async function checkUpdatesOnResume() {
  if (!appStarted || updateChecking || updateApplying || pendingUpdate) return;
  updateChecking = true;
  try {
    const registration = await findUpdate();
    if (registration) showRequiredUpdate(registration);
  } catch (error) {
    const notice = !views.home.hidden ? (state.currentRoom ? "chat-error" : "home-error")
      : !views.auth.hidden ? "auth-error" : !views.profile.hidden ? "profile-error" : "setup-error";
    showNotice(notice, `Güncelleme kontrol edilemedi: ${displayError(error)}`);
  } finally {
    updateChecking = false;
  }
}

async function bootApp() {
  if (startupRunning) return;
  startupRunning = true;
  const retry = document.querySelector("#startup-retry");
  retry.hidden = true;
  clearNotice("startup-error");
  if (!startupAnimation) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    startupAnimation = new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 0 : 2000));
  }
  try {
    const [, registration] = await Promise.all([startupAnimation, findUpdate()]);
    if (registration || controllerChangedBeforeStart) {
      showRequiredUpdate(registration || updateRegistration);
      return;
    }
    appStarted = true;
    await startApp();
  } catch (error) {
    showNotice("startup-error", `Güncelleme kontrol edilemedi: ${displayError(error)}`);
    retry.hidden = false;
  } finally {
    startupRunning = false;
  }
}

document.querySelector("#startup-retry").addEventListener("click", bootApp);
document.querySelector("#update-dialog").addEventListener("cancel", (event) => event.preventDefault());
document.querySelector("#update-button").addEventListener("click", () => {
  if (!pendingUpdate || updateApplying) return;
  const button = document.querySelector("#update-button");
  clearNotice("update-error");
  if (!pendingUpdate.waiting) {
    window.location.reload();
    return;
  }
  updateApplying = true;
  button.disabled = true;
  button.textContent = "Güncelleniyor…";
  updateTimer = window.setTimeout(() => {
    updateApplying = false;
    button.disabled = false;
    button.textContent = "Güncelle";
    showNotice("update-error", "Güncelleme tamamlanamadı. İnternetini kontrol edip tekrar dene.");
  }, 20000);
  try {
    pendingUpdate.waiting.postMessage({ type: "ACTIVATE_UPDATE" });
  } catch (error) {
    window.clearTimeout(updateTimer);
    updateApplying = false;
    button.disabled = false;
    button.textContent = "Güncelle";
    showNotice("update-error", `Güncelleme başlatılamadı: ${displayError(error)}`);
  }
});
document.addEventListener("close", scheduleDeferredUpdate, true);

if (navigator.serviceWorker) {
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    const previous = controlledWorker;
    controlledWorker = navigator.serviceWorker.controller;
    if (updateApplying) {
      window.clearTimeout(updateTimer);
      window.location.reload();
    } else if (previous && previous !== controlledWorker) {
      if (appStarted) showRequiredUpdate(updateRegistration);
      else controllerChangedBeforeStart = true;
    }
  });
}

bootApp();
