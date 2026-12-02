#!/usr/bin/env node
// scripts/tts.mjs — %100 Ucretsiz Turkce/Ingilizce TTS (edge-tts) + Ozel Ses Dosyasi + Rechunk Destegi (v2)
// Hem assets/voice.mp3 hem de Rick's Clips v2 standardinda tok 1-2 kelimelik (maks ~12 harf) captions.json + captions.js uretir.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      const key = k.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) args[key] = true;
      else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

/**
 * Kelime zaman damgalarini secilen tarzin ritmine gore gruplar:
 * - cop-adam (varsayilan): 1-2 kelime, maks ~12 karakter (Rick's Clips v2)
 * - roblox: tek kelimelik vurucu tempo (referans Roblox Shorts birebir!)
 */
function chunkWordsToCaptions(words, style = 'cop-adam') {
  if (style === 'tarih') {
    // Referans tarihi hikaye short stili: 2-4 kelimelik (maks ~24 karakter) kademeli kelime acilimli bloklar
    const cues = [];
    let buf = [];
    let charCount = 0;

    const flush = () => {
      if (buf.length === 0) return;
      cues.push({
        start: Number(buf[0].start.toFixed(3)),
        end: Number(buf[buf.length - 1].end.toFixed(3)),
        text: buf.map((w) => w.text).join(' '),
        words: buf.map((w) => ({
          text: w.text,
          start: Number(w.start.toFixed(3)),
          end: Number(w.end.toFixed(3)),
        })),
      });
      buf = [];
      charCount = 0;
    };

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const text = String(w.text || '').trim();
      if (!text) continue;
      const gap = buf.length > 0 ? w.start - buf[buf.length - 1].end : 0;
      const wouldExceedChars = buf.length > 0 && charCount + 1 + text.length > 24;
      const wouldExceedWords = buf.length >= 4;
      const bigPause = gap > 0.28;
      if (wouldExceedChars || wouldExceedWords || bigPause) {
        flush();
      }
      buf.push({ start: w.start, end: Math.max(w.start + 0.06, w.end), text });
      charCount += (buf.length > 1 ? 1 : 0) + text.length;
      if (/[.,!?;:…]["'”’)]*$/.test(text)) {
        flush();
      }
    }
    flush();

    for (let i = 0; i < cues.length - 1; i++) {
      const gap = cues[i + 1].start - cues[i].end;
      if (gap > 0 && gap < 0.22) {
        cues[i].end = cues[i + 1].start;
      }
    }
    return cues;
  }

  if (style === 'roblox') {
    const cues = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const text = String(w.text || '').trim();
      if (!text) continue;
      cues.push({
        start: Number(w.start.toFixed(3)),
        end: Number(Math.max(w.start + 0.08, w.end).toFixed(3)),
        text,
      });
    }
    for (let i = 0; i < cues.length - 1; i++) {
      const gap = cues[i + 1].start - cues[i].end;
      if (gap > 0 && gap < 0.22) {
        cues[i].end = cues[i + 1].start;
      }
    }
    return cues;
  }

  const cues = [];
  let buf = [];
  let charCount = 0;

  const flush = () => {
    if (buf.length === 0) return;
    cues.push({
      start: Number(buf[0].start.toFixed(3)),
      end: Number(buf[buf.length - 1].end.toFixed(3)),
      text: buf.map((w) => w.text).join(' '),
    });
    buf = [];
    charCount = 0;
  };

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const text = w.text.trim();
    if (!text) continue;

    const cleanLen = text.replace(/[^\p{L}\p{N}]/gu, '').length;
    const gap = buf.length > 0 ? w.start - buf[buf.length - 1].end : 0;
    const wouldExceedChars = buf.length > 0 && charCount + 1 + text.length > 12;
    const wouldExceedWords = buf.length >= 2;
    const longStandalone = buf.length > 0 && cleanLen >= 8;
    const prevWasLong = buf.length === 1 && buf[0].text.replace(/[^\p{L}\p{N}]/gu, '').length >= 8;
    const bigPause = gap > 0.22;

    if (wouldExceedChars || wouldExceedWords || longStandalone || prevWasLong || bigPause) {
      flush();
    }

    buf.push({ start: w.start, end: w.end, text });
    charCount += (buf.length > 1 ? 1 : 0) + text.length;

    if (/[.,!?;:…]["'”’)]*$/.test(text)) {
      flush();
    }
  }
  flush();

  // Aradaki mikro bosluklari (<0.18 sn) kapat ki altyazi goz kirpmasin
  for (let i = 0; i < cues.length - 1; i++) {
    const gap = cues[i + 1].start - cues[i].end;
    if (gap > 0 && gap < 0.18) {
      cues[i].end = cues[i + 1].start;
    }
  }
  return cues;
}

/**
 * Mevcut cok-kelimeli captions.json bloklarini ses kaydina %100 sadik kalarak hedef tarzin bloklarina boler.
 */
function rechunkExistingCues(oldCues, style = 'cop-adam') {
  const expandedWords = [];
  for (const cue of oldCues) {
    const parts = String(cue.text || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) {
      expandedWords.push({ start: cue.start, end: cue.end, text: cue.text });
      continue;
    }
    const weights = parts.map((p) => Math.max(2, p.replace(/[^\p{L}\p{N}]/gu, '').length));
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    const span = Math.max(0.08, cue.end - cue.start);
    let cur = cue.start;
    for (let i = 0; i < parts.length; i++) {
      const d = (weights[i] / totalW) * span;
      expandedWords.push({
        start: cur,
        end: i === parts.length - 1 ? cue.end : cur + d,
        text: parts[i],
      });
      cur += d;
    }
  }
  return chunkWordsToCaptions(expandedWords, style);
}

function restorePunctuation(words, rawText) {
  const tokens = rawText.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === words.length) {
    return words.map((w, i) => ({ ...w, text: tokens[i] }));
  }
  let ti = 0;
  return words.map((w) => {
    const cleanW = w.text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    for (let look = ti; look < Math.min(tokens.length, ti + 4); look++) {
      const cleanT = tokens[look].toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      if (cleanT === cleanW || (cleanW && cleanT.includes(cleanW))) {
        ti = look + 1;
        return { ...w, text: tokens[look] };
      }
    }
    return w;
  });
}

function probeDuration(filePath) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8' }
  ).trim();
  return Number(out) || 0;
}

function writeCaptionOutputs(projectDir, cues, duration) {
  const jsonPath = path.join(projectDir, 'captions.json');
  const jsPath = path.join(projectDir, 'captions.js');
  fs.writeFileSync(jsonPath, JSON.stringify({ duration, cues }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    jsPath,
    `// Otomatik uretildi (scripts/tts.mjs v2) — HyperFrames deterministik statik import\n` +
      `export const VOICE_DURATION = ${duration.toFixed(3)};\n` +
      `export const CAPTIONS = ${JSON.stringify(cues, null, 2)};\n`,
    'utf8'
  );
  console.log(`Altyazi yazildi: ${cues.length} blok -> ${path.relative(process.cwd(), jsPath)}`);
}

function estimateWordTimings(text, duration) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const weights = tokens.map((t) => {
    const base = Math.max(2, t.length);
    const pause = /[.!?]$/.test(t) ? 4 : /[,;:]$/.test(t) ? 2 : 0;
    return base + pause;
  });
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = 0.08;
  const usable = Math.max(0.5, duration - 0.16);
  return tokens.map((tok, i) => {
    const dur = (weights[i] / totalW) * usable;
    const item = { start: cursor, end: cursor + dur, text: tok };
    cursor += dur;
    return item;
  });
}

function findEdgeTtsRunner() {
  const candidates = [
    { cmd: 'uvx', prefix: ['--from', 'edge-tts', 'python'] },
    { cmd: 'python3', prefix: [] },
    { cmd: 'python', prefix: [] },
  ];
  for (const c of candidates) {
    const probe = spawnSync(c.cmd, [...c.prefix, '-c', 'import edge_tts'], { encoding: 'utf8' });
    if (probe.status === 0) return c;
  }
  return null;
}

function runEdgeTts({ text, voice, rate, pitch, outMp3, projectDir, style = 'cop-adam' }) {
  const runner = findEdgeTtsRunner();
  if (!runner) {
    throw new Error(
      'edge-tts bulunamadi. Ucretsiz kurmak icin: "pip install edge-tts" veya "uv" kurun. ' +
        'Alternatif olarak --custom-audio ile kendi ses dosyanizi verebilirsiniz.'
    );
  }

  console.log(`Edge TTS uretiliyor (${runner.cmd}): ses=${voice}, hiz=${rate}, perde=${pitch}`);
  const rawMp3 = outMp3.replace(/\.mp3$/, '.raw.mp3');
  const wordsJson = path.join(projectDir, '.words.tmp.json');

  const pyCode = `
import asyncio, json, sys, edge_tts

text, voice, rate, pitch, out_mp3, out_words = sys.argv[1:7]

async def main():
    comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    words = []
    with open(out_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / 1e7
                dur = max(0.06, chunk["duration"] / 1e7)
                words.append({"start": start, "end": start + dur, "text": chunk["text"]})
    with open(out_words, "w", encoding="utf-8") as wf:
        json.dump(words, wf, ensure_ascii=False)

asyncio.run(main())
`;

  const res = spawnSync(
    runner.cmd,
    [...runner.prefix, '-c', pyCode, text, voice, rate, pitch, rawMp3, wordsJson],
    { encoding: 'utf8' }
  );

  if (res.status !== 0) {
    throw new Error(`edge-tts basarisiz:\n${res.stderr || res.stdout}`);
  }

  const tempWav = outMp3.replace(/\.mp3$/, '.tmp.wav');
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', rawMp3, '-ar', '48000', '-ac', '2', tempWav]);
  fs.unlinkSync(rawMp3);

  let words = JSON.parse(fs.readFileSync(wordsJson, 'utf8'));
  fs.unlinkSync(wordsJson);

  const isFastCutStyle = style === 'roblox' || style === 'minecraft';
  const maxPause = isFastCutStyle ? 0.13 : 0.14;
  const keepPause = isFastCutStyle ? 0.095 : 0.105;
  const turnBeatKeep = isFastCutStyle ? 0.24 : 0.28;
  const dramaticBeatWords = /^(bakın|yani|ama|ancak|işte|halbuki|üstelik|sonunda)\b/iu;
  const sd = spawnSync(
    'ffmpeg',
    ['-i', tempWav, '-af', `silencedetect=noise=-34dB:d=0.06`, '-f', 'null', '-'],
    { encoding: 'utf8' }
  );

  const cuts = [];
  const rawDur = probeDuration(tempWav);
  const lines = (sd.stderr || '').split('\n');
  let curStart = null;
  for (const ln of lines) {
    const ms = ln.match(/silence_start:\s*([0-9.]+)/);
    const me = ln.match(/silence_end:\s*([0-9.]+)/);
    if (ms) curStart = Number(ms[1]);
    if (me && curStart !== null) {
      const end = Number(me[1]);
      const silDur = end - curStart;
      if (curStart <= 0.05 && silDur > 0.035) {
        // 0:00 kancasi gecikmesiz baslasin (30ms dogal baslangic)
        cuts.push({ from: 0, to: Math.max(0, end - 0.03) });
      } else if (end >= rawDur - 0.08 && silDur > 0.14) {
        // Sonda olu bosluk kalmasin (120ms temiz kesim)
        cuts.push({ from: curStart + 0.12, to: rawDur });
      } else if (curStart > 0.05 && end < rawDur - 0.08 && silDur > maxPause) {
        // Tum tarzlarda kirilma/donus kelimelerinden hemen once kontrollu dramatik es birak!
        const nextWord = words.find((w) => w.start >= curStart - 0.05);
        const isTurnBeat = nextWord && dramaticBeatWords.test(String(nextWord.text || '').trim());
        const targetKeep = isTurnBeat ? turnBeatKeep : keepPause;
        if (silDur > targetKeep + 0.03) {
          cuts.push({ from: curStart + targetKeep * 0.5, to: end - targetKeep * 0.5 });
        }
      }
      curStart = null;
    }
  }

  const voicePolishAf =
    'highpass=f=122:poles=2,equalizer=f=90:t=q:w=1.0:g=-4.5,equalizer=f=220:t=q:w=1.2:g=-2.0,equalizer=f=3850:t=q:w=1.05:g=3.6,treble=g=3.4:f=8200,acompressor=threshold=-18dB:ratio=2.8:attack=5:release=55';

  if (cuts.length > 0) {
    const keepSegments = [];
    let pos = 0;
    for (const c of cuts) {
      if (c.from > pos + 0.002) keepSegments.push([pos, c.from]);
      pos = Math.max(pos, c.to);
    }
    if (pos < rawDur - 0.002) keepSegments.push([pos, rawDur]);

    const filterParts = keepSegments.map(
      ([s, e], i) => `[0:a]atrim=start=${s.toFixed(4)}:end=${e.toFixed(4)},asetpts=PTS-STARTPTS[a${i}]`
    );
    const concatIn = keepSegments.map((_, i) => `[a${i}]`).join('');
    const filterGraph = `${filterParts.join(';')};${concatIn}concat=n=${keepSegments.length}:v=0:a=1[cat];[cat]${voicePolishAf}[outa]`;

    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', tempWav,
      '-filter_complex', filterGraph,
      '-map', '[outa]',
      '-ar', '48000', '-ac', '2', '-b:a', '192k',
      outMp3,
    ]);

    const shiftTime = (t) => {
      let removed = 0;
      for (const c of cuts) {
        if (t >= c.to) removed += c.to - c.from;
        else if (t > c.from) removed += t - c.from;
      }
      return Math.max(0, t - removed);
    };
    words = words.map((w) => ({
      ...w,
      start: shiftTime(w.start),
      end: Math.max(shiftTime(w.start) + 0.06, shiftTime(w.end)),
    }));
    console.log(
      `Sessizlik tiraslandi: ${cuts.length} bosluk sikilastirildi (${rawDur.toFixed(2)}s -> ${probeDuration(outMp3).toFixed(2)}s)`
    );
  } else {
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', tempWav,
      '-af', voicePolishAf,
      '-ar', '48000', '-ac', '2', '-b:a', '192k',
      outMp3,
    ]);
  }
  fs.unlinkSync(tempWav);

  const duration = probeDuration(outMp3);

  if (!Array.isArray(words) || words.length === 0) {
    words = estimateWordTimings(text, duration);
  } else {
    words = restorePunctuation(words, text);
  }

  const cues = chunkWordsToCaptions(words, style);
  writeCaptionOutputs(projectDir, cues, duration);
  console.log(`Ses dosyasi hazir: ${path.relative(process.cwd(), outMp3)} (${duration.toFixed(2)} sn, tarz=${style})`);
}

function runCustomAudio({ customAudio, text, outMp3, projectDir, style = 'cop-adam' }) {
  if (!fs.existsSync(customAudio)) {
    throw new Error(`Ozel ses dosyasi bulunamadi: ${customAudio}`);
  }
  console.log(`Ozel ses dosyasi isleniyor: ${customAudio}`);
  execFileSync('ffmpeg', [
    '-y', '-v', 'error',
    '-i', customAudio,
    '-af', 'highpass=f=122:poles=2,equalizer=f=90:t=q:w=1.0:g=-4.5,equalizer=f=220:t=q:w=1.2:g=-2.0,equalizer=f=3850:t=q:w=1.05:g=3.4,treble=g=3.2:f=8200,acompressor=threshold=-18dB:ratio=2.8:attack=5:release=55,alimiter=limit=-1.5dB',
    '-ar', '48000', '-ac', '2', '-b:a', '192k',
    outMp3,
  ]);
  const duration = probeDuration(outMp3);
  if (text) {
    const words = estimateWordTimings(text, duration);
    const cues = chunkWordsToCaptions(words, style);
    writeCaptionOutputs(projectDir, cues, duration);
  }
  console.log(`Ozel ses hazir: ${path.relative(process.cwd(), outMp3)} (${duration.toFixed(2)} sn, tarz=${style})`);
}

function detectProjectStyle(projectDir, cliStyle) {
  if (cliStyle) return String(cliStyle).toLowerCase().trim();
  const metaPath = path.join(projectDir, 'style.json');
  if (fs.existsSync(metaPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (parsed?.style) return String(parsed.style).toLowerCase().trim();
    } catch {}
  }
  return 'cop-adam';
}

function main() {
  const args = parseArgs(process.argv);
  const projectDir = path.resolve(args.project || '.');
  const assetsDir = path.join(projectDir, 'assets');
  const style = detectProjectStyle(projectDir, args.style);
  fs.mkdirSync(assetsDir, { recursive: true });

  if (args['rechunk-only']) {
    const jsonPath = path.join(projectDir, 'captions.json');
    if (!fs.existsSync(jsonPath)) {
      throw new Error(`captions.json bulunamadi: ${jsonPath}`);
    }
    const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const rechunked = rechunkExistingCues(parsed.cues || [], style);
    writeCaptionOutputs(projectDir, rechunked, parsed.duration || 60);
    return;
  }

  let text = args.text || '';
  if (!text && args.script) {
    text = fs.readFileSync(path.resolve(args.script), 'utf8').trim();
  } else if (!text && fs.existsSync(path.join(projectDir, 'script.txt'))) {
    text = fs.readFileSync(path.join(projectDir, 'script.txt'), 'utf8').trim();
  }

  const outMp3 = path.join(assetsDir, 'voice.mp3');

  if (args['custom-audio']) {
    runCustomAudio({ customAudio: path.resolve(args['custom-audio']), text, outMp3, projectDir, style });
    return;
  }

  if (!text) {
    console.error(
      'Kullanim: node tts.mjs --project projects/<ad> [--style cop-adam|roblox|minecraft] [--script script.txt | --text "..."] [--voice tr-TR-AhmetNeural] [--rate +6%] [--custom-audio ses.wav] [--rechunk-only]'
    );
    process.exit(1);
  }

  runEdgeTts({
    text,
    voice: args.voice || 'tr-TR-AhmetNeural',
    rate: args.rate || (style === 'roblox' ? '+8%' : style === 'minecraft' ? '+7%' : style === 'tarih' ? '+7%' : '+8%'),
    pitch: args.pitch || '+0Hz',
    outMp3,
    projectDir,
    style,
  });
}

try {
  main();
} catch (err) {
  console.error('TTS hatasi:', err.message || err);
  process.exit(1);
}
