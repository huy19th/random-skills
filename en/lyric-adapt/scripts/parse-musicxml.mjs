#!/usr/bin/env node
// Read a MusicXML score (.musicxml, .xml or compressed .mxl) and print the note table
// that check-lyrics.mjs reads: one table per phrase and per verse.
// Usage: node parse-musicxml.mjs <score> [--part <n>] [--out <notes.md>]
// No dependencies.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// ---- UI strings (the only part that differs between the en/ and vi/ versions) ----
const MSG = {
  usage: 'Usage: node parse-musicxml.mjs <score.musicxml|.mxl> [--part <n>] [--out <notes.md>]',
  notFound: f => `File not found: ${f}`,
  noScore: 'No MusicXML score found in the .mxl archive.',
  noPart: (n, list) => `Part ${n} not found. Parts in the score: ${list}`,
  noNotes: 'The selected part has no notes.',
  title: t => `# Notes: ${t}`,
  intro: '<!-- Fill the last column with the new lyrics. Format: see templates/notes.md -->',
  verse: v => `Verse ${v}`,
  header: '| # | Note | Length | Beat | Original | Lyric |',
  strong: 'strong',
  weak: 'weak',
  wrote: (f, p, v) => `Wrote ${f}: ${p} phrase(s), ${v} verse(s).`,
};
// ---- end of UI strings ----

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const partNo = Number(opt('--part') || 1);
const outFile = opt('--out');
const input = args[0];
if (!input) { console.error(MSG.usage); process.exit(1); }
if (!fs.existsSync(input)) { console.error(MSG.notFound(input)); process.exit(1); }

// .mxl is a zip archive: read the central directory and inflate the root score
function readMxl(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return null;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let k = 0; k < count && buf.readUInt32LE(p) === 0x02014b50; k++) {
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), elen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28);
    const data = buf.subarray(start, start + csize);
    files[name] = method === 8 ? zlib.inflateRawSync(data) : data;
    p += 46 + nlen + elen + clen;
  }
  const container = files['META-INF/container.xml']?.toString('utf8');
  const root = container?.match(/full-path="([^"]+)"/)?.[1];
  const name = root && files[root] ? root
    : Object.keys(files).find(n => !n.startsWith('META-INF') && /\.(musicxml|xml)$/i.test(n));
  return name ? files[name].toString('utf8') : null;
}

const buf = fs.readFileSync(input);
const xml = buf.readUInt32LE(0) === 0x04034b50 ? readMxl(buf) : buf.toString('utf8');
if (!xml) { console.error(MSG.noScore); process.exit(1); }

const tag = (s, name) => s.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`))?.[1]?.trim();
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

const title = decode(tag(xml, 'work-title') || tag(xml, 'movement-title') || path.basename(input).replace(/\.[^.]+$/, ''));
const partIds = [...xml.matchAll(/<score-part\b[^>]*id="([^"]+)"/g)].map(m => m[1]);
const partBodies = [...xml.matchAll(/<part\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/part>/g)];
const part = partBodies[partNo - 1];
if (!part) { console.error(MSG.noPart(partNo, partIds.join(', '))); process.exit(1); }

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
let divisions = 1, beats = 4, beatType = 4, voice = null;
const events = []; // { rest, name, midi, dur, strong, lyrics: {num: {text, syllabic}} }

for (const [, attrs, body] of part[2].matchAll(/<measure\b([^>]*)>([\s\S]*?)<\/measure>/g)) {
  const implicit = /implicit="yes"/.test(attrs);
  const items = [...body.matchAll(/<(attributes|note|backup|forward)\b[^>]*>([\s\S]*?)<\/\1>/g)];
  const start = events.length;
  let pos = 0, length = 0;
  for (const [, kind, s] of items) {
    if (kind === 'attributes') {
      divisions = Number(tag(s, 'divisions') || divisions);
      beats = Number(tag(s, 'beats') || beats);
      beatType = Number(tag(s, 'beat-type') || beatType);
      continue;
    }
    const dur = Number(tag(s, 'duration') || 0) / divisions;
    if (kind === 'backup') { pos -= dur; continue; }
    if (kind === 'forward') { pos += dur; continue; }
    if (/<grace\b/.test(s) || /<chord\s*\/>/.test(s)) continue;
    const v = tag(s, 'voice') || '1';
    if (voice === null) voice = v;
    if (v !== voice) { pos += dur; continue; }
    const at = pos;
    pos += dur;
    length = Math.max(length, pos);
    if (/<rest\b/.test(s)) { events.push({ rest: true, dur, at }); continue; }
    const step = tag(s, 'step'), alter = Number(tag(s, 'alter') || 0), octave = Number(tag(s, 'octave'));
    const midi = 12 * (octave + 1) + STEP[step] + alter;
    const name = step + (alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter)) + octave;
    const lyrics = {};
    for (const [, la, lb] of s.matchAll(/<lyric\b([^>]*)>([\s\S]*?)<\/lyric>/g)) {
      const num = la.match(/number="([^"]+)"/)?.[1] || '1';
      const text = [...lb.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m => decode(m[1])).join(' ');
      if (text) lyrics[num] = { text, syllabic: tag(lb, 'syllabic') || 'single' };
    }
    const tieStop = /<tie\b[^>]*type="stop"/.test(s);
    const prev = events[events.length - 1];
    if (tieStop && prev && !prev.rest && prev.midi === midi && !Object.keys(lyrics).length) { prev.dur += dur; continue; }
    events.push({ rest: false, name, midi, dur, at, lyrics });
  }
  // beat strength: downbeat, plus the middle of 4/4 and the dotted beats of compound meters
  const full = beats * 4 / beatType;
  const shift = implicit ? full - length : 0;
  const strongAt = new Set([0]);
  if (beatType === 8 && beats % 3 === 0) for (let b = 3; b < beats; b += 3) strongAt.add(b * 0.5);
  else if (beats === 4) strongAt.add(full / 2);
  for (let i = start; i < events.length; i++) {
    const e = events[i];
    e.strong = [...strongAt].some(x => Math.abs(e.at + shift - x) < 1e-6);
  }
}

if (!events.some(e => !e.rest)) { console.error(MSG.noNotes); process.exit(1); }

// split into phrases at rests
const phrases = [];
let cur = [];
for (const e of events) {
  if (e.rest) { if (cur.length) phrases.push(cur); cur = []; } else cur.push(e);
}
if (cur.length) phrases.push(cur);

const verses = [...new Set(events.flatMap(e => e.rest ? [] : Object.keys(e.lyrics)))]
  .sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
const fmt = n => String(Math.round(n * 1000) / 1000);
const out = [MSG.title(title), '', MSG.intro, ''];

for (const v of verses.length ? verses : [null]) {
  phrases.forEach((ph, pi) => {
    const id = `P${pi + 1}`;
    if (v !== null && !ph.some(e => e.lyrics[v])) return;
    out.push(`## ${v !== null ? MSG.verse(v) + ' · ' : ''}${id} [${id}]`, '', MSG.header, '|---|---|---|---|---|---|');
    let seen = false;
    ph.forEach((e, i) => {
      let orig = '';
      const l = v !== null ? e.lyrics[v] : null;
      if (l) { orig = l.text + (l.syllabic === 'begin' || l.syllabic === 'middle' ? '-' : ''); seen = true; }
      else if (seen) orig = '_';
      out.push(`| ${i + 1} | ${e.name} | ${fmt(e.dur)} | ${e.strong ? MSG.strong : MSG.weak} | ${orig.replace(/\|/g, '/')} |  |`);
    });
    out.push('');
  });
}

const text = out.join('\n');
if (outFile) {
  fs.writeFileSync(outFile, text);
  console.log(MSG.wrote(outFile, phrases.length, Math.max(verses.length, 1)));
} else process.stdout.write(text);
