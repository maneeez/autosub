# AutoSub mr.h

[English](README.md) | [Bahasa Indonesia](README.id.md)

![AutoSub mr.h panel in Premiere Pro](docs/screenshot.png)

AutoSub mr.h is an open-source Adobe Premiere Pro extension that generates automatic native captions using the Groq Whisper API.

It is built for video editors and clippers who caption short-form content every day and want the result as editable native captions inside Premiere Pro, not a separate SRT file to wrangle.

## Features

- Automatic transcription with Groq `whisper-large-v3-turbo` or `whisper-large-v3`
- Native Captions output on a new caption track, fully editable in Premiere Pro
- Karaoke Progressive Words mode, where caption text builds up word by word using real word timestamps
- Caption presets: Clean, TikTok, Reels, YouTube, Karaoke, and Natural
- Audio source selection per track, with Selected Clip, In to Out, and Entire Sequence ranges
- Indonesian by default, with English and Auto Detect available
- Optional API key storage protected by Windows DPAPI (CurrentUser)
- No FFmpeg, CapCut, After Effects, MOGRT, or manual SRT step required

## Requirements

- Windows 11
- Adobe Premiere Pro 26.3
- A Groq API key from your own account at https://console.groq.com/keys

## Installation

1. Download and extract the release zip.
2. Close Premiere Pro.
3. Double-click `INSTALL.bat`. Administrator rights and Node.js are not required.
4. Open Premiere Pro, then Window > Extensions (Legacy) > AutoSub mr.h v1.1.
5. Open a sequence, paste your Groq API key, and click Test Connection.
6. Pick the audio source, range, and preset, then click GENERATE CAPTIONS.

This is a local CEP extension, not a UXP `.ccx` plugin. The installer verifies file hashes with SHA256 and enables CEP PlayerDebugMode for the current user only when needed.

## API key safety

Your Groq API key stays on your machine. If you enable Remember, it is stored with Windows DPAPI for your user account. Never commit an API key to a repository or share it with anyone.

## Development

```bash
npm test
```

The test suite uses the Node.js built-in test runner (Node 18 or newer) and covers caption segmentation, word timing, the transcription pipeline, WAV preparation, and the panel controller.

## Project status

Version 1.1.0. Native Captions and Progressive Words are active. Graphic Text output and per-word highlight styling are not enabled yet, because no verified public Premiere Pro 26.3 API path exists for creating new graphic text with per-word styling without MOGRT. See `docs/API_CAPABILITIES.md` for details.

## Contributing

Issues and pull requests are welcome. Please open an issue first for large changes.

## License

MIT. See [LICENSE](LICENSE).
