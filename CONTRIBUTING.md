# Contributing

Thanks for your interest in AutoSub mr.h.

## Reporting bugs

Open an issue with the bug report template. Include your Premiere Pro version, Windows version, the preset and audio source you used, and what happened versus what you expected. Never paste your Groq API key into an issue.

## Suggesting features

Open an issue with the feature request template and describe the editing workflow it would help.

## Pull requests

1. Fork the repository and create a branch.
2. Keep changes small and focused.
3. Run `npm test` and make sure all tests pass.
4. Describe what changed and why in the pull request.

## Development

```bash
npm test
```

Node.js 18 or newer is required for the test suite. The extension itself runs inside Premiere Pro as a CEP panel and does not need Node.js at runtime.
