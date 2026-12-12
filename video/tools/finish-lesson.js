#!/usr/bin/env node
'use strict';
// Final polish of a rendered lesson video, no re-render of the scenes:
//   node video/tools/finish-lesson.js ds28
// Takes video/out/<id>/<id>-base.mp4 (hook, intro, chapters, outro, joined by render-lesson.js) and writes video/out/<id>/<id>.mp4 with
//   1. a 3 s lesson title card (track, lesson title, AlgoArch) before the hook, so the narration never starts cold, and a fade out at the end
//   2. quiet sound cues under the narration (tick while numbers roll or code lines light, pop, chapter blip, closing chime), taken from the
//      cues the kit recorded (Kit.sfx); no whooshes, about 20 dB under the voice (Motion-Graphics-with-Claude-Code guide, P13)
//   3. loudness mastering to -14 LUFS, true peak -1.5 dB (guide, P15), two passes
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const id = process.argv[2];
if (!id) { console.error('usage: finish-lesson.js <lesson id>'); process.exit(2); }
const VIDEO = path.join(__dirname, '..');
const lessonDir = path.join(VIDEO, 'lessons', id);
const out = path.join(VIDEO, 'out', id);
const base = path.join(out, `${id}-base.mp4`), final = path.join(out, `${id}.mp4`);
if (!fs.existsSync(base)) { console.error('missing ' + base + ' (run render-lesson.js first)'); process.exit(1); }
const LEAD = 3.0, FADE_OUT = 0.9, INTRO = 4, SR = 48000;   // LEAD = the lesson title card that opens the video
const log = (m) => console.log(`[${new Date().toTimeString().slice(0, 8)}] ${m}`);
function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, shell: cmd === 'npx' && process.platform === 'win32' });
  if (r.status !== 0) { console.error((r.stdout || '') + (r.stderr || '')); throw new Error(`${cmd} failed`); }
  return (r.stdout || '') + (r.stderr || '');
}

// 0. the title card, rendered once per lesson
const title = path.join(out, `${id}-title.mp4`);
if (!fs.existsSync(title)) {
  run('node', [path.join(__dirname, 'build-title.js'), id]);
  run('npx', ['--yes', 'hyperframes@0.9.89', 'render', '--quality', 'looks', '-o', title], path.join(lessonDir, '_title'));
  log('title card rendered');
}
// 1. the cues, read from the page with headless Chrome
const chrome = (function find(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { const r = find(f); if (r) return r; } else if (e.name === 'chrome-headless-shell.exe' || e.name === 'chrome-headless-shell') return f; } return null; })(path.join(require('os').homedir(), '.cache', 'hyperframes', 'chrome'));
if (!chrome) throw new Error('headless chrome not found in ~/.cache/hyperframes/chrome');
const page = 'file:///' + path.join(lessonDir, 'index.html').replace(/\\/g, '/');
const dom = run(chrome, ['--no-sandbox', '--allow-file-access-from-files', '--virtual-time-budget=8000', '--dump-dom', page]);
const m = dom.match(/<script type="application\/json" id="sfx-data">([\s\S]*?)<\/script>/);
if (!m) throw new Error('no sound cues found in the page (is the kit up to date? run build-lesson.js)');
let cues = JSON.parse(m[1]);
const timing = JSON.parse(fs.readFileSync(path.join(lessonDir, 'timings.json'), 'utf8'));
const hookEnd = timing.scenes[0].start + timing.scenes[0].duration;
cues = cues.map((c) => ({ ...c, t: (c.t < hookEnd ? c.t : c.t + INTRO) + LEAD }));
cues.push({ t: 0.5, k: 'chapter', v: 0.9 });
cues.sort((a, b) => a.t - b.t);
const thin = []; let last = -1;   // no two cues closer than 0.11 s
for (const c of cues) { if (c.t - last >= 0.11) { thin.push(c); last = c.t; } }
log(`${cues.length} cues, ${thin.length} kept`);

// 2. synthesise them (mono, 48 kHz)
const dur = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', base]).trim()) + LEAD;
const buf = new Float32Array(Math.ceil((dur + 1) * SR));
function add(t, len, fn, gain) { const s0 = Math.round(t * SR), n = Math.round(len * SR); for (let i = 0; i < n && s0 + i < buf.length; i++) buf[s0 + i] += gain * fn(i / SR, i / n); }
const env = (x, a, k) => Math.min(1, x / a) * Math.exp(-k * x);
const SYN = {
  tick: (t) => 0.8 * Math.sin(2 * Math.PI * 1900 * t) * env(t, 0.002, 90) + 0.3 * Math.sin(2 * Math.PI * 3300 * t) * env(t, 0.002, 130),
  pop: (t) => Math.sin(2 * Math.PI * (300 + 220 * Math.exp(-t * 40)) * t) * env(t, 0.003, 38),
  chapter: (t) => (Math.sin(2 * Math.PI * 392 * t) + 0.5 * Math.sin(2 * Math.PI * 588 * t)) * env(t, 0.012, 7),
  chime: (t) => (Math.sin(2 * Math.PI * 880 * t) + 0.6 * Math.sin(2 * Math.PI * 1318.5 * t) + 0.25 * Math.sin(2 * Math.PI * 1760 * t)) * env(t, 0.008, 2.6),
};
const LEN = { tick: 0.06, pop: 0.12, chapter: 0.6, chime: 1.8 };
const GAIN = { tick: 0.07, pop: 0.09, chapter: 0.07, chime: 0.09 };
for (const c of thin) if (SYN[c.k]) add(c.t, LEN[c.k], SYN[c.k], GAIN[c.k] * c.v);
const pcm = Buffer.alloc(buf.length * 2);
for (let i = 0; i < buf.length; i++) pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(buf[i] * 32767))), i * 2);
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22);
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
const sfx = path.join(out, `${id}-sfx.wav`);
fs.writeFileSync(sfx, Buffer.concat([hdr, pcm]));

// 3. mix and measure loudness, then the final encode
const mix = path.join(out, `${id}-mix.wav`);
const lead = Math.round(LEAD * 1000);
const mixFilter = `[0:a]adelay=${lead}|${lead},apad[v];[1:a]aformat=sample_rates=${SR}:channel_layouts=mono[s];[v]aformat=channel_layouts=stereo[vs];[s]pan=stereo|c0=c0|c1=c0[ss];[vs][ss]amix=inputs=2:normalize=0:duration=first[m]`;
run('ffmpeg', ['-v', 'error', '-y', '-i', base, '-i', sfx, '-filter_complex', mixFilter, '-map', '[m]', '-t', String(dur), '-ar', String(SR), mix]);
const meas = run('ffmpeg', ['-hide_banner', '-nostats', '-i', mix, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
const j = JSON.parse(meas.slice(meas.lastIndexOf('{'), meas.lastIndexOf('}') + 1));
log(`measured ${j.input_i} LUFS, true peak ${j.input_tp} dB`);
const ln = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
const vf = `[0:v]fps=30,setsar=1[a];[1:v]fps=30,setsar=1[b];[a][b]concat=n=2:v=1:a=0,fade=t=out:st=${(dur - FADE_OUT).toFixed(2)}:d=${FADE_OUT}[v]`;
const af = `${ln},afade=t=out:st=${(dur - FADE_OUT).toFixed(2)}:d=${FADE_OUT}`;
run('ffmpeg', ['-v', 'error', '-y', '-i', title, '-i', base, '-i', mix, '-filter_complex', vf, '-af', af, '-map', '[v]', '-map', '2:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
  '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(dur), '-movflags', '+faststart', final]);
const after = run('ffmpeg', ['-hide_banner', '-nostats', '-i', final, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
const a = JSON.parse(after.slice(after.lastIndexOf('{'), after.lastIndexOf('}') + 1));
log(`done: ${final} (${dur.toFixed(1)} s), ${a.input_i} LUFS, true peak ${a.input_tp} dB`);
