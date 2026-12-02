const SERVERS = {
  a: { id: "a", name: "Server A", url: "http://localhost:4001", peer: "b" },
  b: { id: "b", name: "Server B", url: "http://localhost:4002", peer: "a" },
};

let currentMode = "local"; // "local" | "s3"

const statusBar = document.getElementById("status-bar");
const modeLocalBtn = document.getElementById("mode-local");
const modeS3Btn = document.getElementById("mode-s3");
const playerSection = document.getElementById("player-section");
const playerTitle = document.getElementById("player-title");
const playerMeta = document.getElementById("player-meta");
const playerContainer = document.getElementById("player-container");
const playerUrlEl = document.getElementById("player-url");
const playerCloseBtn = document.getElementById("player-close");

function setStatus(message, type = "") {
  statusBar.className = `status-bar ${type}`.trim();
  statusBar.textContent = message;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function isMediaFile(filename) {
  return /\.(mp4|webm|ogg|mov|mp3|wav|m4a)$/i.test(filename);
}

function isAudioFile(filename) {
  return /\.(mp3|wav|m4a|ogg)$/i.test(filename);
}

async function parseJsonOrThrow(res, fallbackMessage) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `${fallbackMessage} (HTTP ${res.status})`);
  }
  return data;
}

// ============================================================================
// Phase 0: Local Disk Storage (Isolated per Server A / Server B)
// ============================================================================

async function listLocalFiles(serverId) {
  const server = SERVERS[serverId];
  const res = await fetch(`${server.url}/api/local/files`);
  const data = await parseJsonOrThrow(res, `Failed to fetch files from ${server.name}`);
  return data.files;
}

async function uploadLocalFile(serverId, file) {
  const server = SERVERS[serverId];
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${server.url}/api/local/upload`, {
    method: "POST",
    body: formData,
  });
  const data = await parseJsonOrThrow(res, "Upload failed");

  setStatus(
    `Uploaded "${data.file.name}" to ${server.name}'s local disk. Notice ${SERVERS[server.peer].name} cannot see it!`,
    "success"
  );
}

async function checkLocalOnOtherServer(sourceServerId, filename) {
  const peer = SERVERS[SERVERS[sourceServerId].peer];
  const targetUrl = `${peer.url}/api/local/files/${encodeURIComponent(filename)}`;
  const res = await fetch(targetUrl);

  if (res.ok) {
    setStatus(`Found "${filename}" on ${peer.name} (${res.status} OK).`, "success");
  } else {
    const data = await res.json().catch(() => ({}));
    setStatus(
      `Checked ${peer.name} (${targetUrl}) -> ${res.status} Not Found: ${data.error || "File missing on peer server"}`,
      "error"
    );
  }
}

async function deleteLocalFile(serverId, filename) {
  const server = SERVERS[serverId];
  const res = await fetch(
    `${server.url}/api/local/files/${encodeURIComponent(filename)}`,
    { method: "DELETE" }
  );
  await parseJsonOrThrow(res, `Failed to delete "${filename}" from ${server.name}`);
  setStatus(`Deleted "${filename}" from ${server.name}'s local disk.`);
}

// ============================================================================
// RustFS (S3) Frontend Actions — Code-Along
// ============================================================================
// Implement each method step by step as you build the matching NestJS route,
// then refresh the browser (nginx disables caching).
//
// Available helpers:
//   - SERVERS[serverId]  -> { name, url }
//   - parseJsonOrThrow(res, fallbackMessage)
//   - setStatus(message, type)
//   - openMediaPlayer(server, key, downloadUrl, expiresIn)
// ============================================================================

const s3Actions = {
  // TODO [STEP 2]: Implement `async uploadFile(serverId, file)`
  // 1. POST `${server.url}/api/s3/presign-upload` with `{ filename: file.name, contentType }` -> `{ key, uploadUrl, headers, expiresIn }`
  // 2. PUT `file` directly to `uploadUrl` with the signed `headers` (`Content-Type`, `x-amz-meta-*`, `x-amz-tagging`)
  // 3. Call `setStatus(...)` on success.

  // TODO [STEP 3]: Implement `async listFiles(serverId)`
  // GET `${server.url}/api/s3/files` and return `files`.

  // TODO [STEP 4]: Implement `async downloadFile(serverId, key)` and `async streamMedia(serverId, key)`
  // - downloadFile: GET `${server.url}/api/s3/presign-download?key=...&download=true`, then `window.open(downloadUrl, ...)`
  // - streamMedia:  GET `${server.url}/api/s3/presign-download?key=...&download=false`, then `openMediaPlayer(server, key, downloadUrl, expiresIn)`
};

// ============================================================================
// UI Rendering & Event Wiring
// ============================================================================

async function callS3Action(name, ...args) {
  if (typeof s3Actions[name] !== "function") {
    throw new Error(
      `s3Actions.${name}() is not implemented yet. Follow the matching [STEP] in frontend/app.js.`
    );
  }
  return s3Actions[name](...args);
}

function openMediaPlayer(server, key, downloadUrl, expiresIn) {
  playerSection.classList.remove("hidden");
  playerTitle.textContent = key;
  playerMeta.textContent = `Direct presigned GET from RustFS (signed by ${server.name}, TTL ${expiresIn}s) — inspect 206 Partial Content in DevTools`;
  playerUrlEl.textContent = downloadUrl;

  const mediaEl = document.createElement(isAudioFile(key) ? "audio" : "video");
  mediaEl.controls = true;
  mediaEl.preload = "metadata";
  mediaEl.src = downloadUrl;
  playerContainer.replaceChildren(mediaEl);

  setStatus(`Streaming "${key}" directly from RustFS (presigned by ${server.name}).`, "success");
}

async function refreshServer(serverId, { updateStatusOnError = true } = {}) {
  const server = SERVERS[serverId];
  const listEl = document.getElementById(`list-${serverId}`);
  const countEl = document.getElementById(`count-${serverId}`);
  const badgeEl = document.getElementById(`badge-${serverId}`);

  badgeEl.textContent = currentMode === "local" ? "Local Disk" : "RustFS (S3)";
  badgeEl.classList.toggle("s3", currentMode === "s3");

  try {
    const files =
      currentMode === "local"
        ? await listLocalFiles(serverId)
        : await callS3Action("listFiles", serverId);

    countEl.textContent = `${files.length} ${files.length === 1 ? "file" : "files"}`;
    listEl.innerHTML = "";

    if (files.length === 0) {
      const li = document.createElement("li");
      li.className = "file-empty";
      li.textContent =
        currentMode === "local"
          ? `No files on ${server.name}'s local disk.`
          : "No objects in shared RustFS bucket yet.";
      listEl.appendChild(li);
      return;
    }

    for (const file of files) {
      const name = currentMode === "local" ? file.name : file.key;
      const li = document.createElement("li");
      li.className = "file-item";

      const meta = document.createElement("div");
      meta.className = "file-meta";
      meta.innerHTML = `<span class="file-name"></span><span class="file-size">${formatBytes(file.size)}</span>`;
      meta.querySelector(".file-name").textContent = name;

      const actions = document.createElement("div");
      actions.className = "file-actions";

      if (currentMode === "local") {
        const openLink = document.createElement("a");
        openLink.href = `${server.url}/api/local/files/${encodeURIComponent(name)}`;
        openLink.target = "_blank";
        openLink.rel = "noopener noreferrer";
        openLink.textContent = "Open";

        const checkPeerBtn = document.createElement("button");
        checkPeerBtn.type = "button";
        checkPeerBtn.textContent = `Check on ${SERVERS[server.peer].name}`;
        checkPeerBtn.addEventListener("click", () =>
          checkLocalOnOtherServer(serverId, name)
        );

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "danger";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", async () => {
          await deleteLocalFile(serverId, name);
          await refreshAll();
        });

        actions.append(openLink, checkPeerBtn, delBtn);
      } else {
        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.textContent = "Download (Presigned)";
        dlBtn.addEventListener("click", async () => {
          try {
            await callS3Action("downloadFile", serverId, name);
          } catch (err) {
            setStatus(err.message, "error");
          }
        });
        actions.append(dlBtn);

        if (isMediaFile(name)) {
          const streamBtn = document.createElement("button");
          streamBtn.type = "button";
          streamBtn.textContent = "Stream";
          streamBtn.addEventListener("click", async () => {
            try {
              await callS3Action("streamMedia", serverId, name);
            } catch (err) {
              setStatus(err.message, "error");
            }
          });
          actions.append(streamBtn);
        }
      }

      li.append(meta, actions);
      listEl.appendChild(li);
    }
  } catch (err) {
    countEl.textContent = "—";
    listEl.innerHTML = `<li class="file-empty">${err.message}</li>`;
    if (updateStatusOnError && serverId === "a") {
      setStatus(err.message, "error");
    }
  }
}

async function refreshAll(options) {
  await Promise.all([refreshServer("a", options), refreshServer("b", options)]);
}

function setMode(mode) {
  currentMode = mode;
  modeLocalBtn.classList.toggle("active", mode === "local");
  modeS3Btn.classList.toggle("active", mode === "s3");
  playerSection.classList.add("hidden");
  playerContainer.innerHTML = "";

  setStatus(
    mode === "local"
      ? "Local Disk mode: files uploaded to Server A live only inside Server A's container."
      : "RustFS (S3) mode: Server A and Server B share one RustFS object storage bucket."
  );
  void refreshAll();
}

for (const serverId of ["a", "b"]) {
  const form = document.getElementById(`form-${serverId}`);
  const fileInput = document.getElementById(`file-${serverId}`);
  const refreshBtn = document.getElementById(`refresh-${serverId}`);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const file = fileInput.files?.[0];
    if (!file) return;

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
      if (currentMode === "local") {
        await uploadLocalFile(serverId, file);
      } else {
        await callS3Action("uploadFile", serverId, file);
      }
      fileInput.value = "";
      await refreshAll({ updateStatusOnError: false });
    } catch (err) {
      setStatus(err.message, "error");
    } finally {
      submitBtn.disabled = false;
    }
  });

  refreshBtn.addEventListener("click", () => void refreshServer(serverId));
}

modeLocalBtn.addEventListener("click", () => setMode("local"));
modeS3Btn.addEventListener("click", () => setMode("s3"));

playerCloseBtn.addEventListener("click", () => {
  playerSection.classList.add("hidden");
  playerContainer.innerHTML = "";
});

// Initial load
void refreshAll();
