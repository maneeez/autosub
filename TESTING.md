# AutoSub mr.h v1.1 — validation and host acceptance

The uploaded v1.0 is user-confirmed working. v1.1 is an incremental upgrade with automated regression coverage; a v1.1 Premiere runtime pass has **not** been claimed. Run the packaged tests with Node 18+: `node --test tests/*.test.js`.

| Case | Automated evidence | v1.1 Premiere / live Groq |
|---|---|---|
| Indonesian / English / Auto Detect | Word fixtures, adapter language mapping, unchanged Groq implementation | NOT TESTED live |
| Max Words 2 / 4 / 1–12 | Counts, text preservation, punctuation/pause tests | NOT TESTED live |
| Selected Clip / In-Out / Entire Sequence | Host mock matrix for all ranges and Selected/A1/A2 | NOT TESTED live |
| A1 / A2 isolation | Clone isolation and original track/mute preservation mock | NOT TESTED live |
| Nonzero clip start, Source In, 01:00 sequence timecode | Mapping once, range intersection, zero point preservation | NOT TESTED live |
| Word timestamps | Canonical word times retained, input not mutated, no synthetic words | PASS automated |
| Short orphan phrase | Rebalance permitted only within word/duration/pause constraints | PASS automated |
| Native Progressive Words | Four cumulative cues, correct times, same-frame coalescing, near-Out word | PASS serializer/model; NOT TESTED host playback |
| Progressive Words end-to-end | Real WAV conversion + mocked host/provider + actual cumulative SRT file | PASS simulated integration |
| Current-word vs progressive-color semantics | Pure data model with exact start/end, silence and outside-cue behavior | Renderer disabled; NOT TESTED in Premiere |
| Fade / Pop / Punch / Slide Up / Slide Down | UI and pipeline capability guards | Disabled; NOT TESTED in Premiere |
| Editable native Graphic Text / font / per-word style | Official API review in capability matrix | Disabled; NOT TESTED in Premiere |
| Key/429/size/timeout/offline handling | Existing mocked HTTP/error tests retained | NOT TESTED live |
| Cancel / cleanup | Success/failure/cancel pipeline tests and temp ownership | NOT TESTED during actual native export |
| 10-minute / 1500 words | Bound word counts, non-overlap, processing time budget | Native import/render performance NOT TESTED |
| Busy state / preset / unsupported control lock | Production controller in a minimal DOM mock | Visual CEP layout NOT TESTED |
| Windows install/update/uninstall/DPAPI | Static locations/manifest/backup/isolation guards | NOT TESTED on Windows |
| Save/reopen after deleting temporary SRT | Same native importer; listed as required acceptance gate | NOT TESTED in Premiere |

## Short acceptance run on Windows

1. Leave v1.0 installed. Close Premiere, extract v1.1 and run INSTALL.bat. Verify both menus exist. Open only **AutoSub mr.h v1.1** for this run.
2. Confirm migrated key/settings or paste your Groq key, then Test Connection. It must not create captions or upload audio. Disable Remember and verify only the v1.1 encrypted file is removed.
3. On a project copy, place a dialogue clip on A1 at 10 seconds, with Source In at 3 seconds. Set sequence In/Out to 11–14 seconds. Note a distinct word in the waveform.
4. Native Captions + Karaoke Off + Max Words 4: confirm the normal v1.0-style workflow, editable native track, correct word/sequence offset and no original clip/mute changes. Repeat Max Words 2, English, Auto Detect and A2.
5. Choose Karaoke preset, or Caption Motion > Progressive Words. Speak/use a known recording of **SAYA MAU PERGI SEKARANG**. Verify each prefix appears at the matching word start within ASR error and frame precision; prior words remain visible. A group becomes several editable caption cues, with no video-track graphic.
6. Verify Progressive Color / Graphic Text / Word Highlight / entrance animation controls remain disabled even after Generate, Cancel, or an API error. Changing Max Words after a preset must remain allowed.
7. Check sentence punctuation, long pauses, near-Out last words and a sequence displayed from 01:00:00:00. Progressive Words must not add an hour or apply Source In twice.
8. Test silent/empty ranges, missing selection, wrong key and a cancelled short request. Check current temp directory is cleaned and no job clone remains. Do not intentionally hammer the service to force 429.
9. Save, close and reopen the project after temp SRT deletion. Verify both ordinary and progressive captions remain editable and no required subtitle item is offline.
10. Run UPDATE.bat after closing Premiere; verify a retained backup under `%LOCALAPPDATA%\AutoSub_mrh_Backups\v1.1`. Run the **v1.1 UNINSTALL.bat**; verify v1.0 and its key/settings remain untouched. The new installer does not run the old v1.0 uninstaller.

Do not mark an actual Graphic Text, animation, color highlight or font test PASS merely because a settings or timing-model unit test passed.
