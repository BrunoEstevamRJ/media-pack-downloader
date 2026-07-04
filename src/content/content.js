function isMediaUrl(url) {
  return /\.(jpg|jpeg|png|webp|gif|mp4|webm|mov|m4v)(\?|$)/i.test(url);
}

function getExtension(url) {
  const cleanUrl = url.split("?")[0];
  const match = cleanUrl.match(/\.(jpg|jpeg|png|webp|gif|mp4|webm|mov|m4v)$/i);
  return match ? match[1].toLowerCase() : "bin";
}

function addUrl(map, url, type = "unknown") {
  if (!url) return;

  try {
    const absoluteUrl = new URL(url, location.href).href;

    if (!absoluteUrl.startsWith("http")) return;
    if (!isMediaUrl(absoluteUrl)) return;

    map.set(absoluteUrl, {
      url: absoluteUrl,
      type,
      extension: getExtension(absoluteUrl)
    });
  } catch {}
}

function collectMedia() {
  const items = new Map();

  document.querySelectorAll("img").forEach((img) => {
    addUrl(items, img.currentSrc, "image");
    addUrl(items, img.src, "image");
    addUrl(items, img.getAttribute("data-src"), "image");
    addUrl(items, img.getAttribute("data-original"), "image");
    addUrl(items, img.getAttribute("data-lazy-src"), "image");
  });

  document.querySelectorAll("a").forEach((a) => {
    addUrl(items, a.href, "link");
  });

  document.querySelectorAll("video").forEach((video) => {
    addUrl(items, video.currentSrc, "video");
    addUrl(items, video.src, "video");
    addUrl(items, video.poster, "image");

    video.querySelectorAll("source").forEach((source) => {
      addUrl(items, source.src, "video");
      addUrl(items, source.getAttribute("data-src"), "video");
    });
  });

  document.querySelectorAll("source").forEach((source) => {
    addUrl(items, source.src, "video");
    addUrl(items, source.srcset, "image");
  });

  document.querySelectorAll("[style]").forEach((el) => {
    const style = el.getAttribute("style");
    const matches = style.matchAll(/url\(["']?([^"')]+)["']?\)/g);

    for (const match of matches) {
      addUrl(items, match[1], "image");
    }
  });

  document.querySelectorAll("*").forEach((el) => {
    for (const attr of el.attributes) {
      if (
        attr.name.includes("src") ||
        attr.name.includes("href") ||
        attr.name.includes("url") ||
        attr.name.includes("poster")
      ) {
        addUrl(items, attr.value, "unknown");
      }
    }
  });

  return Array.from(items.values());
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "COLLECT_MEDIA") {
    const media = collectMedia();

    console.log("[MediaPack] mídias encontradas:", media);

    sendResponse({
      media,
      title: document.title,
      host: location.hostname
    });
  }
});