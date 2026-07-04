console.log("MediaPack background loaded");

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "DOWNLOAD_MEDIA") {
    return false;
  }

  const { media = [], folderName = "MediaPack" } = message;

  media.forEach((item, index) => {
    const extension = item.extension || "bin";
    const filename = `${folderName}/media-${String(index + 1).padStart(3, "0")}.${extension}`;

    chrome.downloads.download({
      url: item.url,
      filename,
      conflictAction: "uniquify",
      saveAs: false
    });
  });

  sendResponse({ ok: true, count: media.length });
  return true;
});