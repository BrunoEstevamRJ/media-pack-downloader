console.log("MediaPack background loaded");

function sanitizeSegment(value) {
  return String(value)
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 80)
    .trim();
}

function normalizeExtension(extension) {
  const cleaned = String(extension || "bin").toLowerCase().replace(/^\./, "");
  return cleaned || "bin";
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "DOWNLOAD_MEDIA") {
    return false;
  }

  const { media = [], folderName = "MediaPack" } = message;
  const safeFolderName = sanitizeSegment(folderName);
  const items = Array.isArray(media) ? media : [media];

  items.forEach((item, index) => {
    if (!item?.url) return;

    const extension = normalizeExtension(item.extension);
    const filename = `${safeFolderName}/media-${String(index + 1).padStart(3, "0")}.${extension}`;

    chrome.downloads.download({
      url: item.url,
      filename,
      conflictAction: "uniquify",
      saveAs: false
    });
  });

  sendResponse({ ok: true, count: items.length });
  return true;
});