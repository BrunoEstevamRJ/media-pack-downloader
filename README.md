# MediaPack Downloader

MediaPack Downloader is a Chromium-based browser extension that detects media available on the current page and allows users to download files individually or in bulk.

## Features

- Detect images, videos, and audio files from common HTML attributes (`src`, `srcset`, `poster`, `data-*`).
- Detect CSS background images.
- Parse embedded JSON (LD+JSON and common global variables used by modern websites).
- Preview images and videos directly in the popup.
- Download individual files or entire collections.
- Fallback mechanisms for dynamic pages using content scripts and `chrome.scripting.executeScript`.

## Installation

1. Open a Chromium-based browser (Chrome, Edge, Brave, etc.).
2. Navigate to `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the `media-pack-downloader` folder.

## Usage

1. Open any webpage containing media.
2. Click the **MediaPack Downloader** extension.
3. Click **Detect Media**.
4. Download individual files or use **Download All**.

Downloaded files are organized as:

```
MediaPack/<host>/<page-title>/media-001.<ext>
```

## Project Structure

```
src/
├── background/
├── content/
├── popup/
└── utils/
```

## Development

Reload the extension after each modification:

```
chrome://extensions
```

Then click **Reload**.

## Known Limitations

- Some websites use protected streaming (HLS/DASH).
- Some media are exposed only through blob URLs.
- Dynamic websites may require custom parsers.

## Roadmap

- [x] Media detection
- [x] Preview support
- [x] Bulk download
- [ ] Download queue
- [ ] Progress indicator
- [ ] Media filters
- [ ] Search
- [ ] Site-specific parsers
- [ ] Settings page

## Contributing

Contributions are welcome!

Feel free to open an Issue or submit a Pull Request.

## License

MIT