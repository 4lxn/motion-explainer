---
name: motion-explainer
description: >-
  Make an interactive motion-graphics explainer of a concept, system, architecture, mechanism or algorithm. Use for /motion-explainer [topic], “animate how this works”, “show it step by step”, “explícamelo con una animación” or “animación paso a paso”. The offline HTML player can pause, scrub, zoom and show evidence for each step. Prefer a short answer for a one-line question and a static diagram for a still.
allowed-tools: Read, Write, Edit, Bash
---

# motion-explainer

Write a small JavaScript scene. Deliver one self-contained, interactive HTML file in the viewer's language. Keep the scene editable. Start here before researching, storyboarding or running a build.

## 1. Ask once for settings, then once for the learning goal

Use the user's language. Honor choices already supplied. Ask for the remaining settings together, with the default first. Use Claude Code's `AskUserQuestion`, a registered Codex `request_user_input` or `request_user_input_async`, or the host's equivalent. Inspect the available tools first. If the form has a field limit, split the same four fields across native pages. If forms are absent or disabled, send this **one text form** instead. Accept a short reply such as `medio / 2 / rico / no`.

| Form field | Choices, default first |
|---|---|
| ¿Cuánto detalle quieres? | **Medio** (5–8 steps) · Breve (3–4) · Profundo (9–12) |
| ¿Cuánto investigamos? | **1 Rápida** · 0 Sin buscar · 2 Contraste · 3 A fondo con tabla |
| ¿Qué nivel gráfico prefieres? | **Medio** · Básico · Rico · Extra rico |
| ¿Aceptas datos sin verificar, siempre marcados? | **No** · Sí, con aviso |

Then ask **one focused follow-up** adapted to the topic, e.g. “De los engranajes, ¿qué quieres poder explicar al terminar?” If no topic is given, use that question to get it. If the host requires choices, give concrete alternatives about this subject and allow free entry. Do not add a second round about format, audio or audience. When the goal is already explicit, make the one question about the exact point of confusion. Respect requests to skip questions and noninteractive runs. When answers are skipped or the host allows proceeding without a reply, use the defaults and the narrowest useful goal in the brief. Silence never grants permission. If even the subject is missing, wait for it.

## 2. Check what the viewer will see

Record the settings on `Motion.scene` as `detalle: 'medio', investigacion: 1, grafica: 'medio', permitirNoVerificado: false`. Keep research, graphic density and explanation depth independent. For private systems, use authorized local files. Detect available search and source-reading tools. Open the underlying document before citing it. Reuse each checked source across claims. Never send private terms to search or buy API access implicitly.

| Level | Work and cost |
|---|---|
| 0 | No external lookup. Use supplied evidence, local code and reproducible calculations. Memory alone stays unverified. |
| 1 | One focused lookup per gap. Check at least one credible source per assertion. |
| 2 | Compare two independent sources per assertion, at least one primary. Reconcile dates, definitions and units. Explain conflicts or omit the claim. |
| 3 | Do the contrast, inspect the original passages or data, record precise locations, reproduce calculations, recheck the entire claim table and deliver it alongside the HTML. |

When search is unavailable or disallowed, use the same standard with accessible local documents. Never fabricate a reference, count two anchors on one page as corroboration, or silently lower the requested level. Omit unsupported details by default. If missing evidence prevents the requested explanation, report the exact gap and what you could establish.

- Inventory the titles, labels, values, charts, diagrams and narration. In every step supply `datos: [{ texto, estado, fuente, motivo }]`, or `estado` and `fuente` directly for one claim covering the narration. Attach evidence to persistent elements too. Remove every inherited example citation that no longer applies.
- Use `verificado` only for a direct match. Give `inferido` the checked inputs and a `motivo` with the calculation or inference. Distinguish a model's chosen parameters from measured observations. Label simulations in the animation.
- Only an explicit yes allows `no verificado` with `permitirNoVerificado: true` and a clear `motivo`. Say what is uncertain in the narration and attach the claim to the affected drawing so the viewer sees the dashed outline. Never use a placeholder as evidence.
- The engine validates declarations. **You** are responsible for matching each claim to its evidence and for checking visual facts it cannot infer from the scene.

## 3. Locate the skill and plan the scene

Use the directory containing this `SKILL.md` as `APP`. If the host does not supply it, try the paths below. Read [REFERENCE.md](REFERENCE.md) for the schema and examples.

```sh
# Claude Code substitutes the literal skill path. Other hosts may set APP directly.
APP="${APP:-}"
for candidate in "$APP" '${CLAUDE_SKILL_DIR}' "${CLAUDE_SKILL_DIR:-}" "$HOME/.agents/skills/motion-explainer" "$HOME/.claude/skills/motion-explainer" "$HOME/.codex/skills/motion-explainer"; do
  if [ -n "$candidate" ] && [ -x "$candidate/bin/motion" ]; then APP="$candidate"; break; fi
done
[ -n "$APP" ] && [ -x "$APP/bin/motion" ] || exit 1
OUT="${MOTION_OUT:-$HOME/explainers}"
mkdir -p "$OUT"
export MOTION_SHOTS="${MOTION_SHOTS:-${CLAUDE_JOB_DIR:-${TMPDIR:-/tmp}}/motion-shots}"
```

Set `slug` to a short unused name, and `template` to the closest starting point. Use `architecture` for a request path, `algorithm` for computation, `idea` for a principle, `story` for a deploy demo, `gears` for a controlled experiment, `proof` for a tile proof or `evidence` for a Spanish gear lesson. Omit the template argument for a two-box starter.

```sh
"$APP/bin/motion" new "$OUT/$slug" "$template"
```

Start with the question. Let the viewer predict the result, show the mechanism, then resolve the question on screen. Give each step one change and at most 40 spoken words. Include the common mistake where useful. Compute algorithm steps in JS from real inputs.

Declare elements up front. Show the same object moving between steps. Use `flow` on a persistent arrow, `focus` for one target, and `camera` with `minZoom` for details. Direct the eye with color. Give the answer time to settle.

- **Básico** uses clear shapes and simple fades. **Medio** adds gentle arrivals. **Rico** adds meaningful icons, close-ups, charts and motion. **Extra rico** enables full detail, glow and particles. In rich scenes, give each step a visual explanation. Save decorative motion for the edges of the story. Preserve captions, warnings and the causal motion at every level.
- Use built-in SVG icons, frames for screens and `gear` for countable gear teeth. For supplied images, copy only the intended asset beside the scene and give `image` a relative `src`. Keep assets local. Web citations open only on a viewer's click.

## 4. Build, inspect, revise

```sh
M="$APP/bin/motion"
S="$OUT/$slug.scene.js"
H="$OUT/$slug.html"
MOTION_REQUIRE_SOURCES=1 MOTION_CLAIMS=1 "$M" build "$S" || exit 1  # HTML + .claims.md in one browser run
"$M" shot "$H"                         # all resting states
MOTION_SOURCES=1 "$M" shot "$H" 1      # citations in the player
"$M" shot "$H" 2@0.4                   # substitute a meaningful in-flight moment
MOTION_VIEWPORT=390x844 "$M" shot "$H" 2
```

Read the PNGs and compare the table to the underlying sources, including units, direction, exceptions and dates. Inspect the riskiest transition and every uncertain claim. Check that the explanation reads without audio, remains legible on a phone and survives zoom. Fix overlaps, mismatched facts and timing, then rebuild and repeat the affected checks. Edit the scene, never the built page. A failed build preserves the previous HTML. Never deliver that stale file as the new result. For missing tools run `"$M" doctor` and use the specific fix it suggests.

## 5. Optional narration and export

Only when requested, set `lang` (`es`, `es-es` or `en`), then run `"$M" voice "$S"` before the final build. Local Kokoro uses native voices, including Latin American Spanish. Reuse unchanged clips and regenerate after narration edits. Use the built-in voices. See [Voice](REFERENCE.md#voice-motion-voice-optional) for setup. Repeat the evidence and timing checks once the clips are embedded.

For requested video or GIF delivery, use `"$M" record "$H"` for MP4, or specify an output such as `"$OUT/$slug.webm"` or `"$OUT/$slug.gif"` and optional step range `3-6`. GIFs are silent. Send the evidence table with a recording since it has no interactive controls.

## 6. Deliver

Open with `"$M" open "$H"` where the host supports a local app window and the user wants it. Link the HTML, editable scene and claim table. State the learning outcome, actual research level, caveats and any unverified claim. Include a short control hint. **Space** plays, **← →** steps, **R** opens sources and pauses, **Esc** closes, **?** lists keys. Scroll or pinch to zoom, drag to pan, double-click a component to inspect it. `#3` opens step 3.

When changing the skill itself, run `bash test/run.sh` from its directory. The CLI inlines `engine/icons.js`, `engine/evidence.js`, `engine/player.js` and the CSS. Keep the player offline and dependency-free.
