#!/usr/bin/env node
// scripts/master.mjs — Rick's Clips Broadcast Ses Mastering (-14.0 LUFS / -1.8 dBFS / LRA 2.5)
// HyperFrames render ciktisini videoya dokunmadan (kayipsiz) tam Shorts ses standardina getirir.

import path from 'node:path';
import { spawnSync } from 'node:child_process';

const input = process.argv[2];
const output = process.argv[3];

if (!input || !output) {
  console.error('Kullanim: node master.mjs <girdi.mp4> <cikti-final.mp4>');
  process.exit(1);
}

const inPath = path.resolve(input);
const outPath = path.resolve(output);

console.log(`1/2 Ses olcumu yapiliyor: ${path.relative(process.cwd(), inPath)}`);
const pass1 = spawnSync('ffmpeg', [
  '-i', inPath,
  '-af', 'highpass=f=34,loudnorm=I=-14:TP=-1.8:LRA=3:print_format=json',
  '-f', 'null', '-',
], { encoding: 'utf8' });

if (pass1.status !== 0) {
  console.error(pass1.stderr || 'ffmpeg pass 1 basarisiz');
  process.exit(1);
}

const jsonMatch = (pass1.stderr || '').match(/\{[\s\S]*"input_i"[\s\S]*?\}/);
if (!jsonMatch) {
  console.error('loudnorm olcum JSON cikisi bulunamadi.');
  process.exit(1);
}
const m = JSON.parse(jsonMatch[0]);
console.log(`   Olculen: I=${m.input_i} LUFS, TP=${m.input_tp} dBFS, LRA=${m.input_lra} LU`);

const filter = 'highpass=f=34,' + [
  `loudnorm=I=-14:TP=-1.8:LRA=3`,
  `measured_I=${m.input_i}`,
  `measured_TP=${m.input_tp}`,
  `measured_LRA=${m.input_lra}`,
  `measured_thresh=${m.input_thresh}`,
  `offset=${m.target_offset}`,
  `linear=true`,
].join(':');

console.log(`2/2 Mastering uygulanıyor (-14.0 LUFS)...`);
const pass2 = spawnSync('ffmpeg', [
  '-y', '-v', 'error',
  '-i', inPath,
  '-c:v', 'copy',
  '-af', filter,
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  '-movflags', '+faststart',
  outPath,
], { encoding: 'utf8' });

if (pass2.status !== 0) {
  console.error(pass2.stderr || 'ffmpeg pass 2 basarisiz');
  process.exit(1);
}

console.log(`Final mastered video hazir: ${path.relative(process.cwd(), outPath)}`);
