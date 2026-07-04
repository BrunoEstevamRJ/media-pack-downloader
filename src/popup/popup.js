let detectedMedia = [];
let pageInfo = null;

function sanitizeFolderName(name) {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 80);
}

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  return tab;
}

async function scanMedia() {
  const tab = await getCurrentTab();

  const response = await chrome.tabs.sendMessage(tab.id, {
    type: "COLLECT_MEDIA"
  });

  detectedMedia = response.media || [];
  pageInfo = {
    title: response.title || "page",
    host: response.host || "site"
  };

  renderMedia();
}

function renderMedia() {
  const summary = document.getElementById("summary");
  const list = document.getElementById("list");
  const downloadBtn = document.getElementById("downloadBtn");

  list.innerHTML = "";

  const images = detectedMedia.filter((item) => item.type === "image").length;
  const videos = detectedMedia.filter((item) => item.type === "video").length;

  summary.textContent = `${detectedMedia.length} mídias encontradas: ${images} imagens, ${videos} vídeos.`;
  downloadBtn.disabled = detectedMedia.length === 0;

  detectedMedia.forEach((item) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div class="type">${item.type}</div>
      <div>${item.url}</div>
    `;
    list.appendChild(div);
  });
}

async function downloadAll() {
  if (!detectedMedia.length || !pageInfo) return;

  const folderName = sanitizeFolderName(
    `MediaPack/${pageInfo.host}/${pageInfo.title}`
  );

  chrome.runtime.sendMessage({
    type: "DOWNLOAD_MEDIA",
    media: detectedMedia,
    folderName
  });
}

document.getElementById("scanBtn").addEventListener("click", scanMedia);
document.getElementById("downloadBtn").addEventListener("click", downloadAll);