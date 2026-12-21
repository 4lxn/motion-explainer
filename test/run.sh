#!/bin/bash
# Build every example (lint must pass), then run the player control, resource and voice tests.
set -eu
# Exported motion settings would change outputs the checks pin (sizes, widths, fps, voice).
unset MOTION_FPS MOTION_SCALE MOTION_GIF_WIDTH MOTION_VOICE MOTION_CHROME MOTION_SHOTS MOTION_OUT
unset MOTION_REQUIRE_SOURCES MOTION_VIEWPORT MOTION_GRAPHICS MOTION_SOURCES MOTION_REDUCED_MOTION MOTION_CLAIMS
ROOT=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/motion-test.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
fail=0
for t in node python3; do
  command -v $t >/dev/null || { echo "test/run.sh needs $t (the voice tests use it); install it and run again"; exit 1; }
done

for s in "$ROOT"/examples/*.scene.js; do
  name=$(basename "$s" .scene.js)
  # Examples are the gallery: they must build with no warnings at all.
  if MOTION_REQUIRE_SOURCES=1 MOTION_CLAIMS=1 "$ROOT/bin/motion" build "$s" "$tmp/$name.html" > "$tmp/$name.log" 2>&1 && ! grep -q '^warn' "$tmp/$name.log"; then
    echo "ok   lint $name (0 warnings)"
  else
    echo "FAIL lint $name"; sed 's/^/     /' "$tmp/$name.log"; fail=1
  fi
done

M="$ROOT/bin/motion"
if out=$(MOTION_REQUIRE_SOURCES=1 MOTION_REDUCED_MOTION=1 MOTION_VIEWPORT=390x844 "$M" build "$ROOT/test/evidence.scene.js" "$tmp/evidence.html" 2>&1) &&
    printf '%s\n' "$out" | grep -q '^test-pass ' && printf '%s\n' "$out" | grep -q '^OK: no issues'; then
  echo "ok   evidence, consent, offline links, navigation and mobile ($(
    printf '%s\n' "$out" | awk '/^test-pass/ {print $2}') checks)"
else
  echo "FAIL evidence"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi
cat "$ROOT/examples/engranajes.scene.js" "$ROOT/test/gears.test.js" > "$tmp/gears.scene.js"
if out=$("$M" build "$tmp/gears.scene.js" 2>&1) && printf '%s\n' "$out" | grep -q '^test-pass ' &&
    printf '%s\n' "$out" | grep -q '^OK: no issues'; then
  echo "ok   gears, camera, presets and reuse ($(printf '%s\n' "$out" | awk '/^test-pass/ {print $2}') checks)"
  printf '%s\n' "$out" | grep '^static-hold'
else
  echo "FAIL graphics"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi
# Exercise both branches of the responsive layouts using the actual CLI templates.
for pair in gears:idler-gears proof:odd-squares; do
  template=${pair%:*}
  copy="$tmp/lesson-$template.scene.js"
  if ! "$M" new "$copy" "$template" >/dev/null || ! cmp -s "$copy" "$ROOT/examples/${pair#*:}.scene.js"; then
    echo "FAIL template $template"; fail=1; continue
  fi
  cat "$ROOT/test/lessons.test.js" >> "$copy"
  for layout in landscape portrait; do
    viewport=1440x900
    [ "$layout" != portrait ] || viewport=390x844
    if out=$(MOTION_VIEWPORT=$viewport MOTION_REQUIRE_SOURCES=1 "$M" build "$copy" 2>&1) &&
        printf '%s\n' "$out" | grep -q "^lesson-tested $layout$" &&
        printf '%s\n' "$out" | grep -q '^OK: no issues'; then
      echo "ok   $template template, $layout geometry and motion"
    else
      echo "FAIL $template $layout"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
    fi
  done
done
if "$M" new "$tmp/copied" evidence > /dev/null && cmp -s "$tmp/copied.scene.js" "$ROOT/examples/engranajes.scene.js" &&
    "$M" sources "$tmp/engranajes.html" > "$tmp/table.md" &&
    cmp -s "$tmp/table.md" "$tmp/engranajes.claims.md" && grep -q '^| Step | Claim |' "$tmp/login-flow.claims.md" &&
    [ "$(grep -c '^| [1-4] | ' "$tmp/table.md")" = 4 ] && grep -q '| inferido | .*mae3.eng.ucsd.edu.*54 ÷ 18 = 3' "$tmp/table.md" &&
    grep -q '^| 2 | .*| verificado | .*education.lego.com' "$tmp/table.md"; then
  echo "ok   evidence template and Markdown claim table"
else
  echo "FAIL evidence template or table"; fail=1
fi
printf "Motion.scene({steps:[{ title:'Uncited', say:'Test.' }]});\n" > "$tmp/legacy.scene.js"
printf "Motion.scene({steps:[{ title:'Claim', say:'Test.', estado:'no verificado', motivo:'Missing.' }]});\n" > "$tmp/denied.scene.js"
printf 'last good\n' > "$tmp/keep.html"
printf 'last table\n' > "$tmp/keep.claims.md"
if ! MOTION_REQUIRE_SOURCES=1 "$M" build "$tmp/legacy.scene.js" "$tmp/keep.html" > "$tmp/strict.log" 2>&1 &&
    grep -q '^FAIL: missing evidence' "$tmp/strict.log" &&
    ! MOTION_CLAIMS=1 "$M" build "$tmp/denied.scene.js" "$tmp/keep.html" > "$tmp/denied.log" 2>&1 &&
    grep -q 'requires explicit permission' "$tmp/denied.log" &&
    ! "$M" build "$tmp/legacy.scene.js" "$tmp/./legacy.scene.js" > /dev/null 2>&1 &&
    ! "$M" build "$tmp/legacy.scene.js" "$tmp" > /dev/null 2>&1 &&
    [ "$(cat "$tmp/keep.html")" = 'last good' ] && [ "$(cat "$tmp/keep.claims.md")" = 'last table' ] &&
    ! ls -d "$tmp"/.motion-build.* > /dev/null 2>&1; then
  echo "ok   strict build, refused claims and last good file preserved"
else
  echo "FAIL atomic build"; fail=1
fi
if MOTION_VIEWPORT=390x "$M" shot "$tmp/engranajes.html" 1 >/dev/null 2>&1 ||
    MOTION_GRAPHICS=bad "$M" shot "$tmp/engranajes.html" 1 >/dev/null 2>&1 ||
    "$M" shot "$tmp/engranajes.html" 1@2@3 >/dev/null 2>&1; then
  echo "FAIL invalid screenshot options"; fail=1
else
  echo "ok   shot refuses malformed viewports, graphic presets and times"
fi

cat "$ROOT/examples/binary-search.scene.js" "$ROOT/test/controls.test.js" > "$tmp/controls.scene.js"
if out=$("$ROOT/bin/motion" build "$tmp/controls.scene.js" 2>&1) && printf '%s\n' "$out" | grep -q '^test-pass'; then
  echo "ok   controls ($(printf '%s\n' "$out" | awk '/^test-pass/ { print $2 }') checks)"
else
  echo "FAIL controls"; printf '%s\n' "$out" | grep -E '^(error|test-pass|FAIL)' | sed 's/^/     /'; fail=1
fi
cat "$ROOT/examples/showcase.scene.js" "$ROOT/test/resources.test.js" > "$tmp/resources.scene.js"
if out=$("$ROOT/bin/motion" build "$tmp/resources.scene.js" 2>&1) && printf '%s\n' "$out" | grep -q '^test-pass'; then
  echo "ok   resources ($(printf '%s\n' "$out" | awk '/^test-pass/ { print $2 }') checks)"
else
  echo "FAIL resources"; printf '%s\n' "$out" | grep -E '^(error|test-pass|FAIL)' | sed 's/^/     /'; fail=1
fi
# Voice: a fake voice.js beside the scene, so the separate <script> block and its CSP hash are tested too.
node "$ROOT/tools/narration.mjs" "$ROOT/examples/binary-search.scene.js" > "$tmp/narration.json"
fake() {
  node -e 'const s = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const set = (d1, d2) => [{ dur: d1, say: s.steps[0].say }, { dur: d2, say: s.steps[1].say }].map(c => ({ ...c, src: "data:audio/wav;base64," }));
    const v = set(30, 1);
    if (process.argv[2] === "stale") v[1].say += " (edited)";
    // fresh: two named voices (the picker); stale: the bare one-voice array older builds wrote.
    console.log("Motion.voice = " + JSON.stringify(process.argv[2] === "stale" ? v : { af_heart: v, ef_dora: set(20, 1) }) + ";");' "$tmp/narration.json" "$1"
}
mkdir -p "$tmp/voice.voice" "$tmp/stale.voice"
cat "$ROOT/examples/binary-search.scene.js" "$ROOT/test/voice.test.js" > "$tmp/voice.scene.js"
fake fresh > "$tmp/voice.voice/voice.js"
if out=$("$ROOT/bin/motion" build "$tmp/voice.scene.js" 2>&1) && printf '%s\n' "$out" | grep -q '^test-pass'; then
  echo "ok   voice ($(printf '%s\n' "$out" | awk '/^test-pass/ { print $2 }') checks)"
else
  echo "FAIL voice"; printf '%s\n' "$out" | grep -E '^(error|test-pass|FAIL)' | sed 's/^/     /'; fail=1
fi
cp "$ROOT/examples/binary-search.scene.js" "$tmp/stale.scene.js"
fake stale > "$tmp/stale.voice/voice.js"
out=$("$ROOT/bin/motion" build "$tmp/stale.scene.js" 2>&1 || true)
if printf '%s\n' "$out" | grep -q 'step 2: voice clip is out of date' && printf '%s\n' "$out" | grep -q '^voice 1 clips 30.0'; then
  echo "ok   voice: stale clip dropped"
else
  echo "FAIL voice: stale clip"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi

if PYTHONDONTWRITEBYTECODE=1 python3 -c 'import sys; sys.path.insert(0, sys.argv[1]); import voice
b = voice.js_block({"af_heart": [{"dur": 1, "say": "a </script> b", "src": "data:,"}, None]})
sys.exit(0 if "</" not in b and "<\\/script>" in b else 1)' "$ROOT/tools"; then
  echo "ok   voice.js escapes </"
else
  echo "FAIL voice.js escaping"; fail=1
fi
# Native voices: Spanish narration gets Spanish voices with Latin American seseo; mismatches are refused.
if PYTHONDONTWRITEBYTECODE=1 python3 -c 'import sys; sys.path.insert(0, sys.argv[1]); import voice
es = ["Access es un programa de bases de datos que guarda todo en un archivo."]
en = ["Access is a database program that keeps everything in one file."]
assert voice.detect(es) == "es" and voice.detect(en) == "en"
assert voice.pick("", es, "auto") == ({"ef_dora": "es-419", "em_alex": "es-419", "em_santa": "es-419"}, ["ef_dora", "em_alex", "em_santa"])
assert voice.pick("", en, "") == ({"af_heart": "en-us"}, ["af_heart"])
assert voice.pick("es-es", es, "em_alex")[0] == {"em_alex": "es"}
for lang, text, v in (("es", es, "af_heart"), ("", en, "ef_dora")):
    try: voice.pick(lang, text, v); sys.exit(1)
    except SystemExit as e: assert "not a native" in str(e), e' "$ROOT/tools"; then
  echo "ok   voice: native voices per language, mismatches refused"
else
  echo "FAIL voice language rules"; fail=1
fi
# Value: protects=Spanish narration is spoken from folded espeak phonemes at 0.88x (floor 0.5), one Kokoro call per
#   sentence with commas kept in, while English still sends text; fails_when=the tie folding, RATE or the
#   is_phonemes branch is dropped; why_new=the checks above cover detect/pick/js_block only; seam=none
# Both checks use a stub espeak, so they need only numpy (CI installs it), not the voice model.
vpy=python3
[ -x "$HOME/.cache/motion-voice/venv/bin/python" ] && vpy="$HOME/.cache/motion-voice/venv/bin/python"
if res=$(PYTHONDONTWRITEBYTECODE=1 "$vpy" - "$ROOT/tools" 2>&1 <<'EOF'
import sys
sys.path.insert(0, sys.argv[1])
import voice

class Backend:  # what espeak prints with tie="^" (copied from espeak-ng's es-419 output)
    def phonemize(self, texts):
        return ["ˈa^ɪ mˈut^ʃo, bˈe^ɪnte-dˈos "]
real = voice.espeak
voice.espeak = lambda lang: Backend()
got = voice.phonemes("Hay mucho, veintidós", "es-419")
assert got == "ˈI mˈuʧo, bˈAntedˈos", got
try:
    import numpy as np
except ImportError:
    print("espeak tie pairs fold into Kokoro's symbols (speak routing skipped: no numpy)")
    sys.exit(0)

class Fake:
    def __init__(self):
        self.calls = []
    def create(self, text, **kw):
        self.calls.append((text, kw))
        return np.ones(100 + len(self.calls), np.float32), 1000

k = Fake()
samples, rate = voice.speak(k, "Hay mucho trabajo, ¿no? Veinte coches.", "ef_dora", 1.0, "es-419")
assert [kw for _, kw in k.calls] == [{"voice": "ef_dora", "speed": 0.88, "is_phonemes": True}] * 2, k.calls
first, second = (t for t, _ in k.calls)
assert "ˈI" in first and "ʧ" in first and "," in first and "^" not in first + second and "A" in second, k.calls
assert rate == 1000 and len(samples) == 101 + int(1000 * voice.PAUSE) + 102, len(samples)
k = Fake()
voice.speak(k, "Hi there. Bye.", "af_heart", 1.0, "en-us")
assert k.calls == [("Hi there.", {"voice": "af_heart", "speed": 1.0, "lang": "en-us"}), ("Bye.", {"voice": "af_heart", "speed": 1.0, "lang": "en-us"})], k.calls
k = Fake()
voice.speak(k, "Hola.", "ef_dora", 0.5, "es-419")
assert k.calls[0][1]["speed"] == 0.5, k.calls
voice.espeak = real
print("espeak tie pairs fold; Spanish speaks phonemes at 0.88x per sentence, English speaks text")
EOF
); then
  echo "ok   voice: $res"
else
  echo "FAIL voice Spanish phonemes and rate"; printf '%s\n' "$res" | sed 's/^/     /'; fail=1
fi
printf 'Motion.voice = [{"dur": 1, "say": "</script>", "src": "data:,"}];\n' > "$tmp/stale.voice/voice.js"
if out=$("$ROOT/bin/motion" build "$tmp/stale.scene.js" 2>&1); then
  echo "FAIL voice.js with </script was embedded"; fail=1
elif printf '%s\n' "$out" | grep -q "contains '</script'"; then
  echo "ok   voice.js with </script is refused"
else
  echo "FAIL voice.js guard message"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi

out=$("$ROOT/bin/motion" build "$ROOT/test/note-title.scene.js" "$tmp/note-title.html" 2>&1 || true)
if printf '%s\n' "$out" | grep -q '^test-pass' && printf '%s\n' "$out" | grep -q "a word in the title of note 'wide'"; then
  echo "ok   note titles wrap and wide words are flagged"
else
  echo "FAIL note titles"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi
out=$("$ROOT/bin/motion" build "$ROOT/test/flow.scene.js" "$tmp/flow.html" 2>&1 || true)
if printf '%s\n' "$out" | grep -q '^test-pass 12' && ! printf '%s\n' "$out" | grep -q '^error'; then
  echo "ok   flow packets hand off through components and clear arrow labels (12 checks)"
else
  echo "FAIL flow hand-off"; printf '%s\n' "$out" | grep -E '^(error|test-pass)' | sed 's/^/     /'; fail=1
fi

out=$("$ROOT/bin/motion" build "$ROOT/test/zoom-lint.scene.js" "$tmp/zoom-lint.html" 2>&1 || true)
want="text in 'tall' needs|'out' sticks out of 'svc'|'p' overlaps 'q'|arrow 'under' is drawn under 'svc'"
missing=$(printf '%s\n' "$want" | tr '|' '\n' | while read -r w; do printf '%s\n' "$out" | grep -q "$w" || echo "$w"; done)
if [ -z "$missing" ] && ! printf '%s\n' "$out" | grep -qE "'(f1|f2|fa|fine)'"; then
  echo "ok   lint checks zoomed-in insides (fit, containment, overlap, hidden arrows)"
else
  echo "FAIL zoom-in lint"; printf '%s\n' "missing: $missing" "$out" | sed 's/^/     /'; fail=1
fi

# record: a narrated starter becomes an MP4 with the right length, size and an audio track, and a GIF.
if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; then
  mkdir -p "$tmp/rec" && (cd "$tmp/rec" && "$ROOT/bin/motion" new talk > /dev/null)
  # The clip is a 1 s tone, not silence, so where it lands in a recording can be measured.
  ffmpeg -v error -y -f lavfi -i sine=frequency=440:duration=1 -c:a aac "$tmp/rec/one.m4a"
  mkdir -p "$tmp/rec/talk.voice"
  node -e 'const fs = require("fs"), s = JSON.parse(fs.readFileSync(0, "utf8")).steps;
    const src = "data:audio/mp4;base64," + fs.readFileSync(process.argv[1]).toString("base64");
    console.log("Motion.voice = " + JSON.stringify({ af_heart: s.map(x => ({ dur: 1, say: x.say, src })) }) + ";");' "$tmp/rec/one.m4a" \
    < <(node "$ROOT/tools/narration.mjs" "$tmp/rec/talk.scene.js") > "$tmp/rec/talk.voice/voice.js"
  # Each step's length goes into the lint block, so a ranged recording can be checked against its step.
  printf "document.addEventListener('DOMContentLoaded', () => { document.getElementById('lint').textContent += 'step-times ' + Motion.player.C.steps.map(s => (s.t1 - s.t0).toFixed(3)).join(' ') + '\\\\n'; });\n" >> "$tmp/rec/talk.scene.js"
  "$ROOT/bin/motion" build "$tmp/rec/talk.scene.js" > /dev/null 2>&1 || true
  lint=$("$ROOT/bin/motion" check "$tmp/rec/talk.html" 2>&1 || true)
  want=$(printf '%s\n' "$lint" | grep -o '^duration [0-9.]*' | cut -d' ' -f2)
  step2=$(printf '%s\n' "$lint" | awk '/^step-times / { print $3 }')
  # Every recording runs with its own TMPDIR, so leftovers (Chrome profiles, Chrome processes) can be told apart.
  rtmp="$tmp/rec/tmpdir" && mkdir -p "$rtmp"
  TMPDIR=$rtmp MOTION_FPS=10 "$ROOT/bin/motion" record "$tmp/rec/talk.html" > /dev/null 2>&1 || true
  # Value: protects=a GIF is scaled to the documented 960 px default and record's summary line reports that width, not the
  #   1600x1000 capture; fails_when=the scale filter or default changes, or the summary reverts to W x H; why_new=the GIF was
  #   only checked to be non-empty; seam=none
  # On Linux an absolute profile temp path this long used to abort Chrome at startup.
  giftmp=$rtmp
  if [ "$(uname -s)" = Linux ]; then
    giftmp="$rtmp/nested-project-with-a-long-temporary-directory-for-recordings"
    mkdir "$giftmp"
  fi
  gifsum=$(TMPDIR=$giftmp MOTION_FPS=5 "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$tmp/rec/talk.gif" 2 2> /dev/null || true)
  got=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/rec/talk.mp4" 2>/dev/null || true)
  size=$(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 "$tmp/rec/talk.mp4" 2>/dev/null || true)
  aud=$(ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 "$tmp/rec/talk.mp4" 2>/dev/null || true)
  gsize=$(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 "$tmp/rec/talk.gif" 2>/dev/null || true)
  if [ "${size%,}" = "1600,1000" ] && [ "$aud" = "aac" ] && node -e 'process.exit(Math.abs(process.argv[1] - process.argv[2]) < .2 ? 0 : 1)' "$got" "$want" &&
     [ "${gsize%,}" = "960,600" ] && printf '%s\n' "$gifsum" | grep -q '^recorded .*talk\.gif (.*, 960px wide, ' && ! printf '%s\n' "$gifsum" | grep -q '1600x1000'; then
    echo "ok   record: MP4 with narration (${got}s of ${want}s), GIF of one step at 960 px (and the summary says so)"
  else
    echo "FAIL record (size '$size', audio '$aud', duration '$got' vs '$want', GIF '$gsize', summary '$gifsum')"; fail=1
  fi
  printf '#!/bin/sh\nexit 19\n' > "$tmp/rec/quit-chrome"
  chmod +x "$tmp/rec/quit-chrome"
  rc=0
  out=$(cd "$tmp/rec" && TMPDIR=$rtmp MOTION_CHROME=./quit-chrome "$M" record talk.html quit.mp4 2>&1) || rc=$?
  if [ "$rc" = 1 ] && [ "$out" = 'record: Chrome exited unexpectedly (code 19)' ] && [ ! -e "$tmp/rec/quit.mp4" ]; then
    echo "ok   record reports an early browser exit, including with a relative browser path"
  else
    echo "FAIL record early exit ($rc): $out"; fail=1
  fi
  out=$(TMPDIR=$rtmp "$ROOT/bin/motion" record "$tmp/rec/talk.html" 9-12 2>&1 || true)
  printf '%s\n' "$out" | grep -q 'out of range; the explainer has steps 1-2' && echo "ok   record rejects a step range past the end" || { echo "FAIL record range"; printf '%s\n' "$out"; fail=1; }
  # Value: protects=record refuses 3-, -3, 1-2-3 and x.mov with the output-or-range hint, and a backwards 2-1 as out of
  #   range, each exiting non-zero; fails_when=bin/motion's argument case or record.mjs's b >= a guard is loosened;
  #   why_new=only a range past the end (9-12) is checked above; seam=none
  bad=""
  for a in 3- -3 1-2-3 x.mov; do
    if out=$(TMPDIR=$rtmp "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$a" 2>&1); then bad="$bad $a(exit 0)"
    elif ! printf '%s\n' "$out" | grep -qF "want an output file (.mp4, .webm, .gif) or a step range like 3-6, got '$a'"; then bad="$bad $a"; fi
  done
  for r in 2-1 2-0; do  # 2-0 used to record step 2 alone: `b || a` read the 0 as "no end"
    if out=$(TMPDIR=$rtmp "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$r" 2>&1); then bad="$bad $r(exit 0)"
    elif ! printf '%s\n' "$out" | grep -qF "steps $r out of range; the explainer has steps 1-2"; then bad="$bad $r"; fi
  done
  [ -z "$bad" ] && echo "ok   record refuses malformed ranges, unknown outputs and a backwards range" || { echo "FAIL record arguments:$bad"; fail=1; }
  # Value: protects=.webm output (VP9 + Opus) and a step range's narration starting at the range start, not at the step's
  #   absolute time; fails_when=the webm encoder args break, the range picks the wrong steps or clips skip `- t0`;
  #   why_new=only MP4 (whole explainer) and a silent GIF are recorded above; seam=none
  TMPDIR=$rtmp MOTION_FPS=5 "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$tmp/rec/step2.webm" 2 > /dev/null 2>&1 || true
  codecs=$(ffprobe -v error -show_entries stream=codec_name -of csv=p=0 "$tmp/rec/step2.webm" 2>/dev/null | tr '\n' ' ')
  wgot=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/rec/step2.webm" 2>/dev/null || true)
  loud=$(ffmpeg -v info -t 0.5 -i "$tmp/rec/step2.webm" -vn -af volumedetect -f null - 2>&1 | awk '/max_volume/ { print $(NF - 1) }')
  if [ "$codecs" = "vp9 opus " ] && node -e 'process.exit(Math.abs(process.argv[1] - process.argv[2]) < .25 && process.argv[3] > -30 ? 0 : 1)' "$wgot" "$step2" "${loud:--99}"; then
    echo "ok   record: WebM of step 2 (${wgot}s of ${step2}s), its narration starts with the clip"
  else
    echo "FAIL record webm range (codecs '$codecs', duration '$wgot' vs step 2 '$step2', first 0.5 s peak '${loud}' dB)"; fail=1
  fi
  # Value: protects=a failed encode makes record exit 1 with 'record: ffmpeg failed' and no success line (the cleanup check
  #   below covers its Chrome and profile); fails_when=enc.status is ignored or the die is dropped; why_new=every failing
  #   record above dies before encoding; seam=none (a stub ffmpeg on PATH fails like a real one)
  mkdir -p "$tmp/rec/fakebin" && printf '#!/bin/sh\necho "ffmpeg: forced failure" >&2\nexit 1\n' > "$tmp/rec/fakebin/ffmpeg" && chmod +x "$tmp/rec/fakebin/ffmpeg"
  out=$(PATH="$tmp/rec/fakebin:$PATH" TMPDIR=$rtmp MOTION_FPS=5 "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$tmp/rec/fail.gif" 2 2>&1) && rc=0 || rc=$?
  if [ "$rc" = 1 ] && printf '%s\n' "$out" | grep -q '^record: ffmpeg failed$' && ! printf '%s\n' "$out" | grep -q '^recorded '; then
    echo "ok   record: a failed encode exits 1 with 'record: ffmpeg failed'"
  else
    echo "FAIL record ffmpeg failure (exit $rc)"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
  fi
  # Value: protects=a failed encode leaves an earlier recording at the same path untouched and no .part file behind;
  #   fails_when=ffmpeg writes straight to the output again; why_new=a review reproduced a good video being truncated; seam=none
  printf 'GOOD' > "$tmp/rec/keep.gif"
  PATH="$tmp/rec/fakebin:$PATH" TMPDIR=$rtmp MOTION_FPS=5 "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$tmp/rec/keep.gif" 2 > /dev/null 2>&1 || true
  if [ "$(cat "$tmp/rec/keep.gif")" = GOOD ] && ! ls -a "$tmp/rec" | grep -q '\.part\.'; then echo "ok   record: a failed encode keeps the earlier file and leaves no partial one"
  else echo "FAIL record overwrote the earlier file or left a .part file"; fail=1; fi
  # Streaming failures must exit within 10 s, including when a write is backpressured.
  cat > "$tmp/rec/fakebin/ffmpeg" <<'SH'
#!/bin/sh
for part do :; done
printf 'PARTIAL' > "$part"
echo "ffmpeg: forced failure ($ENCODER_FAILURE)" >&2
if [ "$ENCODER_FAILURE" = after-input ]; then dd bs=1 count=1 of=/dev/null 2>/dev/null; fi
exit 1
SH
  if PATH="$tmp/rec/fakebin:$PATH" MOTION_FPS=5 python3 - "$ROOT/bin/motion" "$tmp/binary-search.html" "$tmp/rec" <<'PYTEST'
import os
from pathlib import Path
import signal
import subprocess
import sys
import time

motion, html, folder = sys.argv[1:]
failed = False
for kind in ("mp4", "webm"):
    for mode in ("immediate", "after-input"):
        work = Path(folder, f"{kind}-{mode}")
        work.mkdir()
        target = work / f"keep.{kind}"
        target.write_bytes(b"GOOD")
        proc = subprocess.Popen(
            [motion, "record", html, str(target), "1"],
            env=dict(os.environ, TMPDIR=str(work), ENCODER_FAILURE=mode),
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, start_new_session=True,
        )
        try:
            output = proc.communicate(timeout=10)[0].decode(errors="replace")
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGTERM)
            try:
                output = proc.communicate(timeout=2)[0].decode(errors="replace")
            except subprocess.TimeoutExpired:
                os.killpg(proc.pid, signal.SIGKILL)
                output = proc.communicate()[0].decode(errors="replace")
            print(f"FAIL record {kind} {mode}: watchdog timed out after 10 s")
            print(output.strip())
            failed = True
            continue

        # Give killed processes a moment to disappear from the process table.
        for _ in range(10):
            rows = subprocess.check_output(["ps", "-axo", "pid=,pgid=,stat=,command="], text=True)
            children = [row for row in rows.splitlines() if
                        not row.split(maxsplit=3)[2].startswith("Z") and
                        (row.split(maxsplit=3)[1] == str(proc.pid) or str(work) in row)]
            if not children:
                break
            time.sleep(0.2)
        if (proc.returncode == 1 and "record: ffmpeg failed" in output.splitlines()
                and not any(line.startswith("recorded ") for line in output.splitlines())
                and set(work.iterdir()) == {target} and target.read_bytes() == b"GOOD" and not children):
            print(f"ok   record: {kind} {mode} exits 1, preserves output and cleans up")
        else:
            print(f"FAIL record {kind} {mode} (exit {proc.returncode}, files {list(work.iterdir())}, processes {children})")
            print(output.strip())
            failed = True
sys.exit(failed)
PYTEST
  then :; else fail=1; fi
  # Value: protects=record refuses bad MOTION_FPS / MOTION_SCALE / MOTION_GIF_WIDTH, a missing output folder and an unknown
  #   MOTION_VOICE with a message naming the problem, before capturing; fails_when=a setting reaches ffmpeg unchecked (NaN
  #   fps used to end in a bare "ffmpeg failed") or abspath turns nodir/x.mp4 into /x.mp4; why_new=QA and review
  #   reproduced each; seam=none
  bad=""
  for kv in MOTION_FPS=abc MOTION_FPS=0 MOTION_FPS=-5 MOTION_SCALE=abc MOTION_GIF_WIDTH=-7; do
    if out=$(env "$kv" TMPDIR=$rtmp "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$tmp/rec/set.gif" 2 2>&1); then bad="$bad $kv(exit 0)"
    elif ! printf '%s\n' "$out" | grep -q "${kv%%=*} must be"; then bad="$bad $kv"; fi
  done
  out=$(TMPDIR=$rtmp "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$tmp/rec/nodir/x.mp4" 2 2>&1) && bad="$bad nodir(exit 0)"
  printf '%s\n' "$out" | grep -q 'no such folder for the output' || bad="$bad nodir"
  out=$(TMPDIR=$rtmp MOTION_VOICE=nope "$ROOT/bin/motion" record "$tmp/rec/talk.html" "$tmp/rec/voice.webm" 2 2>&1) && bad="$bad voice(exit 0)"
  printf '%s\n' "$out" | grep -qF 'no voice named nope; this explainer has af_heart' || bad="$bad voice"
  printf '%s\n' "$out" | grep -q 'frames in' && bad="$bad voice(captured first)"
  [ -z "$bad" ] && echo "ok   record refuses bad settings, a missing folder and an unknown voice before capturing" || { echo "FAIL record checks:$bad"; fail=1; }
  # Value: protects=record stops every Chrome it started and removes its temp profile, on success, on an early error and
  #   after a failed encode; fails_when=cleanup's pkill/rmSync is dropped or the error path exits without it;
  #   why_new=nothing checks what record leaves behind; seam=none
  left=""
  for i in 1 2 3 4 5 6 7 8 9 10; do
    left=$(ls -d "$rtmp"/motion-record-* 2>/dev/null; pgrep -f "$rtmp" 2>/dev/null || true)
    [ -z "$left" ] && break
    sleep 0.2
  done
  [ -z "$left" ] && echo "ok   record leaves no Chrome process or temp profile behind (successful, failing and refused runs)" || { echo "FAIL record cleanup"; printf '%s\n' "$left" | sed 's/^/     /'; pkill -f "$rtmp" 2>/dev/null || true; fail=1; }
else
  echo "skip record (no ffmpeg)"
fi

# Images: local files are embedded; missing files, remote URLs and unknown formats fail the build.
out=$("$ROOT/bin/motion" build "$ROOT/test/image.scene.js" "$tmp/image.html" 2>&1 || true)
if printf '%s\n' "$out" | grep -q '^test-pass 4' && printf '%s\n' "$out" | grep -q '^OK: no issues'; then echo "ok   image: embedded, fitted, clipped, captioned"
else echo "FAIL image"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1; fi
bad=0
# Each bad src must fail with its own reason (a deleted remote-URL guard would otherwise pass as "not found").
bad=""
touch "$tmp/logo.bmp"
for pair in "missing.png|image not found" "https://example.com/a.png|remote images" "http://example.com/a.png|remote images" \
            "//cdn.example.com/a.png|remote images" "logo.bmp|use a png"; do
  src=${pair%%|*} msg=${pair#*|}
  printf "Motion.scene({ title: 't', elements: [{ id: 'i', type: 'image', src: '%s', x: 800, y: 450 }], steps: [{ title: 's', do: [{ show: 'i' }] }] });\n" "$src" > "$tmp/img-bad.scene.js"
  if "$ROOT/bin/motion" build "$tmp/img-bad.scene.js" > "$tmp/img-bad.log" 2>&1 || ! grep -q "$msg" "$tmp/img-bad.log"; then bad="$bad $src"; fi
done
[ -z "$bad" ] && echo "ok   image: missing, remote and unknown files fail with a reason" || { echo "FAIL image errors:$bad"; fail=1; }
# Value: protects=only image objects are scanned (a code panel quoting `{ src: 'app.js' }` builds), a double-quoted path
#   with an apostrophe is read whole, paths stay inside the scene's folder (../, absolute and symlinks refused, subfolders
#   fine) and a failed build leaves no scratch folder; fails_when=embed_images goes back to scanning all text, splits on
#   either quote, or stops checking containment; why_new=review reproduced each; seam=none
bad=""
mkdir -p "$tmp/imgs/s/img" && cp "$ROOT/test/logo.svg" "$tmp/imgs/outside.svg" && cp "$ROOT/test/logo.svg" "$tmp/imgs/s/img/ok.svg"
cp "$ROOT/test/logo.svg" "$tmp/imgs/s/Alan's logo.svg" && ln -sf "$tmp/imgs/outside.svg" "$tmp/imgs/s/link.svg"
img_scene() { printf "Motion.scene({ title: 't', elements: [%s{ id: 'i', type: 'image', src: %s, x: 800, y: 450, w: 300, h: 200 }], steps: [{ title: 's', do: [{ show: 'i' }] }] });\n" "$2" "$1" > "$tmp/imgs/s/a.scene.js"; }
img_build() { TMPDIR="$tmp/imgs/tmp" "$ROOT/bin/motion" build "$tmp/imgs/s/a.scene.js" "$tmp/imgs/s/a.html" 2>&1; }
mkdir -p "$tmp/imgs/tmp"
img_scene "'img/ok.svg'" "{ id: 'k', type: 'code', x: 400, y: 150, lines: [\"const img = { src: 'app.js' };\"] }, "
img_build | grep '^OK: no issues' > /dev/null || bad="$bad code-panel"
# A citation must neither hide the image nor be scanned for another image.
cat > "$tmp/imgs/s/a.scene.js" <<'EOF'
Motion.scene({ title: 'Proof', investigacion: 1, elements: [
  // { type: 'image', src: 'comment.png' }
  { id: 'i', src: 'img/ok.svg', label: 'Sample', x: 800, y: 450,
    datos: [{ texto: 'A drawing', estado: 'verificado',
      fuente: [{ archivo: 'img/ok.svg' }, { cita: "Syntax { type: 'image', src: 'quoted.png' }" }] }],
    type: /* after the nested field */ 'image' },
], steps: [{ title: 'Image', do: [{ show: 'i' }] }] });
EOF
img_build | grep '^OK: no issues' > /dev/null || bad="$bad nested-evidence"
img_scene "\"Alan's logo.svg\"" ""
img_build | grep '^OK: no issues' > /dev/null || bad="$bad apostrophe"
for pair in "'../outside.svg'|outside the scene" "'$tmp/imgs/outside.svg'|absolute path" "'link.svg'|is a symlink"; do
  img_scene "${pair%%|*}" ""
  img_build | grep -q "${pair#*|}" || bad="$bad ${pair%%|*}"
done
ls -d "$tmp/imgs/tmp"/motion-build.* > /dev/null 2>&1 && bad="$bad leftover-scratch"
[ -z "$bad" ] && echo "ok   image paths: only image objects, whole quoted names, inside the scene folder, no scratch left" || { echo "FAIL image paths:$bad"; fail=1; }
# Value: protects=the player's own image lint (no src, a src the build could not embed, unknown fit), inline data: URIs
#   passing the build untouched, and a caption counting toward overlaps; fails_when=imageSrc accepts unembedded names,
#   the data: filter or the caption's bbox term is dropped; why_new=the checks above stop at the build's own errors; seam=none
uri="data:image/svg+xml;base64,$(openssl base64 -A < "$ROOT/test/logo.svg")"
cat > "$tmp/img-lint.scene.js" <<EOF
const shot = 'logo.svg';  // a name the build cannot read from the scene text, so it is never embedded
Motion.scene({ title: 't', elements: [
  { id: 'computed', type: 'image', src: shot, x: 300, y: 200, w: 200, h: 120 },
  { id: 'nosrc', type: 'image', x: 700, y: 200, w: 200, h: 120 },
  { id: 'odd', type: 'image', src: '$uri', fit: 'stretch', x: 1100, y: 200, w: 200, h: 120 },
  { id: 'cap', type: 'image', src: '$uri', x: 500, y: 500, w: 300, h: 160, label: 'Caption' },
  { id: 'below', type: 'box', x: 500, y: 650, label: 'Below' },
  { id: 'nocap', type: 'image', src: '$uri', x: 1100, y: 500, w: 300, h: 160 },
  { id: 'below2', type: 'box', x: 1100, y: 650, label: 'Below' },
], steps: [{ title: 's', do: [{ show: ['computed', 'nosrc', 'odd', 'cap', 'below', 'nocap', 'below2'] }] }] });
EOF
cp "$ROOT/test/logo.svg" "$tmp/logo.svg"
out=$("$ROOT/bin/motion" build "$tmp/img-lint.scene.js" "$tmp/img-lint.html" 2>&1 || true)
want="image 'computed': 'logo.svg' was not embedded|image 'nosrc' has no src|image 'odd': unknown fit 'stretch'|'cap' overlaps 'below'"
missing=$(printf '%s\n' "$want" | tr '|' '\n' | while read -r w; do printf '%s\n' "$out" | grep -q "$w" || echo "$w"; done)
if [ -z "$missing" ] && printf '%s\n' "$out" | grep -q '^FAIL: 2 error(s)' && ! printf '%s\n' "$out" | grep -qE "image not found|'(odd|cap|nocap)'.*not embedded|nocap' overlaps"; then
  echo "ok   image lint: no src, unembedded src, unknown fit, data: URIs, captions overlap"
else
  echo "FAIL image lint"; printf '%s\n' "missing: $missing" "$out" | sed 's/^/     /'; fail=1
fi

# CLI: help is not an error, unknown commands are named, sizes are strict.
if "$M" --help | grep -q '^usage:' && "$M" | grep -q '^usage:'; then echo "ok   help on stdout, exit 0"; else echo "FAIL help"; fail=1; fi
if out=$("$M" frob x 2>&1); then echo "FAIL unknown command exits 0"; fail=1
elif printf '%s\n' "$out" | grep -q "unknown command 'frob'"; then echo "ok   unknown command is named"; else echo "FAIL unknown command message"; fail=1; fi
[ "$("$M" --version)" = "$(cat "$ROOT/VERSION")" ] && echo "ok   --version" || { echo "FAIL --version"; fail=1; }
grep -q "\"version\": \"$(cat "$ROOT/VERSION")\"" "$ROOT/.claude-plugin/plugin.json" && echo "ok   plugin.json version matches VERSION" || { echo "FAIL plugin.json version differs from VERSION"; fail=1; }
bad=0
for s in 12 12x x9 1x2x3 axb; do "$M" open "$ROOT/docs/index.html" "$s" > /dev/null 2>&1 && bad=1; done
[ $bad = 0 ] && echo "ok   open rejects malformed sizes" || { echo "FAIL open accepted a malformed size"; fail=1; }

# new: the starter builds with no warnings, never overwrites, rejects unknown templates.
if (cd "$tmp" && "$M" new starter > /dev/null && "$M" build starter.scene.js > starter.log && grep -q '^OK: no issues' starter.log) &&
   ! (cd "$tmp" && "$M" new starter > /dev/null 2>&1) && ! (cd "$tmp" && "$M" new other nope > /dev/null 2>&1); then
  echo "ok   new: starter lints clean, no overwrite, unknown template refused"
else
  echo "FAIL new"; fail=1
fi

# Windows line endings build clean; new creates missing folders; a missing Chrome is one clear error.
printf "Motion.scene({ title: 't', elements: [{ id: 'a', type: 'box', x: 800, y: 450, label: 'A' }],\r\n  steps: [{ title: 's', do: [{ show: 'a' }] }] });\r\n" > "$tmp/crlf.scene.js"
"$M" build "$tmp/crlf.scene.js" > "$tmp/crlf.log" 2>&1 && grep -q '^OK: no issues' "$tmp/crlf.log" && echo "ok   CRLF scenes build clean" || { echo "FAIL CRLF scene"; fail=1; }
(cd "$tmp" && "$M" new deep/er/topic > /dev/null) && [ -f "$tmp/deep/er/topic.scene.js" ] && echo "ok   new creates missing folders" || { echo "FAIL new into a new folder"; fail=1; }
out=$(MOTION_CHROME=/nonexistent "$M" build "$tmp/crlf.scene.js" 2>&1 || true)
if [ "$(printf '%s\n' "$out" | grep -c '^motion:')" = 1 ] && printf '%s\n' "$out" | grep -q 'Chrome not found'; then
  echo "ok   missing Chrome is one clear error"
else
  echo "FAIL missing Chrome message"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi

out=$("$M" shot "$ROOT/docs/binary-search.html" 99 2>&1 || true)
printf '%s\n' "$out" | grep -q 'step 99 is out of range; .* has steps 1-' && echo "ok   shot rejects a step past the end" || { echo "FAIL shot range"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1; }

# Lint suggests the closest name, and JS errors point at the scene's own line.
cat > "$tmp/typo.scene.js" <<'EOF'
Motion.scene({ title: 't', elements: [{ id: 'cache', type: 'bxo', x: 800, y: 450 }, { id: 'db', type: 'box', x: 400, y: 450 }],
  steps: [{ title: 's', do: [{ show: 'dbb' }, { flwo: 'db' }] }] });
EOF
out=$("$M" build "$tmp/typo.scene.js" 2>&1 || true)
if printf '%s\n' "$out" | grep -q "unknown type 'bxo'. Did you mean 'box'?" &&
   printf '%s\n' "$out" | grep -q "unknown id 'dbb'. Did you mean 'db'?" &&
   printf '%s\n' "$out" | grep -q "Did you mean 'flow'?"; then
  echo "ok   lint suggests the closest type, id and verb"
else
  echo "FAIL did-you-mean"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi
printf "Motion.scene({ title: 't', elements: [], steps: [{ title: 's', do: [] }] });\n\nnotDefined();\n" > "$tmp/rt.scene.js"
out=$("$M" build "$tmp/rt.scene.js" 2>&1 || true)
if printf '%s\n' "$out" | grep -q 'notDefined is not defined (rt.scene.js:3)'; then
  echo "ok   JS errors name the scene line"
else
  echo "FAIL JS error line"; printf '%s\n' "$out" | sed 's/^/     /'; fail=1
fi
exit $fail
