<div align="center">

# motion-explainer

**Pause, step through a motion-graphics explanation and inspect the evidence behind it.**

A skill for Claude Code, Codex and other agents that can read [SKILL.md](SKILL.md).<br>One offline HTML file, with optional narration in English or Spanish.

[**▶ Live demos**](https://4lxn.github.io/motion-explainer/) · [**Install**](#install) · [Prompts to try](#prompts-to-try) · [Narration](#narration-english-and-spanish) · [Scene format](REFERENCE.md)

[![test](https://github.com/4lxn/motion-explainer/actions/workflows/test.yml/badge.svg)](https://github.com/4lxn/motion-explainer/actions/workflows/test.yml)
[![release](https://img.shields.io/github/v/release/4lxn/motion-explainer?color=0a84ff)](https://github.com/4lxn/motion-explainer/releases)
[![MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<a href="https://4lxn.github.io/motion-explainer/login-flow.html"><img src="docs/demo.webp" alt="A motion-explainer animation of a login: a terminal types a curl call, a packet passes through the API gateway, the camera zooms inside the auth service, a latency chart shows bcrypt dominating" width="820"></a>

<sub>Made from one prompt. Click to play it yourself: pause, step, zoom.</sub>

</div>

## Inspect a claim while watching

Choose detail (brief, medium or deep), research (0–3), graphics (basic, medium, rich or extra rich) and whether visibly marked unverified information is allowed. The skill then asks one question about what you want to understand. A text form works when a host has no form tool. Default choices are medium detail, a quick source check, medium graphics and no unverified claims.

Press **R** to pause the animation and see the current sources. The author distinguishes direct evidence, inferences with their reasoning, and unverified claims with a reason. Unverified visuals carry a dashed outline when tagged. The header downloads the full table. **Esc** returns to the player. The player checks evidence fields and never certifies a claim by itself.

Try the [gear lesson](examples/engranajes.scene.js) locally. Each preset uses the same timeline, so the 18-tooth input always turns three times per revolution of the 54-tooth output.

```sh
bin/motion new gears evidence
MOTION_REQUIRE_SOURCES=1 MOTION_CLAIMS=1 bin/motion build gears.scene.js
MOTION_GRAPHICS=basico bin/motion shot gears.html 4
MOTION_GRAPHICS=extra-rico bin/motion shot gears.html 4
MOTION_SOURCES=1 MOTION_VIEWPORT=390x844 bin/motion shot gears.html 3
```

See [research, detail and graphics](REFERENCE.md#research-detail-and-graphics) for the exact source requirements. Level 0 works from existing material, level 1 checks each gap, level 2 compares independent sources and level 3 checks precise locations and calculations. Web search is optional. When documents are unavailable, the skill reports the gap.

## Example prompt

**Input**

```text
/motion-explainer Explain a login flow. Icon on every box, a terminal mockup for the curl call,
a latency chart, zoom into the auth service, hud theme.
```

**Output** · [**▶ Watch it**](https://4lxn.github.io/motion-explainer/login-flow.html) (previous hosted version) · [current scene source](examples/login-flow.scene.js)

| Step | What happens |
|---|---|
| 2 | A terminal types the `curl` call |
| 3 | The request packet passes **through** the API gateway (its outline fills like a progress ring) on its way to the auth service |
| 4 | The camera zooms **inside** the auth service: rate limit → bcrypt → sign JWT |
| 5 | The packet goes into the users database and comes back with the password hash |
| 6 | The simulated latency chart allocates 250 ms to bcrypt in this legacy setup |
| 7–8 | A signed token travels back. The service validates the token and checks authorization on later requests |

**What Claude did in between**

```text
1. storyboarded 9 steps and checked the facts
2. wrote the scene, built it, linted it in headless Chrome (overlaps, text that doesn't fit, hidden arrows)
3. screenshotted every step and fixed what looked wrong
4. opened the player
```

The [DNS example](examples/dns-resolution.scene.js) uses a simulated lookup with reserved addresses and illustrative timings.

## Why it's different

| | What it means for you |
|---|---|
| **Viewer controls** | Play, pause, step with `←` `→`, scrub, change speed. Viewers go at their own pace. |
| **Zoom into anything** | Scroll or pinch to zoom, drag to pan, double-click a box to fly into it. Boxes can hold detail that only appears up close. |
| **One HTML file** | The engine, scene and narration are embedded. Playback is offline, and external source links open only when selected. Email it, attach it to a PR, open it offline. |
| **Checks its own work** | Every build is linted for overlaps, text that doesn't fit, arrows through boxes and off-canvas elements. The skill asks the author to inspect each step and check the claim table. |
| **Narrated, offline** | Local [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) voices in English and Spanish, with a voice picker in the player. Nothing leaves your machine. |

<div align="center">
<img src="docs/sheet.webp" alt="Contact sheet: all 9 steps of the login explainer" width="820">
<br><sub>Every step of the login explainer at a glance (<code>motion shot</code>): the sheet Claude reviews before showing you.</sub>
</div>

## Install

**Needs:** macOS or Linux, Google Chrome or Chromium, `bash`, `openssl`. Nothing from npm or pip.

**Plugin** (Claude Code keeps it updated). In Claude Code:

```text
/plugin marketplace add 4lxn/motion-explainer
/plugin install motion-explainer@motion-explainer
```

**Or git clone** (update with `git pull`):

```sh
git clone https://github.com/4lxn/motion-explainer ~/.claude/skills/motion-explainer
```

For [Claude Code](https://code.claude.com/docs/en/skills), choose the plugin or the local installation. [Codex](https://developers.openai.com/codex/skills/) can discover a symlink to the same skill folder under `~/.agents/skills/`. If using a different host, point it to `SKILL.md` and keep `bin/`, `engine/`, `examples/` and `tools/` alongside it. The command-line tools can also be used directly.

Try this prompt.

```text
/motion-explainer how TCP's three-way handshake works
```

Or just say *"animate this architecture"* or *"explícamelo con una animación"*.

<details>
<summary><b>Something not working?</b></summary>

Run `motion doctor` (plugin installs put `motion` on Claude's PATH) or `~/.claude/skills/motion-explainer/bin/motion doctor` (git clone). It checks Chrome, `openssl` and an end-to-end build, and prints the fix for anything missing.

- **Chrome somewhere unusual:** `export MOTION_CHROME="/path/to/chrome-or-chromium"`
- **Windows:** run it inside WSL with Chromium installed. The built HTML plays in any browser on any OS.
- **Ubuntu 24.04 CI or containers:** headless Chrome needs its sandbox allowed: `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0` (this repo's CI does the same).
</details>

## Prompts to try

| You want | Ask |
|---|---|
| How a system works | *"/motion-explainer how a request reaches our API: load balancer, auth, cache, database"* |
| An algorithm, step by step | *"animate quicksort on [7, 2, 9, 4, 1, 8]"* |
| An idea that changes over time | *"show why retries without jitter overload a server after an outage"* |
| What went wrong | *"walk through yesterday's outage as an animation, failure path first"* |
| Lots of graphics, quickly | *"make it cinematic: how a CDN serves an image"* (rich mode: every step gets a graphic) |
| Your own screenshots | *"explain this dashboard using ./dashboard.png, zoom into the alerts panel"* (embedded with an `image` element) |
| Lots of graphics | *"explain a login flow: icon on every box, a terminal mockup for the curl call, a latency chart, zoom into the auth service, hud theme"* ([result](https://4lxn.github.io/motion-explainer/login-flow.html)) |
| A product or tool | *"explain what Microsoft Access is and its main features, narrated in Spanish"* |
| Onboarding | *"explain our deploy pipeline to a new engineer, with a step for every stage"* |

Graphics are used only where they carry meaning, unless you name them: icons, charts, terminal / browser / phone mockups, kinetic titles, zooms, particles, the `hud` theme or a `glow` backdrop.

For your own system, start with authorized code and documentation. Cite the revision and location, then identify any assumptions needed for the explanation.

## Narration: English and Spanish

Each step's narration can be spoken by a local text-to-speech model and embedded in the HTML. Every step waits for its voice to finish.

| Narration language | Voices (picker in the player) | Pronunciation |
|---|---|---|
| English | Heart (`af_heart`) | American English |
| Spanish | Dora, Alex, Santa (`ef_dora`, `em_alex`, `em_santa`) | Latin American (set `lang: 'es-es'` for Castilian) |

Only native voices read each language: an English voice reading Spanish keeps its accent, so `motion voice` picks the right voices from the scene's `lang` (or detects the language) and refuses a mismatch.

**Hear the same explainer in both languages:** [What is Microsoft Access?](https://4lxn.github.io/motion-explainer/what-is-access.html) · [¿Qué es Microsoft Access?](https://4lxn.github.io/motion-explainer/que-es-access.html)

<details>
<summary><b>Set up voice (once, about 270 MB, offline afterwards)</b></summary>

Needs `node`, `ffmpeg` and Python 3.

```sh
APP=~/.claude/skills/motion-explainer   # plugin installs: APP=$(dirname "$(dirname "$(command -v motion)")")
V=~/.cache/motion-voice; mkdir -p "$V"; python3 -m venv "$V/venv"
"$V/venv/bin/pip" install -r "$APP/tools/voice-requirements.txt"
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  curl -L -o "$V/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
```

Every dependency is pinned, and the model files are checked against pinned SHA-256 hashes. Then ask Claude to "add narration", or run `motion voice my-topic.scene.js` and build again. More in [REFERENCE.md › Voice](REFERENCE.md#voice-motion-voice-optional).
</details>

## Examples

The hosted demos show earlier builds. Build the linked scenes locally for the current citations, controls and graphics.

| Explainer | Shows | Hosted demo |
|---|---|---|
| [¿Cuántas vueltas da la rueda grande?](examples/engranajes.scene.js) | gear pair, primary references, derivation, four graphic presets, phone layout | build locally |
| [GitHub Actions runners](examples/gha-self-hosted-runner.scene.js) | architecture, packets along arrows, zooming inside a box | [open](https://4lxn.github.io/motion-explainer/gha-self-hosted-runner.html) |
| [Binary search](examples/binary-search.scene.js) | an algorithm; the steps come from a real run of the code | [open](https://4lxn.github.io/motion-explainer/binary-search.html) |
| [Retries with jitter](examples/retry-jitter.scene.js) | an idea over time, live charts | [open](https://4lxn.github.io/motion-explainer/retry-jitter.html) |
| [From git push to production](examples/showcase.scene.js) | icons, terminal and browser mockups, kinetic type, `hud` theme | [open](https://4lxn.github.io/motion-explainer/showcase.html) |
| [DNS resolution](examples/dns-resolution.scene.js) | simulated DNS records, caching and authoritative sources | [open](https://4lxn.github.io/motion-explainer/dns-resolution.html) |
| [How a login works](examples/login-flow.scene.js) | **rich visuals from one prompt**: hud theme, terminal that types, icons, zoom inside a service, latency chart, packets passing through components | [open](https://4lxn.github.io/motion-explainer/login-flow.html) |
| [What is Microsoft Access?](examples/what-is-access.scene.js) | a product tour, **narrated** (English) | [open](https://4lxn.github.io/motion-explainer/what-is-access.html) |
| [¿Qué es Microsoft Access?](examples/que-es-access.scene.js) | the same tour, **narrated in Spanish** with three voices | [abrir](https://4lxn.github.io/motion-explainer/que-es-access.html) |

## Player keys

| Key | Does | Key | Does |
|---|---|---|---|
| `R` | pause and toggle sources | `Esc` | close sources or help |
| `Space` | play / pause | `S` | step mode: pause after each step |
| `←` `→` | previous / next step | `[` `]` | slower / faster |
| scroll, pinch | zoom | `T` | light / dark |
| drag | pan | `V` | narration on / off |
| double-click a box | zoom into it | `?` | all keys |

Add `#4` to the URL to open at step 4.

## Write scenes yourself

The skill drives `bin/motion`, and you can too:

```sh
motion new   my-topic architecture   # architecture | algorithm | idea | story | evidence
motion build my-topic.scene.js       # lint before replacing my-topic.html
motion sources my-topic.html         # full Markdown claim table
motion shot  my-topic.html           # one PNG with every step (add 4 or 4@1.5 for one step, mid-motion)
motion open  my-topic.html           # chromeless 1440x900 window
motion voice my-topic.scene.js       # narrate, then build again
motion record my-topic.html          # my-topic.mp4 with narration (or .gif / .webm; add 3-6 for steps 3 to 6)
motion doctor                        # check the setup
```

(`motion` is on PATH with the plugin; with git clone it's `~/.claude/skills/motion-explainer/bin/motion`.)

A scene is a small JS file: declare every element, then the steps that reveal and move them.

```js
Motion.scene({
  title: 'Cache hit vs miss',
  lang: 'en', detalle: 'breve', investigacion: 0, grafica: 'medio', permitirNoVerificado: false,
  elements: [
    { id: 'app',   type: 'box', x: 300,  y: 450, label: 'App' },
    { id: 'cache', type: 'box', x: 800,  y: 450, label: 'Cache', tone: 'accent' },
    { id: 'db',    type: 'box', x: 1300, y: 450, label: 'Database', shape: 'db' },
    { id: 'a1', type: 'arrow', from: 'app', to: 'cache' },
    { id: 'a2', type: 'arrow', from: 'cache', to: 'db' },
  ],
  steps: [
    { title: 'Ask the cache first', say: 'Here the app checks the cache before the database.',
      estado: 'verificado', fuente: { cita: 'Illustrative model', ubicacion: 'First flow on a1' },
      do: [{ show: ['app', 'cache', 'a1'] }, { flow: 'a1', label: 'GET' }] },
    { title: 'Miss: go to the database', say: 'On a **miss**, this cache asks the database and keeps the answer.',
      estado: 'verificado', fuente: { cita: 'Illustrative model', ubicacion: 'Two flows on a2, then cache pulse' },
      do: [{ show: ['db', 'a2'] }, { flow: 'a2' }, { flow: 'a2', reverse: true, label: 'row' }, { pulse: 'cache', tone: 'ok' }] },
  ],
});
```

Errors name the scene line and suggest the closest valid name:

```text
error 'cache': unknown type 'bxo'. Did you mean 'box'?
error step 2: unknown id 'dbb'. Did you mean 'db'?
error js: Uncaught ReferenceError: lable is not defined (my-topic.scene.js:14)
```

Elements include boxes, circles, gears, text, arrows, zones, notes, code panels, icons, charts, images (your own screenshots and diagrams, embedded at build), terminal, browser and window mockups, kinetic titles, particles. Actions: `show`, `hide`, `set`, `move`, `flow`, `focus`, `camera`, `pulse`, `line` and more. The full format is in [REFERENCE.md](REFERENCE.md).

## FAQ

<details>
<summary><b>Does it need the internet?</b></summary>
Building, linting, exporting the claims table and playback run locally. Online research, initial voice setup and opening web citations require network access.
</details>

<details>
<summary><b>How do I share one?</b></summary>
Send the <code>.html</code> file, or host it anywhere static (these demos are on GitHub Pages). The silent gear lesson is about 155 KB. Embedded audio and images increase the file size. For places that only play video (X, LinkedIn, Slack), <code>motion record</code> turns it into an MP4 with the narration, a WebM, or a GIF; pass a step range like <code>3-6</code> for a short clip. Needs <code>ffmpeg</code> and Node.js 16 or newer.
</details>

<details>
<summary><b>Can I edit what Claude made?</b></summary>
Yes. Edit the <code>.scene.js</code> (or ask Claude to) and build again. Don't edit the built <code>.html</code>.
</details>

<details>
<summary><b>Why not a video, slides or a diagram?</b></summary>
The step player lets viewers pause a moving explanation, revisit individual steps, zoom into details and inspect supporting evidence.
</details>

## How it works

```text
scene.js ──► motion build ──► one .html (engine + scene + voice inlined, hash-pinned CSP)
                                 │
                                 ├─► headless Chrome lint  (overlaps, fit, unknown ids, JS errors)
                                 └─► motion shot           (a PNG per step that Claude reviews)
```

`engine/evidence.js` validates declared claims and formats the panel and table. `engine/player.js` compiles the scene into tweens and paints SVG. `bin/motion` is plain bash 3.2. `tools/voice.py` runs Kokoro locally.

## Updating and contributing

- **Update:** `claude plugin update motion-explainer@motion-explainer`, or `git -C ~/.claude/skills/motion-explainer pull`. See [CHANGELOG.md](CHANGELOG.md).
- **Test:** `test/run.sh` lints every example and runs the player, voice, CLI and lint tests. CI runs it on Ubuntu and macOS.
- **Contribute:** issues and PRs welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The optional voice feature downloads Kokoro weights (Apache-2.0) and uses `phonemizer` / espeak-ng (GPL-3.0); they are not bundled here.
