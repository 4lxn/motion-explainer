# Changelog

All notable changes. Versions follow [semver](https://semver.org): a scene that builds clean keeps building clean within a major version.

## [Unreleased]

## [2.0.0]

**Pause at a claim and see where it came from.** In the [narrated gear experiment](https://4lxn.github.io/motion-explainer/idler-gears.html), watch the middle gear change from 20 teeth to 32. [Open step 5](https://4lxn.github.io/motion-explainer/idler-gears.html?fuentes#5) to see why the output speed stays the same. The calculation, references and animation travel together in a single offline HTML file.

### For viewers

- Press **R** or tap **Sources** to pause playback and narration. Inspect the current step's claims, read the reasoning behind an inference or download the full Markdown table. Share a link such as `?fuentes#5` to open that exact view.
- See what the author marked as verified, inferred or unverified. Unverified material needs explicit permission and a reason. Tagged drawings have a dashed outline, and the status stays visible when captions are hidden.
- Explore [11 interactive examples](https://4lxn.github.io/motion-explainer/), including a [25-tile visual proof](https://4lxn.github.io/motion-explainer/odd-squares.html), [two simulated deployments](https://4lxn.github.io/motion-explainer/showcase.html) and the same narrated Access tour in [English](https://4lxn.github.io/motion-explainer/what-is-access.html) and [Spanish](https://4lxn.github.io/motion-explainer/que-es-access.html). Each example links to an editable scene and a specific step's evidence.

### For authors

- Set detail, research depth, graphic style and permission for unverified material in one form. The skill asks one follow-up about the learning goal and supports plain text when a form is unavailable.
- Cite steps and individual elements at [four research levels](REFERENCE.md#research-detail-and-graphics). Level 0 uses supplied material. Level 3 asks for independent sources, precise locations and reproducible calculations. The engine validates the fields. Authors are responsible for reading the sources and checking the conclusions.
- Start with `motion new experiment gears`, `motion new puzzle proof` or `motion new ruedas evidence`. Choose among four graphics presets, draw moving gears, use 24 new SVG icons and compose a separate portrait layout with `Motion.portrait`.
- Embed local PNG, JPEG, GIF, WebP and SVG images. The build reports missing files, unsupported formats and remote URLs. Image elements can carry their own citations.
- Export claims with `motion sources lesson.html`, or set `MOTION_CLAIMS=1` during a build to write the HTML and table in one browser run. Preview a step with `MOTION_VIEWPORT`, `MOTION_GRAPHICS` and `MOTION_SOURCES`.
- [Record a video](REFERENCE.md#video-motion-record) with `motion record lesson.html clip.mp4 2-4`. MP4 and WebM can carry narration. GIF is silent. `motion doctor` reports whether the optional recording and voice tools are ready.

### Playback and reliability

- Spanish narration defaults to 0.88× speed, keeps sentences together and uses the voice model's phoneme conventions. The voice pipeline drops the chorus, echo and treble effects. The player keeps narration in sync when changing voices.
- Camera moves continue from the current view when interrupted. Pinch zoom follows the gesture, arrow labels yield to passing packets and static holds reuse the rendered SVG.
- A failed lint leaves the previous HTML and claim table intact. Recording writes to a temporary output before replacing a video. Chrome scratch files stay in the temporary directory, including on Linux systems with long temporary paths. An early browser exit now reports the exit code or signal.

### Upgrading from 1.x

1. Update the skill or CLI. Existing HTML files keep their embedded player. Rebuild from `.scene.js` to use the v2 controls and sources panel.
2. Untagged scenes still build and display a missing-source status. Adding evidence fields opts the scene into validation. If you already use fields such as `estado` or `fuente` for other purposes, check them against the [evidence schema](REFERENCE.md#evidence-on-a-step-or-element). Set `MOTION_REQUIRE_SOURCES=1` when you want builds to reject untagged scenes.
3. Run `motion voice` again to pick up the new narration or changed text, then rebuild. Voice generation and video export remain optional. The core build still uses Bash, OpenSSL and Chrome or Chromium.

## [1.5.0] - 2026-10-08

### Added
- Lint checks zoomed-in insides (`minZoom`): text must fit its box, an inside must not stick out of the element it
  sits in, insides of the same element must not overlap, and arrows among them must not pass through boxes.
- Lint warns when an arrow is drawn under the box it sits inside (and so is hidden), with the fix.
- `layer` is documented: drawing order from 0 (back) to 3 (front).
- `examples/login-flow`: a rich-visuals example from one prompt (hud theme, terminal, icons, zoom, chart, flow hand-offs), with a live demo and a README prompt row.

### Changed
- Zoomed-in arrows draw on the box layer, so they show over the box they sit in instead of hiding under it.
- Example scenes must build with zero warnings; `test/run.sh` fails otherwise.

### Fixed
- A flow packet's glow was clipped to a square when zoomed in.

## [1.4.0] - 2026-10-08

### Added
- Narrated demos: *What is Microsoft Access?* (English) and *¿Qué es Microsoft Access?* (Spanish, three voices), with their scenes in `examples/`.

### Changed
- Flow packets no longer vanish at a component and reappear on the next arrow. When two arrows meet at a component (one multi-arrow flow, or two flows under 2.5 s apart), the packet glides inside, waits while the component's outline fills like a progress ring from where it entered, and glides out onto the next arrow.
- A packet pops out of its source with a small ring, and lands by shrinking into the target with a ripple and a short glow.
- README rewritten: how a request goes, prompts to try, narration languages and voice setup, FAQ.

## [1.3.0] - 2026-10-07

### Added
- Several voices per explainer: `motion voice <scene> a,b,c` renders each, and the player shows a voice picker.
- Native voices per language: with no voice given, Spanish narration gets `ef_dora`, `em_alex` and `em_santa`;
  English gets `af_heart`. Language comes from the scene's `lang` or is detected from the narration.
- A short pause between sentences in narration.

### Changed
- Spanish narration uses Latin American pronunciation (`es-419`) by default; `lang: 'es-es'` for Castilian.
- `motion voice` refuses a voice from another language (it would read with a foreign accent) and names the native ones.
- Narrated steps move on when the voice ends, without an extra silent reading pause.

## [1.2.0] - 2026-10-07

### Added
- `examples/dns-resolution`: an explainer the skill made from one prompt, unedited, with a live demo.

### Changed
- The contact sheet (`motion shot` with no step) shows each step's full narration instead of cutting it at three lines.

### Fixed
- `motion shot f.html 99` silently showed the last step; out-of-range steps now fail with the valid range.
- Shot paths no longer contain `//` when `TMPDIR` ends in a slash.

## [1.1.1] - 2026-10-07

Found by an independent verification pass.

### Fixed
- Scenes with Windows (CRLF) line endings failed with a misleading CSP error. The build now hashes the text the browser sees.
- `motion new some/dir/name` failed with a raw bash error when the folder did not exist; it now creates it.
- A missing Chrome printed two errors, the second with wrong advice; now one message that points at `motion doctor`.
- `test/run.sh` stops early with a clear message when `node` or `python3` is missing.
- Docs no longer assume the git-clone path for `motion doctor` and the voice setup; plugin installs are covered.

## [1.1.0] - 2026-10-07

### Added
- `motion new <name> [template]`: start a scene from a two-box starter or from an example (`architecture`, `algorithm`, `idea`, `story`). Never overwrites.
- `motion doctor`: checks Chrome, `openssl`, an end-to-end build and the optional voice setup, with a fix line for each failure.
- `motion --version` and a `VERSION` file.
- Install as a Claude Code plugin: `/plugin marketplace add 4lxn/motion-explainer`.
- `MOTION_CHROME` to point at any Chrome or Chromium; Linux paths are found automatically.
- `MOTION_SCALE=2` for retina-resolution `motion shot` PNGs.
- CI on Ubuntu and macOS; issue templates; CONTRIBUTING.md.

### Changed
- Lint errors suggest the closest valid name: `unknown type 'bxo'. Did you mean 'box'?` (types, verbs, ids, arrow endpoints, icons, eases).
- JavaScript errors in a scene report `<scene>.scene.js:<line>` instead of a line in the built HTML.
- `motion`, `motion help` and `--help` print usage on stdout and exit 0; an unknown command is named and exits 2.
- SKILL.md finds its files through `${CLAUDE_SKILL_DIR}`, so it works from any install location, and starts scenes with `motion new`.

### Fixed
- `motion open file.html 12` opened a 12x12 window; sizes must be `WIDTHxHEIGHT`.
- Built pages requested `/favicon.ico` (a 404 on most hosts).
- A scene with no steps crashed the player at boot; it now says what is missing.

## [1.0.0] - 2026-10-07

First public release: scene engine and player, `motion build / check / shot / open / voice`, four examples, tests.

[Unreleased]: https://github.com/4lxn/motion-explainer/commits/main/
[2.0.0]: https://github.com/4lxn/motion-explainer/pull/13
[1.5.0]: https://github.com/4lxn/motion-explainer/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/4lxn/motion-explainer/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/4lxn/motion-explainer/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/4lxn/motion-explainer/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/4lxn/motion-explainer/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/4lxn/motion-explainer/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/4lxn/motion-explainer/releases/tag/v1.0.0
