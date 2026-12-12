#!/usr/bin/env node
'use strict';
// Renders a lesson video in short clips and joins them with the AlgoArch intro and outro.
//   . .\video\env.ps1                                     (once per PowerShell session: node 22, ffmpeg, voice tools)
//   node video/tools/render-lesson.js ds28 [--draft] [--clip-seconds 15]
// Why clips: on this machine a long single render slows down (30 s in one go took 14 minutes, two 15 s clips took 5), so the
// video is rendered in clips of at most 15 s and joined with ffmpeg. Clips that already exist are skipped, so an interrupted run resumes.
// Order of the final video: hook, AlgoArch intro (4 s), the chapters, AlgoArch outro (6 s). The intro and outro are rendered once
// (video/out/brand-intro.mp4, brand-outro.mp4) and reused by every lesson.
// Output: video/out/<id>/<id>.mp4 (and video/out/<id>/clips/*.mp4). video/out is git-ignored.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const id = process.argv[2];
if (!id) { console.error('usage: render-lesson.js <lesson id> [--draft] [--clip-seconds N]'); process.exit(2); }
const draft = process.argv.includes('--draft');
const ci = process.argv.indexOf('--clip-seconds');
const CLIP = ci >= 0 ? Number(process.argv[ci + 1]) : 15;
const quality = draft ? 'draft' : 'looks';
const VIDEO = path.join(__dirname, '..');
const lessonDir = path.join(VIDEO, 'lessons', id);
const out = path.join(VIDEO, 'out', id + (draft ? '-draft' : ''));
const clips = path.join(out, 'clips');
fs.mkdirSync(clips, { recursive: true });
const HF = ['--yes', 'hyperframes@0.9.89'];

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.error((r.stdout || '') + (r.stderr || '')); throw new Error(`${cmd} ${args.slice(0, 4).join(' ')} failed (${r.status})`); }
  return (r.stdout || '') + (r.stderr || '');
}
const log = (m) => console.log(`[${new Date().toTimeString().slice(0, 8)}] ${m}`);
const timing = JSON.parse(fs.readFileSync(path.join(lessonDir, 'timings.json'), 'utf8'));
const total = timing.total;
const hookEnd = timing.scenes[0].start + timing.scenes[0].duration;

// 1. brand clips, once
function brand(name) {
  const f = path.join(VIDEO, 'out', `brand-${name}.mp4`);
  if (fs.existsSync(f)) return f;
  log(`rendering brand ${name} (once)`);
  run('node', [path.join(VIDEO, 'tools', 'build-brand.js')], VIDEO);
  run('npx', [...HF, 'render', '--quality', 'looks', '-o', f], path.join(VIDEO, 'brand', name));
  return f;
}
const introFile = brand('intro'), outroFile = brand('outro');

// 2. lesson clips
run('node', [path.join(VIDEO, 'tools', 'build-lesson.js'), id], VIDEO);
const bounds = [0];
const push = (t) => { if (t > bounds[bounds.length - 1] + 0.01) bounds.push(t); };
for (let t = CLIP; t < hookEnd - 0.01; t += CLIP) push(t);
push(hookEnd);
for (let t = hookEnd + CLIP; t < total - 0.01; t += CLIP) push(t);
push(total);
const files = [];
for (let i = 0; i < bounds.length - 1; i++) {
  const s = bounds[i], e = bounds[i + 1];
  const f = path.join(clips, `clip-${String(i).padStart(3, '0')}.mp4`);
  files.push({ f, end: e });
  if (fs.existsSync(f)) { log(`clip ${i + 1}/${bounds.length - 1} exists`); continue; }
  const t0 = Date.now();
  run('npx', [...HF, 'render', '--quality', quality, '--start', s.toFixed(3), '--end', e.toFixed(3), '-o', f], lessonDir);
  log(`clip ${i + 1}/${bounds.length - 1} (${s.toFixed(1)} to ${e.toFixed(1)} s) rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// 3. join: hook, intro, rest, outro. Brand clips get a silent audio track that matches the lesson clips.
const probe = run('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate,channels', '-of', 'csv=p=0', files[0].f]).trim().split(/\r?\n/)[0].split(',');
const rate = probe[0] || '48000', ch = probe[1] || '2';
function withSilence(src, name) {
  const f = path.join(out, `${name}-silent.mp4`);
  if (!fs.existsSync(f)) run('ffmpeg', ['-v', 'error', '-y', '-i', src, '-f', 'lavfi', '-i', `anullsrc=r=${rate}:cl=${ch === '1' ? 'mono' : 'stereo'}`, '-shortest', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', '-video_track_timescale', '90000', '-c:a', 'aac', '-b:a', '192k', f]);   // same timebase as the lesson clips, or the join collapses their frame timestamps
  return f;
}
const intro = withSilence(introFile, 'intro'), outro = withSilence(outroFile, 'outro');
const hookClips = files.filter((x) => x.end <= hookEnd + 0.01).map((x) => x.f);
const restClips = files.filter((x) => x.end > hookEnd + 0.01).map((x) => x.f);
const order = [...hookClips, intro, ...restClips, outro];
const list = path.join(out, 'join.txt');
fs.writeFileSync(list, order.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
const final = path.join(out, `${id}${draft ? '-draft' : '-base'}.mp4`);   // -base is finished by finish-lesson.js (lead-in, sound cues, loudness)
// Re-encode the join: copying the streams left the brand clips with zero frame spacing and a one-frame hiccup at each seam
// (measured on ds28), so the joined video is encoded once more at constant 30 fps with clean timestamps.
run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'aresample=async=1:first_pts=0', '-movflags', '+faststart', final]);
const dur = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', final]).trim();
log(`joined: ${final} (${Number(dur).toFixed(1)} s; expected ${(total + 4 + 6).toFixed(1)} s)`);
if (!draft) run('node', [path.join(__dirname, 'finish-lesson.js'), id], VIDEO);
