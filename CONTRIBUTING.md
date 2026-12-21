# Contributing

Issues and pull requests are welcome. For a bug, include the smallest scene that shows it and the output of `bin/motion doctor`.

## Run the tests

```sh
bin/motion doctor   # Chrome found, openssl found, a starter scene builds
test/run.sh         # lints every example and tests the player, CLI, narration and exports
node tools/gallery.mjs --check  # verify the committed demos against a fresh build
```

The tests also need Node.js 16 or newer and `python3` with NumPy for the voice routing checks. Install `ffmpeg` and `ffprobe` to run the export tests. CI runs `test/run.sh` on Ubuntu and macOS for every push and pull request.

## Updating the gallery

Edit the scenes in `examples/`, then run `node tools/gallery.mjs` to rebuild the offline pages. The script reuses the audio embedded in the existing demos, so engine changes need no model download. For a narration edit, run `bin/motion voice examples/<name>.scene.js` first. Review the relevant thumbnail in `docs/previews/`, the step links in `docs/index.html` and the README images when a scene changes. Run `node tools/gallery.mjs --check` before committing. It checks the built pages, narration coverage, thumbnails and links to each scene and its evidence.

## Where things live

| Path | What |
|---|---|
| `SKILL.md` | the workflow for Claude Code, Codex and other agents |
| `REFERENCE.md` | the scene format: elements, actions, camera, voice |
| `bin/motion` | the CLI for building, checking, inspecting and exporting lessons |
| `engine/evidence.js` | validate declarations and format the sources panel and Markdown table |
| `engine/player.js` | compile a scene to tweens, paint SVG, lint, the player controls |
| `engine/player.css`, `engine/icons.js` | player styles, icon paths |
| `examples/` | starter scenes; `motion new <name> <template>` copies them |
| `test/` | `run.sh` and the in-page tests it injects |

## House rules

- **Keep the core dependency-free.** The engine is plain JS and the CLI supports Bash 3.2. Narration and video export stay optional.
- **Built pages stay offline.** The CSP is `default-src 'none'` with hashed inline blocks. Nothing loads from the network.
- **Every lint message says what to do.** Name the element or step, the problem, and the fix or closest valid name.
- **Change the engine, add a check.** Extend `test/run.sh` or one of the `*.test.js` files with the smallest check that fails without your change.
- Update `CHANGELOG.md` under "Unreleased".
