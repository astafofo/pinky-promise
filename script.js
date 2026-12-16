(() => {
  "use strict";

  const DRAFT_KEY = "pinky-promise-notebook-v1";
  const PRESETS = [
    "Take a slow walk together, with nowhere to be.",
    "Make something delicious, even if it gets a little messy.",
    "Remember to ask how the other one is really doing.",
    "Save one ordinary afternoon for an adventure.",
    "Be there for the small things, not just the big ones."
  ];
  const DOODLES = { heart: "♡", flower: "✿", star: "✦", smile: "☻" };
  const list = document.getElementById("promise-list");
  const notebook = document.getElementById("notebook");
  const preset = document.getElementById("promise-preset");
  const customInput = document.getElementById("promise-custom");
  const dateInput = document.getElementById("promise-date");
  const noteInput = document.getElementById("personal-note");
  const shareDialog = document.getElementById("share-dialog");

  let state = {
    version: 1, names: ["", ""], promises: [], note: "", doodle: "heart",
    signatures: ["", ""], linked: false
  };
  let recipientMode = false;
  let response = "";
  let toastTimer = 0;

  function showMessage(message) {
    const globalStatus = document.getElementById("global-status");
    globalStatus.textContent = message;
    globalStatus.hidden = false;
    const node = document.getElementById("response-note");
    node.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (!response) node.textContent = ""; }, 3200);
  }

  function saveDraft() {
    if (recipientMode) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(state)); }
    catch (error) { showMessage("This browser could not save the draft. The page is still usable."); }
  }

  function cleanState(data) {
    if (!data || data.version !== 1 || !Array.isArray(data.promises) || data.promises.length > 8) throw new Error("This promise page is not valid.");
    const names = Array.isArray(data.names) ? data.names : ["", ""];
    const signatures = Array.isArray(data.signatures) ? data.signatures : ["", ""];
    const promises = data.promises.map((promise) => {
      if (!promise || typeof promise.text !== "string" || !promise.text.trim() || promise.text.length > 120) throw new Error("One promise on this page is incomplete.");
      const date = typeof promise.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(promise.date) ? promise.date : "";
      return { id: String(promise.id || `promise-${Math.random().toString(36).slice(2, 8)}`), text: promise.text.trim(), date, done: Boolean(promise.done) };
    });
    return {
      version: 1,
      names: [0, 1].map((index) => typeof names[index] === "string" ? names[index].slice(0, 24) : ""),
      promises,
      note: typeof data.note === "string" ? data.note.slice(0, 180) : "",
      doodle: DOODLES[data.doodle] ? data.doodle : "heart",
      signatures: [0, 1].map((index) => typeof signatures[index] === "string" ? signatures[index].slice(0, 28) : ""),
      linked: Boolean(data.linked)
    };
  }

  function updateDoodle() {
    document.getElementById("margin-doodle").textContent = DOODLES[state.doodle];
    document.querySelectorAll(".doodle-option").forEach((button) => {
      const active = button.dataset.doodle === state.doodle;
      button.classList.toggle("selected", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function updateHands() {
    const scene = document.getElementById("hands-scene");
    scene.classList.toggle("linked", Boolean(state.linked));
    document.getElementById("hands-caption").textContent = state.linked ? "a little promise, linked" : "link your pinkies when it feels right";
    document.getElementById("link-pinkies").innerHTML = state.linked ? "<span>♡</span> Unlink pinkies" : "<span>♡</span> Link pinkies";
  }

  function renderPromises() {
    list.replaceChildren();
    state.promises.forEach((promise) => {
      const row = document.createElement("div");
      row.className = `promise-item${promise.done ? " done" : ""}`;
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox"; checkbox.className = "promise-check";
      checkbox.checked = promise.done; checkbox.disabled = recipientMode;
      checkbox.setAttribute("aria-label", `Mark promise complete: ${promise.text}`);
      checkbox.addEventListener("change", () => { promise.done = checkbox.checked; row.classList.toggle("done", promise.done); saveDraft(); });
      const text = document.createElement("span");
      text.className = "promise-text"; text.textContent = promise.text;
      const date = document.createElement("span");
      date.className = "promise-date"; date.textContent = formatDate(promise.date);
      const remove = document.createElement("button");
      remove.type = "button"; remove.className = "remove-promise"; remove.textContent = "×";
      remove.setAttribute("aria-label", "Remove this promise"); remove.hidden = recipientMode;
      remove.addEventListener("click", () => {
        state.promises = state.promises.filter((item) => item.id !== promise.id);
        renderPromises(); saveDraft();
      });
      row.append(checkbox, text, date, remove);
      list.append(row);
    });
    if (!state.promises.length) {
      const blank = document.createElement("p");
      blank.className = "empty-message";
      blank.textContent = recipientMode ? "A blank page, with room for a promise later." : "A blank line is waiting for your first promise.";
      list.append(blank);
    }
    document.getElementById("add-promise").disabled = recipientMode || state.promises.length >= 8;
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function updateInputs() {
    document.getElementById("name-one").value = state.names[0];
    document.getElementById("name-two").value = state.names[1];
    document.getElementById("signature-one").value = state.signatures[0];
    document.getElementById("signature-two").value = state.signatures[1];
    noteInput.value = state.note;
    document.getElementById("name-one").disabled = recipientMode;
    document.getElementById("name-two").disabled = recipientMode;
    document.getElementById("signature-one").disabled = recipientMode;
    document.getElementById("signature-two").disabled = recipientMode;
    noteInput.disabled = recipientMode;
    document.getElementById("promise-composer").hidden = recipientMode;
    document.querySelector(".doodle-options").hidden = recipientMode;
    document.getElementById("owner-controls").hidden = recipientMode;
    document.getElementById("response-controls").hidden = !recipientMode;
    document.getElementById("share-open").hidden = recipientMode;
    updateDoodle(); updateHands(); renderPromises();
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) state = cleanState(JSON.parse(raw));
    } catch (error) {
      showMessage("A saved draft could not be opened; starting with a fresh page.");
    }
  }

  function createPromise() {
    if (state.promises.length >= 8) { showMessage("This page holds eight promises. Start another page for more."); return; }
    const selection = preset.value;
    const customText = customInput.value.trim();
    const text = selection === "custom" ? customText : selection || customText;
    if (!text) {
      showMessage("Choose an idea or write a promise in your own words.");
      if (selection === "custom") customInput.focus(); else preset.focus();
      return;
    }
    state.promises.push({
      id: `promise-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      text: text.slice(0, 120), date: dateInput.value, done: false
    });
    preset.value = ""; customInput.value = ""; dateInput.value = "";
    customInput.hidden = true;
    renderPromises(); saveDraft(); notebook.classList.remove("crayon-mark"); void notebook.offsetWidth; notebook.classList.add("crayon-mark");
  }

  preset.addEventListener("change", () => {
    const custom = preset.value === "custom";
    customInput.hidden = !custom;
    if (custom) customInput.focus();
  });
  document.getElementById("add-promise").addEventListener("click", createPromise);
  customInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); createPromise(); }
  });

  document.querySelectorAll(".doodle-option").forEach((button) => {
    button.addEventListener("click", () => {
      state.doodle = button.dataset.doodle; updateDoodle(); saveDraft();
    });
  });

  ["name-one", "name-two"].forEach((id, index) => {
    document.getElementById(id).addEventListener("input", (event) => {
      state.names[index] = event.target.value.slice(0, 24); saveDraft();
    });
  });
  ["signature-one", "signature-two"].forEach((id, index) => {
    document.getElementById(id).addEventListener("input", (event) => {
      state.signatures[index] = event.target.value.slice(0, 28); saveDraft();
    });
  });
  noteInput.addEventListener("input", () => { state.note = noteInput.value.slice(0, 180); saveDraft(); });

  document.getElementById("link-pinkies").addEventListener("click", () => {
    state.linked = !state.linked; updateHands(); saveDraft();
    notebook.classList.remove("linked-pulse"); void notebook.offsetWidth; notebook.classList.add("linked-pulse");
  });

  function sharePayload() {
    return {
      version: 1, names: state.names, promises: state.promises,
      note: state.note, doodle: state.doodle, signatures: state.signatures, linked: state.linked
    };
  }

  function shareUrl() {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(sharePayload())))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    const url = new URL(location.href);
    url.hash = `promise=${encoded}`;
    return url.href;
  }

  function loadShare() {
    const match = location.hash.match(/(?:^#|&)promise=([^&]+)/);
    if (!match) return false;
    try {
      const encoded = match[1].replace(/-/g, "+").replace(/_/g, "/");
      state = cleanState(JSON.parse(decodeURIComponent(escape(atob(encoded + "=".repeat((4 - encoded.length % 4) % 4))))));
      recipientMode = true;
      return true;
    } catch (error) {
      showMessage("This promise link could not be opened. It may be incomplete or altered.");
      return false;
    }
  }

  document.getElementById("share-open").addEventListener("click", () => {
    if (!state.promises.length) { showMessage("Write at least one promise before sharing this page."); return; }
    document.getElementById("share-status").textContent = "";
    shareDialog.showModal();
  });
  document.getElementById("copy-link").addEventListener("click", async () => {
    const url = shareUrl();
    const status = document.getElementById("share-status");
    try { await navigator.clipboard.writeText(url); status.textContent = "Promise link copied. Send it whenever you're ready."; }
    catch (error) {
      const helper = document.createElement("textarea"); helper.value = url; helper.setAttribute("readonly", ""); helper.style.position = "fixed"; helper.style.opacity = "0";
      document.body.append(helper); helper.select();
      const copied = document.execCommand("copy"); helper.remove();
      status.textContent = copied ? "Promise link copied. Send it whenever you're ready." : `Copy this link to share: ${url}`;
    }
  });

  function renderSignatureHeader(ctx, value, x, y, maxWidth) {
    ctx.fillStyle = "#6d6357"; ctx.font = "30px Schoolbell, cursive"; ctx.textAlign = "center";
    ctx.fillText(value || "someone", x, y, maxWidth);
  }

  function drawCertificate() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 1600;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fffcf2"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff9e9"; ctx.fillRect(82, 75, 1036, 1450);
    ctx.strokeStyle = "#d5c9b5"; ctx.lineWidth = 3; ctx.strokeRect(82, 75, 1036, 1450);
    ctx.strokeStyle = "rgba(110,174,208,.32)"; ctx.lineWidth = 2;
    for (let y = 160; y < 1450; y += 50) { ctx.beginPath(); ctx.moveTo(130, y); ctx.lineTo(1070, y); ctx.stroke(); }
    ctx.strokeStyle = "rgba(214,91,80,.36)"; ctx.beginPath(); ctx.moveTo(177, 108); ctx.lineTo(177, 1480); ctx.stroke();
    ctx.fillStyle = "#d65b50"; ctx.font = "62px Schoolbell, cursive"; ctx.textAlign = "center";
    ctx.fillText("a pinky promise", 600, 204);
    ctx.fillStyle = "#878174"; ctx.font = "27px Patrick Hand, cursive"; ctx.fillText("a little page between", 600, 268);
    renderSignatureHeader(ctx, state.names[0], 420, 334, 300);
    ctx.fillStyle = "#d8b456"; ctx.font = "40px Schoolbell, cursive"; ctx.fillText("&", 600, 334);
    renderSignatureHeader(ctx, state.names[1], 780, 334, 300);
    let y = 435;
    ctx.textAlign = "left";
    state.promises.forEach((promise, index) => {
      if (index >= 8) return;
      ctx.strokeStyle = "#d65b50"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.rect(210, y - 25, 28, 28); ctx.stroke();
      if (promise.done) { ctx.beginPath(); ctx.moveTo(214, y - 11); ctx.lineTo(222, y - 3); ctx.lineTo(236, y - 24); ctx.stroke(); }
      ctx.fillStyle = "#514942"; ctx.font = "29px Patrick Hand, cursive";
      const words = promise.text.split(/\s+/); let line = ""; let lineIndex = 0;
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > 650 && line) { ctx.fillText(line, 260, y + lineIndex * 35); line = word; lineIndex++; }
        else line = next;
      }
      if (line) ctx.fillText(line, 260, y + lineIndex * 35);
      if (promise.date) { ctx.fillStyle = "#a08e79"; ctx.font = "21px Patrick Hand, cursive"; ctx.fillText(formatDate(promise.date), 260, y + lineIndex * 35 + 27); }
      y += 78 + lineIndex * 34;
    });
    if (state.note) {
      ctx.fillStyle = "#d65b50"; ctx.font = "23px Schoolbell, cursive"; ctx.fillText("a note in the margin:", 215, Math.min(y + 20, 1180));
      ctx.fillStyle = "#685e53"; ctx.font = "26px Patrick Hand, cursive"; ctx.fillText(state.note, 215, Math.min(y + 60, 1220), 750);
    }
    ctx.fillStyle = "#a69a87"; ctx.textAlign = "center"; ctx.font = "20px Patrick Hand, cursive";
    ctx.fillText("a promise is an invitation, not an obligation", 600, 1315);
    ctx.strokeStyle = "#bcac92"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(250, 1400); ctx.lineTo(520, 1400); ctx.moveTo(680, 1400); ctx.lineTo(950, 1400); ctx.stroke();
    ctx.fillStyle = "#7a6d60"; ctx.font = "21px Patrick Hand, cursive";
    ctx.fillText(state.signatures[0] || state.names[0] || "your signature", 385, 1440);
    ctx.fillText(state.signatures[1] || state.names[1] || "their signature", 815, 1440);
    const link = document.createElement("a");
    link.download = "pinky-promise-keepsake.png"; link.href = canvas.toDataURL("image/png"); link.click();
  }

  document.getElementById("download-certificate").addEventListener("click", drawCertificate);
  document.getElementById("print-page").addEventListener("click", () => window.print());

  document.getElementById("accept-promise").addEventListener("click", () => {
    response = "accepted";
    document.getElementById("response-note").textContent = "Your answer stays here on this device. It hasn't been sent back.";
    document.getElementById("response-prompt").textContent = "A little promise, made with care.";
    notebook.classList.remove("linked-pulse"); void notebook.offsetWidth; notebook.classList.add("linked-pulse");
  });
  document.getElementById("decline-promise").addEventListener("click", () => {
    response = "declined";
    document.getElementById("response-note").textContent = "Your answer stays private on this device. No reply is sent back.";
    document.getElementById("response-prompt").textContent = "That's okay. A promise should feel right.";
  });

  document.getElementById("today-stamp").textContent = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(new Date()).toUpperCase();
  loadDraft();
  recipientMode = loadShare() || recipientMode;
  updateInputs();
})();
