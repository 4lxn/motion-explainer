<div align="center">

# motion-explainer

**Turn a question into an animation you can pause, explore and fact-check.**

A skill for Claude Code and Codex, and a standalone CLI.<br>
Share one offline HTML file with the player, diagrams, citations and optional narration inside.

[**Explore 11 examples**](https://4lxn.github.io/motion-explainer/) · [Install](#install) · [Build your first lesson](#build-your-first-lesson) · [Scene reference](REFERENCE.md) · [What's new in v2](CHANGELOG.md#200)

<a href="https://4lxn.github.io/motion-explainer/idler-gears.html">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/idler-gears.webp">
    <img src="docs/demo.webp" width="820" alt="Two trials with the same orange input and green output. A purple gear with 20 teeth is replaced by one with 32. White dots track each turn.">
  </picture>
</a>

**Does a larger middle gear slow the output?**<br>
[Play the narrated experiment](https://4lxn.github.io/motion-explainer/idler-gears.html) · [Check the math at step 5](https://4lxn.github.io/motion-explainer/idler-gears.html?fuentes#5) · [Read the scene](examples/idler-gears.scene.js)

</div>

## Showcase

| [Why do odd numbers form a square?](https://4lxn.github.io/motion-explainer/odd-squares.html) | [Where did 31 minutes go?](https://4lxn.github.io/motion-explainer/showcase.html) |
| --- | --- |
| [![Twenty-five numbered tiles form five nested corners](docs/previews/odd-squares.webp)](https://4lxn.github.io/motion-explainer/odd-squares.html) | [![A chart compares four jobs in two simulated releases](docs/previews/showcase.webp)](https://4lxn.github.io/motion-explainer/showcase.html) |
| Follow the same 25 tiles as rows of 1, 3, 5, 7 and 9 fold into a square. [See the construction](examples/odd-squares.scene.js) | Compare two simulated deployments. Which of four jobs cut the most time? [Inspect the timings](https://4lxn.github.io/motion-explainer/showcase.html?fuentes#4) |
| [**What happens after sign-in?**](https://4lxn.github.io/motion-explainer/login-flow.html) | [**Why do retries collide?**](https://4lxn.github.io/motion-explainer/retry-jitter.html) |
| [![Inside an authentication service, a request passes through three operations](docs/previews/login-flow.webp)](https://4lxn.github.io/motion-explainer/login-flow.html#4) | [![Eight clients spread their retry attempts over time](docs/previews/retry-jitter.webp)](https://4lxn.github.io/motion-explainer/retry-jitter.html#8) |
| Zoom inside the authentication service, then follow a token back to the client. [Explore the scene](examples/login-flow.scene.js) | Run a repeatable simulation with eight clients. Change the seed or server capacity in the [model](examples/retry-jitter.scene.js). |

Also try [binary search](https://4lxn.github.io/motion-explainer/binary-search.html), [DNS caching](https://4lxn.github.io/motion-explainer/dns-resolution.html), [GitHub Actions](https://4lxn.github.io/motion-explainer/gha-self-hosted-runner.html), [gears in Spanish](https://4lxn.github.io/motion-explainer/engranajes.html) or the same Access tour in [English](https://4lxn.github.io/motion-explainer/what-is-access.html) and [Spanish](https://4lxn.github.io/motion-explainer/que-es-access.html).

## Install

**To watch**, open a built `.html` in a browser. You can also download this repository and open [docs/index.html](docs/index.html) locally.

**To build**, use macOS or Linux with Chrome or Chromium, Bash 3.2+ and OpenSSL. The core CLI needs no npm or pip install. Run `bin/motion doctor` to check the setup. Use `MOTION_CHROME=/path/to/chrome` for a custom browser location.

### Claude Code plugin

```text
/plugin marketplace add 4lxn/motion-explainer
/plugin install motion-explainer@motion-explainer
```

### Codex or a local checkout

```sh
git clone https://github.com/4lxn/motion-explainer.git
cd motion-explainer
mkdir -p ~/.agents/skills
ln -s "$PWD" ~/.agents/skills/motion-explainer
```

For a local Claude Code skill, use `~/.claude/skills` in the last two commands. Other agents can read [SKILL.md](SKILL.md) from the checkout. For CLI use alone, stop after `cd motion-explainer`.

## Build your first lesson

**With an agent**, start with a question the animation can answer. Use `/motion-explainer` in Claude Code or `$motion-explainer` in Codex.

```text
/motion-explainer Does a larger middle gear slow the output?
Use the same 18-tooth input and 36-tooth output in both runs. Compare 20 and 32 teeth
in the middle. Let me count turns before showing the calculation.
```

The skill asks about detail, research, graphics and permission to include clearly marked unverified information. It then asks one question about the learning goal. The defaults are medium detail, a quick source check, medium graphics and no unverified claims.

**With the CLI**, run these commands from the checkout to build a silent copy of the gear experiment.

```sh
bin/motion new experiment gears
MOTION_REQUIRE_SOURCES=1 MOTION_CLAIMS=1 bin/motion build experiment.scene.js
bin/motion open experiment.html
```

Edit `experiment.scene.js` and rebuild. Replace sample values and their citations together. Share `experiment.html` with viewers and `experiment.claims.md` with reviewers. A failed lint leaves the last good build in place.

Try `bin/motion new puzzle proof` for the tile animation. Other templates include `architecture`, `algorithm`, `idea`, `story` and `evidence`. See the [editable examples](examples/) and the [scene format](REFERENCE.md) for diagrams, charts, local images and camera moves.

## Inspect a claim

In the gear lesson, the tooth counts are inputs. The speed ratio is a conclusion. Press **R** or tap **Sources** to pause both animation and narration, read the calculation and inspect the references. Download the full Markdown table from the panel. **Esc** closes it.

[![The gear experiment at step five, with the speed calculation and three references open beside it](docs/sources.webp)](https://4lxn.github.io/motion-explainer/idler-gears.html?fuentes#5)

| Label | What the author provides |
| --- | --- |
| Verified | A reference that directly supports the claim. |
| Inferred | The inputs, their sources and the reasoning that connects them. |
| Unverified | Explicit permission and an explanation of the gap. Tagged visuals get a dashed outline. |

The engine checks the declarations. **The author checks whether each source actually supports the claim.** References to local files display as text. A web citation opens only when you select it.

[Research levels 0–3](REFERENCE.md#research-detail-and-graphics) range from using supplied material to comparing independent sources, locating passages and repeating calculations. Set graphics separately. Compare the same step in [basic](https://4lxn.github.io/motion-explainer/idler-gears.html?grafica=basico#3) and [extra rich](https://4lxn.github.io/motion-explainer/idler-gears.html?grafica=extra-rico#3).

## Review and share

```sh
bin/motion check experiment.html
bin/motion sources experiment.html
bin/motion shot experiment.html
bin/motion shot experiment.html 2@1.5
MOTION_VIEWPORT=390x844 MOTION_SOURCES=1 bin/motion shot experiment.html 5
```

The build checks layout, text fit, arrows, IDs and evidence. Use `shot` to review [every step on one sheet](docs/sheet.webp), inspect a moment 1.5 seconds into step 2, or check the sources on a phone-sized viewport. Share a link ending in `#3` for step 3 or `?fuentes#3` to open its sources.

**Narration** is optional. [Set up local Kokoro voices](REFERENCE.md#voice-motion-voice-optional) once with Node.js, Python 3 and FFmpeg. English defaults to Heart. Spanish offers Dora, Alex and Santa, with Latin American pronunciation by default. Use `lang: 'es-es'` for Castilian. The voice command executes scene code in Node.js, so use scenes you trust.

```sh
bin/motion voice experiment.scene.js
MOTION_REQUIRE_SOURCES=1 MOTION_CLAIMS=1 bin/motion build experiment.scene.js
```

**Video export** needs Node.js 16+ and FFmpeg. MP4 and WebM include the selected narration when available. GIF is silent. [See export options](REFERENCE.md#video-motion-record).

```sh
bin/motion record experiment.html lesson.mp4
bin/motion record experiment.html comparison.webm 2-4
bin/motion record experiment.html swap.gif 3-3
```

<details>
<summary><b>Player shortcuts</b></summary>

| Keys or gesture | Action |
| --- | --- |
| `Space` · `←` `→` · `S` | Play or pause, move between steps, or pause after every step |
| `R` · `Esc` | Inspect sources or close the panel |
| Scroll or pinch · drag · `0` | Zoom, pan or return to the scripted camera |
| Double-click a component | Zoom into its details |
| `[` `]` · `V` · `C` | Change speed, toggle narration or toggle captions |
| `O` · `T` · `F` · `?` | Chapters, theme, full screen or keyboard help |

</details>

## Updating and contributing

Update the plugin with `claude plugin update motion-explainer@motion-explainer` or run `git pull --ff-only` in your checkout. Already shared HTML files keep their embedded player. Rebuild from the scene to get the new controls. Read the [v2 upgrade notes](CHANGELOG.md#200) before enabling strict evidence checks on an existing collection.

[Contributing](CONTRIBUTING.md) · [Tests](https://github.com/4lxn/motion-explainer/actions/workflows/test.yml) · [Release history](CHANGELOG.md) · [MIT license](LICENSE)

The optional voice setup downloads Kokoro weights (Apache-2.0) and uses phonemizer and eSpeak NG (GPL-3.0). These dependencies are separate from the core player.
