AutoSub mr.h v1.1 — incremental engineering handoff
==================================================

BASELINE / SCOPE
Input: uploaded AutoSub_mr.h_v1.0(3).zip, user-confirmed working on Windows 11,
Premiere Pro 26.3. Input SHA256:
0b240782794fe5c1a3a7bcb3e97b74dd8935daf76422d3d8777bd24965bbe80e
All files inspected, original manifest hashes verified; original 41 Node tests
passed before changes. Original ZIP is included as baseline/AutoSub_mr.h_v1.0.zip.
No v1.0 input/install directory is overwritten.

ARCHITECTURE
Keep CEP UI + Node + ExtendScript. Audio extraction/isolation, chunk overlap,
WAV conversion, Groq transport/provider, DPAPI and native caption import remain
the existing implementation. No rewrite to UXP/Hybrid, no private QE text hacks,
MOGRTs, rendered text, AEP, GUI automation or project XML surgery.

Graphic Text is gated off because no supported public 26.3 authoring path for
native text clips/ranges was verified. Existing ComponentParam keyframe APIs
are real; they do not provide the missing text factory/style contract. See
API capability matrix for each requested field and official evidence.

Native Progressive Words is a genuine fallback: multiple timed native caption
cues per segmented group, each containing the cumulative text. It uses the same
SRT import + createCaptionTrack call, no graphics API. Progressive Color and
current-word color/scale do NOT have a renderer. Pure timing-state tests for
those concepts must never be described as proof of a Premiere feature.

FILES / CHANGES
extension/core/word-timing.js
  Canonical cue words {text,start,end}, unchanged real sequence-relative times.
  stateAt() is a pure timing-model utility, not an enabled graphic renderer.
extension/core/captions.js
  Existing segmentation/SRT/chunk functions retained. Groups retain canonical
  words, and a bounded lookahead rebalances short orphan tails without crossing
  strong punctuation/silence. Max Words 1–12 and max duration remain hard.
extension/core/caption-presets.js
  Clean/TikTok/Reels/YouTube/Karaoke, plus preserved Natural. Presets populate
  editable initial settings; native Karaoke selects Progressive Words clearly.
extension/core/native-output.js
  Off returns the same cue array. Progressive Words creates cumulative states
  at real word starts, bounded by group, with same-frame start coalescing.
extension/core/motion-settings.js
  Validated preset preferences, 2–20 frames, colors, scale, and mutually exclusive
  highlight/karaoke. Native effective state has animation/highlight off.
extension/core/capabilities.js
  Single source of support flags + early backend guards. Unsupported graphics,
  effects, or progressive color requests fail before upload/clone creation.
extension/core/pipeline.js
  Minimal additions: early capability check, Processing words progress/yield,
  canonical segmentation -> native-output builder. Existing audio/chunk/import/
  cleanup order retained. Critical import commit still disables cancellation.
extension/js/main.js, extension/index.html, extension/css/style.css
  Existing dark panel layout extended with collapsible CAPTION MOTION. Unsupported
  controls remain disabled after busy/unlock, including HTTP failure. Only Groq
  appears in provider UI. No fake Applying animation/highlights progress phase.
extension/core/settings.js
  Same DPAPI wrapper and settings flow, own v1.1 data root and allowlisted new
  nonsecret settings. Installer migrates encrypted legacy key/preferences once.
extension/core/temp.js
  Cleanup implementation unchanged except separate v1.1 temp root.
extension/core/bridge.js, extension/jsx/host.jsx
  Host/bridge code is byte-identical after replacing the namespace back to v1.0.
  Only _autoSubMRH -> _autoSubMRH11 changes, preventing cross-panel job collisions.
extension/CSXS/manifest.xml
  Same CEP runtime/options; new bundle ID com.mrh.autosub.v11, version 1.1.0,
  menu AutoSub mr.h v1.1. v1.0 remains installed under its own bundle ID.
installer/*.ps1 and launchers
  Install side-by-side; updates retain previous v1.1 extension backup. Never
  remove v1.0. Per-user flags only, no permanent PowerShell policy modifications.

BYTE-IDENTICAL RUNTIME MODULES (asserted against uploaded-file hashes)
core/credentials.ps1, errors.js, presets.js, transport.js, wav.js;
providers/groq.js, index.js, deepgram.js, google.js, openai.js.
Host audio/caption code and bridge differ only in namespace. Original hashes
are in docs/V1_0_FILE_HASHES.json; machine-readable delta in docs/CHANGES.json.

TIMING CONTRACT
Provider: {text, words:[{word,start,end}]} in chunk-relative seconds.
appendChunk: adds actual rendered sequence start once, retains existing overlap
ownership/dedup logic. No sourceIn/display-zero-point adjustment is added later.
Canonical group:
{
  text: 'SAYA MAU PERGI', start: 10.20, end: 11.50,
  words: [
    {text:'SAYA',start:10.20,end:10.50},
    {text:'MAU',start:10.52,end:10.80},
    {text:'PERGI',start:10.82,end:11.50}
  ]
}

Native group boundaries can be clipped/extended by existing segmentation rules;
word timestamps remain the original mapped values. Off uses group-level SRT.
Progressive Words uses the same canonical structure and sequence timebase.
No segment-to-word timing estimate, proportional spacing, or entrance-animation
time shift is introduced. Individual ASR word times remain estimates by Groq.

FRAME AND KARAOKE SEMANTICS
Progressive Words = cumulative visible text at word START. Hold through pauses
until next word or group end. Real word times remain unchanged. Native display
uses nearest frame, bounded by the group; same-frame starts are coalesced and
near-Out final words clamp to the last available frame. Subframe word events
cannot be separately visible in Premiere. First/last partial-range boundaries
may retain subframe SRT values for the importer to quantize.
Progressive Color pure model = all words whose start has passed stay colored.
Current-word pure model = active only on [word.start, word.end); gaps clear it.
Only Progressive Words has an enabled Premiere output. Animation/Highlight/
Progressive Color must remain gated until real host authoring is implemented.

Presets may show disabled graphic preferences. effective() strips animation/
highlight from native output and permits only Off/Progressive Words. The UI
maps Karaoke preset explicitly to native Progressive Words; unsupported color
is never silently rendered as if it worked. User overrides segmentation remain
editable and persisted. There is no automated transcript spelling replacement.

PERFORMANCE
No extra HTTP requests, transcript reparsing, per-word temp files or graphics.
One SRT and one native import for the result. Cumulative strings are bounded by
Max Words <=12; canonical words are shared between progressive output states.
A 10-minute synthetic fixture of 1500 words is covered by the regression suite.
This measures JS processing, not actual Premiere rendering/import performance.
Native synchronous export still can block Premiere, as in working v1.0.

SECURITY / TRANSACTIONS
Keys stay in memory or DPAPI ciphertext, never source/log/command-line args.
HTTPS endpoint remains fixed to api.groq.com. No tracking or third-party media
upload. Registry changes are limited to HKCU CEP 11/12 debug flags needed for
unsigned CEP, skipped if already set; failed installs attempt restoration.
Installer copies v1.0 prefs and encrypted key once to a different root. Forget
key in v1.1 does not touch v1.0 or cause repeated migration on each startup.
Update backup keeps extension code, not plaintext credentials. Uninstall touches
only v1.1 extension/settings/temp; backup and v1.0 are preserved.
Existing clone/finally cleanup and commit behavior is unchanged. No graphics
transaction is entered: unsupported output fails before host mutation.

INSTALL LOCATIONS
Extension: %APPDATA%\Adobe\CEP\extensions\AutoSub_mrh_v11
Data:      %APPDATA%\AutoSub mr.h v1.1
Temp:      %TEMP%\AutoSub_mrh_v11\job_<id>
Backups:   %LOCALAPPDATA%\AutoSub_mrh_Backups\v1.1\<timestamp_id>
Legacy roots are read once by installer, never written/deleted.

BUILD / TEST
No build/npm install needed to use the panel. extension/ is complete source.
For developers with Node >=18: node --test tests/*.test.js
For syntax/resources/version/ZIP assembly: python tools/package_release.py
Run packaging from the project root or pass its root as argument. Python uses
standard library only; it invokes installed Node for tests/static JS checks.
Runtime code targets the existing CEP Node integration; dev node:test is not
shipped as a runtime dependency. No browser/polyfill dependency is missing.

VALIDATION HONESTY
TEST_REPORT.txt splits PASS, FAIL, NOT TESTED. Node tests run real code and WAV
conversion, while Premiere, HTTP and UI DOM are mocks. Windows installer/DPAPI,
actual voice recognition and Premiere save/reopen are not executed here.
Graphic Text and word-color/scale test cases are not claimed as host PASS.
Chromium was unavailable for visual browser QA; the existing CSS was retained
and controller wiring tested with a small DOM simulation. No rendered panel
screenshot is claimed as a Premiere screenshot.

Known existing limitations remain: native synchronous render, complex solo/
submix/effect routing QA, mid-process effect edits not captured by full state
hash, crash cleanup, and caption save/reopen after temp SRT cleanup. See the
install README and TESTING.md for host acceptance checks.
