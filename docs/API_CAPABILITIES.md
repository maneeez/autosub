# Premiere 26.3 capability decision — AutoSub mr.h v1.1

Checked 2026-10-01 against Adobe's public references. This is a documentation review, not an inspection of a running Premiere installation. Newer/beta API additions are not treated as 26.3 capabilities. The uploaded v1.0 workflow is user-confirmed working; the v1.1 upgrade needs a fresh host acceptance run.

| Requested capability | Evidence / boundary | v1.1 behavior |
|---|---|---|
| Native caption creation | Existing uploaded CEP bridge uses `importFiles` then `createCaptionTrack(projectItem, 0, SUBTITLE)` | Preserved; no new authoring API introduced |
| Create new editable Graphic Text without MOGRT | `SequenceEditor` documents insertion of an existing ProjectItem, cloning track items and MOGRT insertion; no native text-layer factory in the inspected surface | **Disabled**; no verified supported implementation found |
| Source Text, font, size, fill, stroke, alignment | Generic parameter access is not a documented native text document/range contract. Existing CEP text/MOGRT JSON manipulation cannot establish a supported non-MOGRT text authoring path | Automatic style controls disabled; native captions remain manually editable in Premiere |
| Position / Scale / Opacity | Existing component parameters may support keyframes; support must be queried per parameter | Keyframing itself exists, but cannot supply the missing generated text clips; no caption entrance animation is applied |
| Fade / Pop / Punch / Slide Up / Slide Down | Public `ComponentParam` supports keyframe actions and `Keyframe` supports temporal interpolation on compatible existing parameters | Preferences shown disabled; no fake animation implementation |
| Partial-word color / scale | No stable text-range authoring/layout contract identified in the inspected 26.3 surface | Word Highlight and Progressive Color disabled |
| Overlay fallback on V2/V3 | Still requires native text creation plus accurate font/text-range geometry and stable positioning | Not implemented; native layer creation/layout prerequisites are missing |
| Karaoke Progressive Words | Existing SRT native-caption route can import consecutive timed text cues with increasing word prefixes | **Implemented** as successive native caption cues, using real word starts |
| Karaoke Progressive Color | Would require supported text-range coloring or a stable overlay solution | Disabled |
| Native caption motion/per-word keyframes | CaptionTrack reference exposes track naming, items and mute; does not document per-word style animation | Disabled |
| Hybrid/C++ | UXP hybrid support alone does not supply a documented text-authoring suite | No migration or compiled addon added |

## The native Progressive Words fallback

This is a functioning output transformation, not an animation preview:

- Canonical cue: `SAYA MAU PERGI SEKARANG`, containing original word timestamps.
- Native cue 1: `SAYA`, from word 1 start to word 2 start.
- Native cue 2: `SAYA MAU`, from word 2 start to word 3 start.
- Native cue 3: `SAYA MAU PERGI`, from word 3 start to word 4 start.
- Native cue 4: `SAYA MAU PERGI SEKARANG`, until the caption group's end.

The resulting SRT is imported automatically via the unchanged native-caption call. There is no manually exported subtitle file, MOGRT, rendered text, or graphics video track. Each state is a normal editable caption cue, so later editing one state does not automatically update other states. A four-word group may therefore become four caption clips.

Frame precision is a host display constraint, not inferred speech timing. Original word times stay untouched in `cue.words`; native display starts are quantized to the sequence frame duration. Starts that fall in the same frame are combined. Partial-range boundaries remain bounded by the group, and a final word very near Out is kept in the last available frame. Subframe distinctions cannot be displayed by Premiere. This behavior needs visual acceptance in the target Premiere build.

## Official sources and interpretation

1. [SequenceEditor](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/sequenceeditor): existing-item insertion/clone actions and MOGRT insertion. A new native text factory is absent from this inspected reference. Absence is a reason to disable this implementation, not proof that no future/private API can exist.
2. [Project](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/project): public project creation/import/management surface; no documented native text-document factory identified.
3. [ComponentParam](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/componentparam): per-parameter keyframe support, keyframe creation, time-varying and interpolation actions exist. A generic string parameter must not be assumed to be Source Text.
4. [Keyframe](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/keyframe): parameter values, time position and temporal interpolation; does not establish per-character text styling.
5. [VideoClipTrackItem](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/videocliptrackitem): clip timing and component-chain access operate on existing clips, not a new text-layer factory.
6. [VideoFilterFactory](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/videofilterfactory): creates video filter components by match name; not a public graphic text generator.
7. [CaptionTrack](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/captiontrack): caption-track inspection/naming/mute; no documented per-word animation authoring.
8. [Premiere UXP changelog](https://developer.adobe.com/premiere-pro/uxp/changelog/): the inspected 26.3 section does not announce a native text authoring/range API. Later additions are not backported by assumption.
9. [Adobe staff clarification on CEP text access](https://community.adobe.com/questions-729/scripting-cannot-set-text-to-essential-graphics-via-a-script-1386948): historical explanation that the relevant API was intended for AE-created MOGRTs. This is corroboration about the older CEP route, not the sole evidence for a 26.3 decision.

The panel phrase “Not supported by current Premiere API” is scoped to the verified public 26.3 workflow under the project's no-MOGRT constraints. Unsupported requests also fail at the pipeline boundary before uploading audio or creating a temporary sequence. Merely enabling a disabled HTML option cannot activate an unimplemented renderer.
