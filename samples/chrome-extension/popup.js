function render(state) {
  const badge = document.getElementById("conn-badge");
  const title = document.getElementById("sess-title");
  const mic = document.getElementById("mic-state");
  const speaker = document.getElementById("active-speaker");
  const count = document.getElementById("part-count");
  const hint = document.getElementById("hint");

  if (state?.connected) {
    badge.className = "badge ok";
    badge.textContent = "Synced";
    title.textContent = state.sessionTitle || state.sessionId || "Active";
    hint.textContent = "Syncing Google Meet mute state & participant names live.";
  } else {
    badge.className = "badge warn";
    badge.textContent = "Waiting";
    title.textContent = "None";
    hint.textContent = state?.lastError || "Start a session on localhost:3000/live first.";
  }

  if (state?.hostMuted === true) {
    mic.className = "muted";
    mic.textContent = "MUTED (Others only)";
  } else if (state?.hostMuted === false) {
    mic.className = "live";
    mic.textContent = "UNMUTED (Live)";
  } else {
    mic.className = "";
    mic.textContent = "Open Meet tab";
  }

  speaker.textContent = state?.activeSpeaker || "—";
  count.textContent = String((state?.participants || []).length);
}

chrome.runtime.sendMessage({ type: "GET_STATUS" }, (resp) => {
  if (resp?.state) render(resp.state);
});

document.getElementById("refresh-btn").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "REFRESH_SESSION" }, (resp) => {
    if (resp?.state) render(resp.state);
  });
});
