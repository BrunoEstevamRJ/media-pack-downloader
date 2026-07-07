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

async function collectMediaFromTab(tab) {
  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "COLLECT_MEDIA"
    });

    if (response?.media) {
      return response;
    }
  } catch (error) {
    console.warn("Falha ao usar content script, tentando fallback:", error);
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const media = window.__mediaPackCollectMedia ? window.__mediaPackCollectMedia() : [];
        return {
          media,
          title: document.title,
          host: location.hostname
        };
      }
    });

    if (result?.media) {
      return result;
    }
  } catch (error) {
    console.warn("Fallback de execução também falhou:", error);
  }

  return {
    media: [],
    title: "page",
    host: "site"
  };
}

async function scanMedia() {
  const tab = await getCurrentTab();

  if (!tab?.id) {
    return;
  }

  const response = await collectMediaFromTab(tab);

  detectedMedia = response.media || [];
  pageInfo = {
    title: response.title || "page",
    host: response.host || "site"
  };

  renderMedia();
}

function createPreview(item) {
  const preview = document.createElement("div");
  preview.className = "preview";

  if (item.type === "image") {
    const img = document.createElement("img");
    img.src = item.url;
    img.alt = "Preview";
    img.className = "preview-media";
    preview.appendChild(img);
  } else if (item.type === "video") {
    const video = document.createElement("video");
    video.src = item.url;
    video.controls = true;
    video.preload = "metadata";
    video.className = "preview-media";
    preview.appendChild(video);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "preview-placeholder";
    placeholder.textContent = "Mídia";
    preview.appendChild(placeholder);
  }

  return preview;
}

function renderMedia() {
  const summary = document.getElementById("summary");
  const list = document.getElementById("list");
  const downloadBtn = document.getElementById("downloadBtn");

  list.innerHTML = "";

  const images = detectedMedia.filter((item) => item.type === "image").length;
  const videos = detectedMedia.filter((item) => item.type === "video").length;
  const audios = detectedMedia.filter((item) => item.type === "audio").length;

  summary.textContent = `${detectedMedia.length} mídias encontradas: ${images} imagens, ${videos} vídeos, ${audios} áudios.`;
  downloadBtn.disabled = detectedMedia.length === 0;

  detectedMedia.forEach((item) => {
    const div = document.createElement("div");
    div.className = "item";

    const type = document.createElement("div");
    type.className = "type";
    type.textContent = item.type;

    const preview = createPreview(item);

    const actions = document.createElement("div");
    actions.className = "actions";

    const downloadButton = document.createElement("button");
    downloadButton.type = "button";
    downloadButton.className = "download-btn";
    downloadButton.textContent = "Baixar";
    downloadButton.addEventListener("click", () => downloadSingleItem(item));

    actions.appendChild(downloadButton);
    div.appendChild(type);
    div.appendChild(preview);
    div.appendChild(actions);
    list.appendChild(div);
  });
}

async function downloadSingleItem(item) {
  if (!item) return;

  const folderName = sanitizeFolderName(
    `MediaPack/${pageInfo?.host || "site"}/${pageInfo?.title || "page"}`
  );

  chrome.runtime.sendMessage({
    type: "DOWNLOAD_MEDIA",
    media: [item],
    folderName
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