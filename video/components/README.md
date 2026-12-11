# Lesson video kit

Shared pieces for every AlgoArch lesson video. A video is built from a **script** (`lessons/<id>/scenes.json`), a **narration** (Kokoro voice, one wav per scene), **word timestamps** (`words.json`) and one **scene file** per scene.

## Pipeline

```powershell
. .\video\env.ps1                                              # once per PowerShell session
.\video\.venv-tts\Scripts\python.exe video\tools\narrate.py ds28           # narration + timings.json
cd video\lessons\ds28; npx hyperframes@0.9.89 transcribe audio\narration.wav --engine parakeet   # words.json (copy transcript.json to words.json)
node video\tools\build-lesson.js ds28                          # writes lessons\ds28\index.html
cd video\lessons\ds28; npx hyperframes@0.9.89 snapshot --at 5,30,60    # look at stills before rendering
```

Render in clips of 15 s or less and join them (long single renders slow down on this machine): `node video/tools/render-lesson.js ds28` (add `--draft` to preview).

## Writing a scene

`lessons/<id>/scenes/<scene id>.js`:

```js
Scenes.queue = function (tl, ctx) {
  var el = ctx.el;                                              // the full-frame scene element
  var card = Kit.el(el, 'card pad abs', '<div class="h3">How many people are ahead?</div>', { left: 300, top: 300, width: 800 });
  Kit.show(tl, card, ctx.at('Imagine you are'));                // appear when the narrator says that phrase
  Kit.hide(tl, card, ctx.after('adds one'));
};
```

Rules: tweens go on the master timeline `tl` at absolute seconds (`ctx.t0 + offset`, `ctx.at(phrase)`, `ctx.after(phrase)`); everything is a pure function of time (no `Date.now`, no `Math.random`); content stays in the safe area (x 100 to 1820, y 150 to 880; the chapter label sits above and the captions below); text at least 28 px; one idea on screen at a time; something moves on every sentence; show the lesson's real numbers. Use `ctx.at` so the picture follows the voice. `Kit.counter`, `Kit.show`, `Kit.pop`, `Kit.hide`, `Kit.move`, `Kit.draw`, `Kit.codeCard`, `Kit.node`, `Kit.edge`, `Kit.arrow`, `Kit.typeText` are in `lesson-kit.js`; classes (`card`, `h1`, `h2`, `h3`, `body`, `big`, `badge`, `code`, `note`, `bubble`, colours `acc grn amb red blu cya`) are in `lesson-kit.css`.

## Brand

`video/tools/build-brand.js` builds `video/brand/intro` (4 s) and `video/brand/outro` (6 s). They are rendered once and reused by every video. The brand is the name AlgoArch and its mark: no web address, no figures.
