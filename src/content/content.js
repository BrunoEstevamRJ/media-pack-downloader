function getFileExtension(url) {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\.(jpg|jpeg|png|webp|gif|mp4|webm|mov|m4v)$/i);
    return match ? match[1].toLowerCase() : "bin";
  } catch {
    return "bin";
  }
}

function collectMedia() {
  const items = new Map();

  document.querySelectorAll("img").forEach((img) => {
    const url = img.currentSrc || img.src;

    if (url && url.startsWith("http")) {
      items.set(url, {
        url,
        type: "image",
        extension: getFileExtension(url)
      });
    }
  });

  document.querySelectorAll("video").forEach((video) => {
    const urls = [];

    if (video.currentSrc) urls.push(video.currentSrc);
    if (video.src) urls.push(video.src);

    video.querySelectorAll("source").forEach((source) => {
      if (source.src) urls.push(source.src);
    });

    urls.forEach((url) => {
      if (url && url.startsWith("http")) {
        items.set(url, {
          url,
          type: "video",
          extension: getFileExtension(url)
        });
      }
    });
  });

  return Array.from(items.values());
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "COLLECT_MEDIA") {
    sendResponse({
      media: collectMedia(),
      title: document.title,
      host: location.hostname
    });
  }
});