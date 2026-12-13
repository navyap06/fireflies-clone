const API_BASES = ["http://127.0.0.1:8001", "http://localhost:8001"];

let cachedBase = API_BASES[0];
let activeSession = null;
let lastState = {
  connected: false,
  sessionId: null,
  sessionTitle: "",
  hostMuted: null,
  participants: [],
  activeSpeaker: null,
  captionsActive: false,
  lastError: null,
  updatedAt: null,
};

async function injectIntoOpenMeetTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: "https://meet.google.com/*" });
    for (const tab of tabs) {
      if (!tab.id) continue;
      chrome.scripting
        .executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ["content.js"],
        })
        .catch(() => {});
    }
  } catch {
    // ignore
  }
}

chrome.runtime.onInstalled.addListener(() => {
  void injectIntoOpenMeetTabs();
});

chrome.runtime.onStartup.addListener(() => {
  void injectIntoOpenMeetTabs();
});

async function fetchJson(path, options = {}) {
  let lastErr = null;
  for (const base of [cachedBase, ...API_BASES.filter((b) => b !== cachedBase)]) {
    try {
      const res = await fetch(`${base}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
        },
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status}: ${text}`);
      }
      cachedBase = base;
      const raw = await res.text();
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("Backend unreachable on port 8001");
}

async function ensureActiveSession(forceRefresh = false) {
  if (!forceRefresh && activeSession && activeSession.id) {
    return activeSession;
  }
  const sess = await fetchJson("/api/live/active-session");
  activeSession = sess && sess.id ? sess : null;
  return activeSession;
}

async function pushMeetSync(payload) {
  try {
    let sess = await ensureActiveSession(false);
    if (!sess) {
      lastState = {
        ...lastState,
        connected: false,
        sessionId: null,
        sessionTitle: "",
        lastError: "No active Fireflies /live session yet",
        updatedAt: Date.now(),
      };
      return lastState;
    }

    let updated;
    try {
      updated = await fetchJson(`/api/live/sessions/${sess.id}/meet-sync`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (err) {
      sess = await ensureActiveSession(true);
      if (!sess) throw err;
      updated = await fetchJson(`/api/live/sessions/${sess.id}/meet-sync`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }

    lastState = {
      connected: true,
      sessionId: updated.id,
      sessionTitle: updated.title,
      hostMuted: updated.host_meet_muted,
      participants: updated.meet_participants || [],
      activeSpeaker: updated.active_remote_speaker || null,
      captionsActive: Boolean(updated.meet_captions_active),
      lastError: null,
      updatedAt: Date.now(),
    };
    return lastState;
  } catch (err) {
    lastState = {
      ...lastState,
      connected: false,
      lastError: err instanceof Error ? err.message : String(err),
      updatedAt: Date.now(),
    };
    return lastState;
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "SYNC_MEET_STATE") {
    pushMeetSync(message.payload || {})
      .then((state) => sendResponse({ ok: true, state }))
      .catch((err) => sendResponse({ ok: false, error: String(err), state: lastState }));
    return true;
  }
  if (message?.type === "REFRESH_SESSION") {
    void injectIntoOpenMeetTabs();
    ensureActiveSession(true)
      .then((sess) => {
        sendResponse({ ok: Boolean(sess), session: sess, state: lastState });
      })
      .catch((err) => sendResponse({ ok: false, error: String(err), state: lastState }));
    return true;
  }
  if (message?.type === "GET_STATUS") {
    sendResponse({ ok: true, state: lastState });
    return false;
  }
  return false;
});
