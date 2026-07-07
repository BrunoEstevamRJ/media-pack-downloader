# MediaPack Downloader

![Demo](docs/demo.gif)

MediaPack Downloader is a Chromium-based browser extension that detects media available on the current webpage and allows users to download files individually or in bulk.

---

## ✨ Features

- Detect images from the current page
- Detect videos
- Detect audio files
- Preview images and videos directly in the popup
- Download individual media
- Bulk download all detected media
- Detect media from:
  - `src`
  - `srcset`
  - `poster`
  - `data-*`
  - CSS `background-image`
  - Embedded JSON (LD+JSON)
- Automatic duplicate removal
- Support for dynamically loaded pages

---

## 📦 Installation

1. Open a Chromium-based browser (Chrome, Edge, Brave, etc.).
2. Navigate to:

```
chrome://extensions
```

3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the project folder.

---

## 🚀 Usage

1. Open any webpage containing images or videos.
2. Click the **MediaPack Downloader** extension.
3. Click **Detect Media**.
4. Download individual files or click **Download All**.

Downloaded files are organized as:

```
MediaPack/<host>/<page-title>/
```

Example:

```
MediaPack/
└── imgur.com/
    └── Funny Cats/
        ├── media-001.jpg
        ├── media-002.webp
        └── media-003.mp4
```

---

## 📸 Screenshots

Coming soon.

---

## 🗂 Project Structure

```
src/
├── background/
│   └── background.js
│
├── content/
│   └── content.js
│
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
│
└── utils/
    ├── downloader.js
    └── media.js
```

---

## 🛠 Built With

- JavaScript (ES6)
- Chrome Extensions API (Manifest V3)
- HTML5
- CSS3

---

## 🗺 Roadmap

- [x] Image detection
- [x] Video detection
- [x] Audio detection
- [x] Preview images
- [x] Preview videos
- [x] Individual download
- [x] Bulk download
- [ ] Download queue
- [ ] Progress indicator
- [ ] Search media
- [ ] Filter by media type
- [ ] Detect media size
- [ ] Export media list
- [ ] Settings page
- [ ] Site-specific parsers

---

## ⚠ Known Limitations

Some websites use protected streaming technologies (HLS, DASH, DRM) or `blob:` URLs.

Those resources may require site-specific parsers or may not expose downloadable URLs through the DOM.

---

## 🤝 Contributing

Contributions are welcome!

If you find a bug or have an idea for a new feature, feel free to open an Issue or submit a Pull Request.

---

## 📄 License

This project is licensed under the MIT License.