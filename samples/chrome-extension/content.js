(() => {
  if (window.__ffMeetSyncLoaded) return;
  window.__ffMeetSyncLoaded = true;

  const UI_NOISE = new Set([
    "you",
    "meet",
    "people",
    "gemini",
    "chat",
    "activities",
    "participants",
    "present now",
    "turn on microphone",
    "turn off microphone",
    "turn on camera",
    "turn off camera",
    "leave call",
    "more options",
    "raise hand",
    "hand raises",
    "chat with everyone",
    "meeting details",
    "meeting tools",
    "meeting host",
    "host controls",
    "closed captions",
    "captions",
    "captions and translation",
    "audio settings",
    "video settings",
    "share screen",
    "send a reaction",
    "ask gemini",
    "ask gemini notifications",
    "gemini is available",
    "pin yourself to your main screen",
    "bring the call back here",
    "raising your hand",
    "jump to the bottom",
    "drag to resize",
    "pin",
    "unpin",
    "mute",
    "unmute",
    "reframe",
    "add background",
    "backgrounds and effects",
    "open picture-in-picture",
    "back to tab",
  ]);

  const UI_NOISE_SUBSTRINGS = [
    "fireflies",
    "pin yourself",
    "others might still see",
    "more capturing",
    "gemini",
    "audio settings",
    "video settings",
    "share screen",
    "send a reaction",
    "captions and translation",
    "raise hand",
    "hand raises",
    "raising your hand",
    "bring the call back",
    "meeting tools",
    "meeting host",
    "jump to the bottom",
    "drag to resize",
    "microphone",
    "camera",
    "presentation",
    "more options",
    "ctrl +",
  ];

  let lastHostMuted = null;
  let lastParticipantsKey = "";
  let lastActiveSpeaker = null;
  let lastCaptionsActive = false;
  let lastCaptionBySpeaker = new Map();
  let lastFinalizedLine = "";
  let badgeEl = null;

  function getMeetRoots() {
    const roots = [document];
    try {
      const pipWin = window.documentPictureInPicture?.window;
      if (pipWin && pipWin.document) {
        roots.unshift(pipWin.document);
      }
    } catch {
      // ignore cross-context PiP error
    }
    return roots;
  }

  function ensureBadge() {
    const roots = getMeetRoots();
    const targetDoc = roots[0];
    if (!targetDoc?.body) return null;
    if (badgeEl && targetDoc.body.contains(badgeEl)) return badgeEl;
    if (badgeEl && badgeEl.parentNode) {
      try {
        badgeEl.parentNode.removeChild(badgeEl);
      } catch {
        // ignore
      }
    }
    badgeEl = targetDoc.createElement("div");
    badgeEl.id = "ff-meet-sync-badge";
    badgeEl.style.cssText = [
      "position:fixed",
      "left:12px",
      "top:12px",
      "z-index:999999",
      "padding:5px 10px",
      "border-radius:999px",
      "background:rgba(19,20,31,0.92)",
      "border:1px solid rgba(109,74,255,0.6)",
      "color:#E2E8F0",
      "font:600 11px/1.2 Inter,system-ui,sans-serif",
      "pointer-events:none",
      "box-shadow:0 4px 16px rgba(0,0,0,0.4)",
    ].join(";");
    badgeEl.textContent = "Fireflies Sync: Connecting...";
    targetDoc.body.appendChild(badgeEl);
    return badgeEl;
  }

  function updateBadge(state) {
    const el = ensureBadge();
    if (!el) return;
    if (!state || !state.connected) {
      el.style.borderColor = "rgba(245,158,11,0.65)";
      el.textContent =
        state?.lastError && !state.lastError.includes("No active")
          ? `Fireflies Sync: ${state.lastError}`
          : "Fireflies Sync: Start /live session";
      return;
    }
    el.style.borderColor = state.hostMuted
      ? "rgba(244,63,94,0.7)"
      : "rgba(16,185,129,0.75)";
    const micTxt = state.hostMuted ? "Meet Mic MUTED" : "Meet Mic LIVE";
    const spTxt = state.activeSpeaker ? ` • ${state.activeSpeaker}` : "";
    el.textContent = `Fireflies • ${micTxt}${spTxt}`;
  }

  function detectMeetMuteState() {
    for (const root of getMeetRoots()) {
      const candidates = Array.from(
        root.querySelectorAll(
          'button[aria-label], button[data-is-muted], button[data-tooltip], [role="button"][aria-label]'
        )
      );
      for (const btn of candidates) {
        const label = (
          btn.getAttribute("aria-label") ||
          btn.getAttribute("data-tooltip") ||
          btn.getAttribute("title") ||
          ""
        ).toLowerCase();
        if (label.includes("camera") || label.includes("video") || label.includes("caption")) continue;

        const isMicBtn =
          label.includes("microphone") ||
          label.includes("mic") ||
          label === "mute" ||
          label === "unmute" ||
          label.startsWith("mute ") ||
          label.startsWith("unmute ");
        if (!isMicBtn) continue;

        const dataMuted = btn.getAttribute("data-is-muted");
        if (dataMuted === "true") return true;
        if (dataMuted === "false") return false;
        if (label.includes("turn on microphone") || label.includes("unmute")) return true;
        if (label.includes("turn off microphone") || label.includes("mute")) return false;
      }
    }
    return null;
  }

  function isValidPersonName(raw, selfNames) {
    const clean = String(raw || "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length < 2 || clean.length > 48) return false;
    const words = clean.split(/\s+/);
    if (words.length > 4) return false;
    const lower = clean.toLowerCase();
    if (UI_NOISE.has(lower)) return false;
    if (UI_NOISE_SUBSTRINGS.some((sub) => lower.includes(sub))) return false;
    if (selfNames.has(lower)) return false;
    if (lower.startsWith("you ") || lower === "you" || lower.includes("(you)")) return false;
    if (/^[a-z]{3}-[a-z]{4}-[a-z]{3}$/i.test(clean)) return false; // Meet room code
    if (/^\d{1,2}:\d{2}/.test(clean)) return false;
    if (/[•()[\]]|\.$/.test(clean)) return false; // Sentences, badges, shortcut labels
    return true;
  }

  function isUiControlNode(node) {
    if (!node || !node.closest) return false;
    return Boolean(
      node.closest(
        "#ff-meet-sync-badge, button, [role='button'], [role='tooltip'], [role='menu'], [role='menuitem'], [role='dialog'], [aria-live]"
      )
    );
  }

  function detectParticipantsAndActiveSpeaker() {
    const names = new Set();
    const selfNames = new Set(["you", "navya"]);
    let activeSpeaker = null;

    for (const root of getMeetRoots()) {
      const isPipDoc = root !== document;

      root.querySelectorAll("[data-self-name]").forEach((el) => {
        if (isUiControlNode(el)) return;
        const tileText = (el.closest("[data-participant-id]")?.textContent || "").toLowerCase();
        const val = (el.getAttribute("data-self-name") || el.textContent || "").trim().toLowerCase();
        if (val && (tileText.includes("you") || el.closest('[data-is-self="true"]'))) {
          selfNames.add(val);
        }
      });

      const tiles = root.querySelectorAll("[data-participant-id], [data-requested-participant-id]");
      tiles.forEach((tile) => {
        const tileTextCandidates = tile.querySelectorAll(
          "[data-self-name], span.notranslate, .zWGUib, .XEazBc, .cS7aqe, [jsname='YSxPC'], .dwSJ2e"
        );
        let tileName = "";
        tileTextCandidates.forEach((node) => {
          if (tileName || isUiControlNode(node) || node.children.length > 0) return;
          if (isValidPersonName(node.textContent, selfNames)) {
            tileName = node.textContent.replace(/\s+/g, " ").trim();
          }
        });
        if (!tileName) {
          const selfAttr = tile.getAttribute("data-self-name");
          if (isValidPersonName(selfAttr, selfNames)) tileName = selfAttr.trim();
        }
        if (!tileName) return;
        names.add(tileName);

        const tileAria = (tile.getAttribute("aria-label") || "").toLowerCase();
        const speakingChild = tile.querySelector(
          '[data-is-speaking="true"], [aria-label*="speaking" i], .HX2H7, .tC2Wod'
        );
        if (tileAria.includes("speaking") || speakingChild) {
          activeSpeaker = tileName;
        }
      });

      // Fallback ONLY on strict name selectors (never arbitrary page-wide div/span!)
      if (names.size === 0) {
        const fallbackSelector = isPipDoc
          ? "span.notranslate, .zWGUib, .cS7aqe, .dwSJ2e, span"
          : '[role="listitem"] span.notranslate, [role="listitem"] .zWGUib, .zWGUib, .cS7aqe, .dwSJ2e';
        root.querySelectorAll(fallbackSelector).forEach((el) => {
          if (isUiControlNode(el) || el.children.length > 0) return;
          const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
          if (isValidPersonName(txt, selfNames)) names.add(txt);
        });
      }
    }

    return { participants: Array.from(names), activeSpeaker };
  }

  function detectLiveCaptions(hostMuted) {
    for (const root of getMeetRoots()) {
      const region =
        root.querySelector('[role="region"][aria-label*="Captions" i]') ||
        root.querySelector(".a4cQT") ||
        root.querySelector(".iOzk7");
      if (!region) continue;

      const entries = [];
      const blocks = region.querySelectorAll(".nMcdL, .TBMuR, [jsname='tgaKEf'], [jscontroller='kQ0Gad']");
      if (blocks.length > 0) {
        blocks.forEach((block) => {
          const speakerNode =
            block.querySelector(".KcIKyf, .zs7s8d, .NWpY1d, img[alt]") ||
            block.firstElementChild;
          let speaker = speakerNode
            ? (speakerNode.getAttribute?.("alt") || speakerNode.textContent || "").trim()
            : "";
          if (!speaker) return;
          const lowerSp = speaker.toLowerCase();
          if (lowerSp === "you" || lowerSp.includes("(you)")) {
            if (hostMuted === true) return;
            speaker = "NAVYA";
          }

          const textNodes = block.querySelectorAll(".bh44bd, .ygicle, .VbkSUe, .CNusmb");
          let text = "";
          if (textNodes.length > 0) {
            text = Array.from(textNodes)
              .map((n) => n.textContent || "")
              .join(" ")
              .trim();
          } else {
            const full = (block.textContent || "").trim();
            text = full.startsWith(speaker) ? full.slice(speaker.length).trim() : full;
          }
          text = text.replace(/\s+/g, " ").trim();
          if (text.length >= 2) {
            entries.push({ speaker_name: speaker, text });
          }
        });
      }

      return { captionsActive: true, entries };
    }
    return { captionsActive: false, entries: [] };
  }

  function sendSync(payload) {
    try {
      chrome.runtime.sendMessage({ type: "SYNC_MEET_STATE", payload }, (resp) => {
        if (chrome.runtime.lastError) return;
        if (resp?.state) updateBadge(resp.state);
      });
    } catch {
      // ignore extension reload
    }
  }

  function tick() {
    const hostMuted = detectMeetMuteState();
    const { participants, activeSpeaker } = detectParticipantsAndActiveSpeaker();
    const { captionsActive, entries } = detectLiveCaptions(hostMuted);

    const latestCaption = entries.length > 0 ? entries[entries.length - 1] : null;
    const effectiveRemoteSpeaker =
      (latestCaption && latestCaption.speaker_name !== "NAVYA" ? latestCaption.speaker_name : null) ||
      activeSpeaker ||
      (participants.length === 1 ? participants[0] : null) ||
      lastActiveSpeaker;

    const participantsKey = participants.join("|");
    const stateChanged =
      hostMuted !== lastHostMuted ||
      participantsKey !== lastParticipantsKey ||
      effectiveRemoteSpeaker !== lastActiveSpeaker ||
      captionsActive !== lastCaptionsActive;

    let captionToSend = null;
    const now = Date.now();

    if (latestCaption) {
      const prev = lastCaptionBySpeaker.get(latestCaption.speaker_name);
      if (!prev || prev.text !== latestCaption.text) {
        if (
          prev &&
          prev.text.length > 6 &&
          !latestCaption.text.toLowerCase().startsWith(prev.text.slice(0, 12).toLowerCase()) &&
          prev.committedText !== prev.text
        ) {
          sendSync({
            host_muted: hostMuted,
            participants,
            active_remote_speaker: effectiveRemoteSpeaker,
            captions_active: captionsActive,
            caption: {
              speaker_name: latestCaption.speaker_name,
              text: prev.text,
              is_final: true,
            },
          });
          lastFinalizedLine = `${latestCaption.speaker_name}:${prev.text}`;
        }
        lastCaptionBySpeaker.set(latestCaption.speaker_name, {
          text: latestCaption.text,
          updatedAt: now,
          committedText: prev?.committedText || "",
        });
        captionToSend = {
          speaker_name: latestCaption.speaker_name,
          text: latestCaption.text,
          is_final: /[.!?]$/.test(latestCaption.text),
        };
        if (captionToSend.is_final) {
          lastFinalizedLine = `${latestCaption.speaker_name}:${latestCaption.text}`;
          lastCaptionBySpeaker.get(latestCaption.speaker_name).committedText = latestCaption.text;
        }
      } else if (
        prev.text.length > 3 &&
        now - prev.updatedAt > 1400 &&
        prev.committedText !== prev.text
      ) {
        const sig = `${latestCaption.speaker_name}:${prev.text}`;
        if (sig !== lastFinalizedLine) {
          captionToSend = {
            speaker_name: latestCaption.speaker_name,
            text: prev.text,
            is_final: true,
          };
          lastFinalizedLine = sig;
          prev.committedText = prev.text;
        }
      }
    }

    if (stateChanged || captionToSend) {
      lastHostMuted = hostMuted;
      lastParticipantsKey = participantsKey;
      lastActiveSpeaker = effectiveRemoteSpeaker;
      lastCaptionsActive = captionsActive;
      sendSync({
        host_muted: hostMuted,
        participants,
        active_remote_speaker: effectiveRemoteSpeaker,
        captions_active: captionsActive,
        caption: captionToSend,
      });
    }
  }

  // Run immediately once, then poll + heartbeat frequently
  setTimeout(tick, 150);
  let heartbeatCount = 0;
  setInterval(() => {
    heartbeatCount += 1;
    tick();
    if (heartbeatCount % 4 === 0) {
      const hostMuted = detectMeetMuteState();
      const { participants, activeSpeaker } = detectParticipantsAndActiveSpeaker();
      sendSync({
        host_muted: hostMuted,
        participants,
        active_remote_speaker:
          activeSpeaker || (participants.length === 1 ? participants[0] : lastActiveSpeaker),
      });
    }
  }, 450);
})();
