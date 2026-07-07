function isMediaUrl(url) {
  if (!url) return false;

  try {
    const parsedUrl = new URL(url, location.href);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return false;
    }

    const pathname = parsedUrl.pathname.toLowerCase();
    return /\.(jpe?g|png|webp|gif|avif|mp4|webm|mov|m4v|mp3|wav|ogg|oga|aac|flac)(\?.*)?$/i.test(pathname);
  } catch {
    return false;
  }
}

function getExtension(url) {
  const cleanUrl = url.split("?")[0];
  const match = cleanUrl.match(/\.(jpe?g|png|webp|gif|avif|mp4|webm|mov|m4v|mp3|wav|ogg|oga|aac|flac)$/i);
  return match ? match[1].toLowerCase() : "bin";
}

function parseSrcset(value) {
  if (!value) return [];

  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => entry.split(/\s+/)[0])
    .filter(Boolean);
}

function injectPageCollector() {
  try {
    const script = document.createElement('script');
    script.textContent = `(function(){
      try {
        const data = {};
        data.sharedData = window._sharedData || null;
        data.initialState = window.__INITIAL_STATE__ || null;
        data.__additional = window.__additional || null;

        // collect LD+JSON scripts
        data.ldJson = [];
        document.querySelectorAll('script[type="application/ld+json"]').forEach(s => { try { data.ldJson.push(JSON.parse(s.textContent)); } catch(e){} });

        // write to DOM attribute (stringified) for content script to read
        document.documentElement.setAttribute('data-mediapack-pagejson', JSON.stringify(data));
      } catch(e){}
    })();`;

    document.documentElement.appendChild(script);
    script.parentNode.removeChild(script);
  } catch (e) {}
}

function extractMediaUrlsFromText(text) {
  if (!text) return [];

  const urls = new Set();
  const regex = /https?:\/\/[^\s"'<>]+/gi;
  let match;

  while ((match = regex.exec(text))) {
    let candidate = match[0].replace(/[),.;]+$/, "");
    if (isMediaUrl(candidate)) {
      urls.add(candidate);
    }
  }

  return Array.from(urls);
}

function collectFromJson(value, type = "unknown", items) {
  if (Array.isArray(value)) {
    value.forEach((entry) => collectFromJson(entry, type, items));
    return;
  }

  if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, entry]) => {
      const inferredType = /video|stream|media/i.test(key) ? "video" : /image|thumb|avatar|picture/i.test(key) ? "image" : type;
      collectFromJson(entry, inferredType, items);
    });
    return;
  }

  if (typeof value === "string") {
    const rawValue = value.trim();
    if (isMediaUrl(rawValue)) {
      try {
        const absoluteUrl = new URL(rawValue, location.href).href;
        if (!items.has(absoluteUrl)) {
          items.set(absoluteUrl, {
            url: absoluteUrl,
            type,
            extension: getExtension(absoluteUrl)
          });
        }
      } catch {}
    }
  }
}

function addUrl(map, url, type = "unknown") {
  if (!url) return;

  try {
    const absoluteUrl = new URL(url, location.href).href;

    if (!isMediaUrl(absoluteUrl)) return;

    if (!map.has(absoluteUrl)) {
      map.set(absoluteUrl, {
        url: absoluteUrl,
        type,
        extension: getExtension(absoluteUrl)
      });
    }
  } catch {}
}

function collectMedia() {
  const items = new Map();

  const registerValue = (value, type) => {
    if (typeof value === "string") {
      addUrl(items, value, type);
    }
  };

  document.querySelectorAll("img").forEach((img) => {
    registerValue(img.currentSrc, "image");
    registerValue(img.src, "image");
    registerValue(img.getAttribute("data-src"), "image");
    registerValue(img.getAttribute("data-original"), "image");
    registerValue(img.getAttribute("data-lazy-src"), "image");
    registerValue(img.getAttribute("data-srcset"), "image");

    parseSrcset(img.getAttribute("srcset")).forEach((src) => registerValue(src, "image"));
  });

  document.querySelectorAll("a").forEach((a) => {
    registerValue(a.href, "link");
  });

  document.querySelectorAll("video, audio").forEach((mediaElement) => {
    const type = mediaElement.tagName.toLowerCase() === "video" ? "video" : "audio";
    registerValue(mediaElement.currentSrc, type);
    registerValue(mediaElement.src, type);
    registerValue(mediaElement.poster, "image");

    mediaElement.querySelectorAll("source").forEach((source) => {
      registerValue(source.src, type);
      registerValue(source.getAttribute("data-src"), type);
      parseSrcset(source.getAttribute("srcset")).forEach((src) => registerValue(src, type));
    });
  });

  document.querySelectorAll("source").forEach((source) => {
    registerValue(source.src, "video");
    parseSrcset(source.getAttribute("srcset")).forEach((src) => registerValue(src, "image"));
  });

  document.querySelectorAll("link").forEach((link) => {
    if (link.rel && /icon/i.test(link.rel)) {
      registerValue(link.href, "image");
    }
  });

  document.querySelectorAll("meta").forEach((meta) => {
    const property = meta.getAttribute("property") || meta.getAttribute("name") || "";
    const content = meta.getAttribute("content") || "";

    if (/og:image|twitter:image|twitter:image:src/i.test(property)) {
      registerValue(content, "image");
    }

    if (/og:video|twitter:player|twitter:player:stream/i.test(property)) {
      registerValue(content, "video");
    }
  });

  document.querySelectorAll("script").forEach((script) => {
    const text = script.textContent || script.innerText || "";
    extractMediaUrlsFromText(text).forEach((url) => registerValue(url, "unknown"));

    try {
      const parsed = JSON.parse(text);
      collectFromJson(parsed, "unknown", items);
    } catch {}
  });

  document.querySelectorAll("[style]").forEach((el) => {
    const style = el.getAttribute("style") || "";
    const matches = style.matchAll(/url\(["']?([^"')]+)["']?\)/g);

    for (const match of matches) {
      registerValue(match[1], "image");
    }
  });

  // scan computed styles for background-image set via CSS rules
  try {
    document.querySelectorAll('*').forEach((el) => {
      if (!(el instanceof Element)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const cs = window.getComputedStyle(el);
      if (!cs) return;
      const bg = cs.getPropertyValue('background-image') || '';
      const matches = Array.from(bg.matchAll(/url\(["']?([^"')]+)["']?\)/g));
      matches.forEach(m => registerValue(m[1], 'image'));
    });
  } catch (e) {}

  document.querySelectorAll("*").forEach((el) => {
    for (const attr of el.attributes) {
      if (
        attr.name.includes("src") ||
        attr.name.includes("href") ||
        attr.name.includes("url") ||
        attr.name.includes("poster")
      ) {
        registerValue(attr.value, "unknown");
      }
    }
  });

  // read page-injected JSON data if available
  try {
    const raw = document.documentElement.getAttribute('data-mediapack-pagejson');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed) {
        // collect from known fields
        if (parsed.sharedData) collectFromJson(parsed.sharedData, 'unknown', items);
        if (parsed.initialState) collectFromJson(parsed.initialState, 'unknown', items);
        if (Array.isArray(parsed.ldJson)) parsed.ldJson.forEach(v => collectFromJson(v, 'unknown', items));
      }
      // remove attribute to avoid stale data
      document.documentElement.removeAttribute('data-mediapack-pagejson');
    }
  } catch (e) {}

  return Array.from(items.values());
}

window.__mediaPackCollectMedia = collectMedia;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "COLLECT_MEDIA") {
    try {
      const media = collectMedia();
      console.log("[MediaPack] mídias encontradas:", media);

      sendResponse({
        media,
        title: document.title,
        host: location.hostname
      });
    } catch (error) {
      sendResponse({
        media: [],
        title: document.title,
        host: location.hostname,
        error: error.message
      });
    }

    return true;
  }

  return false;
});