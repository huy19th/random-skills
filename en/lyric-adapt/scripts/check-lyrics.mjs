#!/usr/bin/env node
// Check new lyrics against the melody in a note table (format: templates/notes.md).
// Usage: node check-lyrics.mjs <notes.md> [--lang en|vi] [--table]
//   --lang   en: check stress (default), vi: check Vietnamese tones
//   --table  print the comparison tables for the song file instead of the report
// The criteria are guidelines: the script only warns. Exit 1 only on invalid input.
// No dependencies.

import fs from 'node:fs';

// ---- UI strings and default language (the only part that differs between the en/ and vi/ versions) ----
const DEFAULT_LANG = 'en';
const MSG = {
  usage: 'Usage: node check-lyrics.mjs <notes.md> [--lang en|vi] [--table]',
  notFound: f => `File not found: ${f}`,
  badPitch: (line, p) => `Line ${line}: invalid note "${p}" (expected e.g. C4, F#4, Bb3)`,
  badLength: (line, p) => `Line ${line}: invalid length "${p}" (expected a number of beats, e.g. 1, 0.5)`,
  noPhrase: 'No phrase found. Each phrase starts with a heading like "## Verse 1 · P1 [P1]".',
  phrase: (label, n, s, o) => `${label}: ${n} notes, ${s} syllables` + (o !== null ? ` (original ${o})` : ''),
  notWritten: '  · no lyrics yet',
  emptyCell: i => `  ⚠️ #${i}: note has no lyric (write "_" if the previous syllable is held over it)`,
  count: (d) => `  ⚠️ syllable count differs from the original by ${d > 0 ? '+' : ''}${d}` + (Math.abs(d) > 2 ? ' (more than ±2)' : ''),
  strict: 'should match',
  loose: 'loose note',
  toneMismatch: (i, s, t, z, n, k) => `  ⚠️ #${i} "${s}" (${t}) on a ${z} note ${n} [${k}]`,
  stressWeak: (i, s, n, k) => `  ⚠️ #${i} "${s}": stressed syllable on a weak, short note ${n} [${k}]`,
  stressStrong: (i, s, n, k) => `  ⚠️ #${i} "${s}": unstressed syllable on a strong, long note ${n} [${k}]`,
  slurHint: (i, s, t, dir) => `  · #${i} "${s}" (${t}) is held over a ${dir} slur`,
  closedVowel: (i, s) => `  · #${i} "${s}": closed vowel (i, u) on the highest note`,
  splitWord: (i, s) => `  ⚠️ #${i} "${s}": word cut across the end of the phrase`,
  diffNotes: (m, a, b) => `⚠️ Melody [${m}]: phrases have different note counts (${a} vs ${b})`,
  crossTone: (m, i, list) => `⚠️ Melody [${m}] #${i}: high and low tones at the same note: ${list}`,
  crossStress: (m, i, list) => `⚠️ Melody [${m}] #${i}: stressed and unstressed syllables at the same note: ${list}`,
  summary: (p, w) => `\n${p} phrase(s) checked, ${w} warning(s). Warnings are guidelines: fix them, or mark ⚠️ and explain in the change notes.`,
  up: 'rising', down: 'falling',
  zone: { high: 'high', mid: 'mid', low: 'low' },
  tone: { ngang: 'level', sac: 'sắc', huyen: 'huyền', hoi: 'hỏi', nga: 'ngã', nang: 'nặng' },
  stressed: 'stressed', unstressed: 'unstressed',
  tableHead: { vi: '| # | Note | Zone | Original | Lyric | Tone | Check |', en: '| # | Note | Zone | Original | Lyric | Stress | Check |' },
  ok: '✅',
};
// ---- end of UI strings ----

const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = name => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const asTable = flag('--table');
const lang = opt('--lang') || DEFAULT_LANG;
const file = args[0];
if (!file || !['en', 'vi'].includes(lang)) { console.error(MSG.usage); process.exit(1); }
if (!fs.existsSync(file)) { console.error(MSG.notFound(file)); process.exit(1); }

// ---- parse the note table ----
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const phrases = [];
let cur = null;
fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, li) => {
  const h = line.match(/^#{2,}\s+(.*?)\s*\[([^\]]+)\]\s*$/);
  if (h) { cur = { label: h[1], melody: h[2], rows: [] }; phrases.push(cur); return; }
  if (!cur || !line.trim().startsWith('|')) return;
  const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  if (!/^\d+$/.test(cells[0])) return;
  const p = cells[1].match(/^([A-Ga-g])(#{1,2}|b{1,2})?(-?\d+)$/);
  if (!p) { console.error(MSG.badPitch(li + 1, cells[1])); process.exit(1); }
  const acc = p[2] ? (p[2][0] === '#' ? p[2].length : -p[2].length) : 0;
  const dur = Number(cells[2]);
  if (!(dur > 0)) { console.error(MSG.badLength(li + 1, cells[2])); process.exit(1); }
  cur.rows.push({
    n: Number(cells[0]), name: cells[1], midi: 12 * (Number(p[3]) + 1) + STEP[p[1].toUpperCase()] + acc, dur,
    strong: /^(strong|mạnh|s)$/i.test(cells[3] || ''), orig: cells[4] || '', lyric: cells[5] || '',
  });
});
if (!phrases.length) { console.error(MSG.noPhrase); process.exit(1); }

// ---- helpers ----
const clean = w => w.replace(/[.,!?;:"“”()…]/g, '');
const words = cell => cell.split(/\s+/).filter(Boolean);
const isHeld = cell => cell === '_';
function tone(s) {
  const d = s.normalize('NFD');
  if (d.includes('̀')) return 'huyen';
  if (d.includes('́')) return 'sac';
  if (d.includes('̉')) return 'hoi';
  if (d.includes('̃')) return 'nga';
  if (d.includes('̣')) return 'nang';
  return 'ngang';
}
const toneGroup = t => (t === 'sac' || t === 'nga') ? 'C' : (t === 'huyen' || t === 'nang' || t === 'hoi') ? 'T' : 'N';
const isStressed = s => s.startsWith('*');

function analyze(ph) {
  const rows = ph.rows;
  const midis = rows.map(r => r.midi);
  const lo = Math.min(...midis), hi = Math.max(...midis), range = hi - lo;
  const durs = rows.map(r => r.dur).sort((a, b) => a - b);
  const median = durs[Math.floor((durs.length - 1) / 2)];
  const zoneOf = m => range < 3 ? 'mid' : (m - lo) / range <= 1 / 3 ? 'low' : (m - lo) / range >= 2 / 3 ? 'high' : 'mid';
  const written = rows.some(r => r.lyric !== '');
  const origSyl = rows.some(r => r.orig !== '')
    ? rows.reduce((n, r) => n + (isHeld(r.orig) ? 0 : words(r.orig).length), 0) : null;
  const newSyl = rows.reduce((n, r) => n + (isHeld(r.lyric) ? 0 : words(r.lyric).length), 0);
  const issues = [], hints = [];
  const perRow = rows.map(() => ({ marks: [], checks: [] }));

  if (written) {
    rows.forEach((r, i) => {
      const zone = zoneOf(r.midi);
      if (r.lyric === '') { issues.push(MSG.emptyCell(r.n)); perRow[i].checks.push('⚠️'); return; }
      if (isHeld(r.lyric)) return;
      const strict = r.strong || r.dur > median || (range >= 3 && (r.midi === hi || r.midi === lo));
      const k = strict ? MSG.strict : MSG.loose;
      // notes this syllable is held over (slur)
      let last = i;
      while (last + 1 < rows.length && isHeld(rows[last + 1].lyric)) last++;
      for (const w of words(r.lyric)) {
        const s = clean(w);
        if (lang === 'vi') {
          const t = tone(s), g = toneGroup(t);
          perRow[i].marks.push(MSG.tone[t]);
          if ((zone === 'high' && g === 'T') || (zone === 'low' && g !== 'T')) {
            issues.push(MSG.toneMismatch(r.n, s, MSG.tone[t], MSG.zone[zone], r.name, k));
            perRow[i].checks.push(`⚠️ ${k}`);
          }
          if (last > i) {
            const dir = rows[last].midi - r.midi;
            if ((dir > 0 && (t === 'huyen' || t === 'nang')) || (dir < 0 && (t === 'sac' || t === 'nga')))
              hints.push(MSG.slurHint(r.n, s, MSG.tone[t], dir > 0 ? MSG.up : MSG.down));
          }
          const vowels = s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^aeiouy]/g, '');
          if (range >= 3 && r.midi === hi && vowels && !/[aeo]/.test(vowels)) hints.push(MSG.closedVowel(r.n, s));
        } else {
          const st = isStressed(s);
          perRow[i].marks.push(st ? MSG.stressed : MSG.unstressed);
          if (st && !r.strong && r.dur < median && zone !== 'high') {
            issues.push(MSG.stressWeak(r.n, s, r.name, k)); perRow[i].checks.push(`⚠️ ${k}`);
          } else if (!st && r.strong && r.dur > median) {
            issues.push(MSG.stressStrong(r.n, s, r.name, k)); perRow[i].checks.push(`⚠️ ${k}`);
          }
        }
      }
    });
    const lastCell = [...rows].reverse().find(r => r.lyric !== '' && !isHeld(r.lyric));
    if (lastCell && /-$/.test(words(lastCell.lyric).pop())) issues.push(MSG.splitWord(lastCell.n, lastCell.lyric));
    const d = newSyl - (origSyl ?? rows.length);
    if (d !== 0) issues.push(MSG.count(d));
  }
  return { ph, rows, zoneOf, written, origSyl, newSyl, issues, hints, perRow };
}

const results = phrases.map(analyze);

// ---- compare phrases that share a melody ----
const cross = [];
const byMelody = {};
for (const r of results) if (r.written) (byMelody[r.ph.melody] ||= []).push(r);
for (const [m, list] of Object.entries(byMelody)) {
  if (list.length < 2) continue;
  const n = list[0].rows.length;
  const other = list.find(r => r.rows.length !== n);
  if (other) { cross.push(MSG.diffNotes(m, n, other.rows.length)); continue; }
  for (let i = 0; i < n; i++) {
    const seen = list.map(r => {
      const cell = r.rows[i].lyric;
      if (cell === '' || isHeld(cell)) return null;
      const s = clean(words(cell)[0]);
      return { s, g: lang === 'vi' ? toneGroup(tone(s)) : (isStressed(s) ? 'S' : 'U') };
    }).filter(Boolean);
    const groups = new Set(seen.map(x => x.g));
    const listStr = seen.map(x => x.s).join(', ');
    if (lang === 'vi' && groups.has('C') && groups.has('T')) cross.push(MSG.crossTone(m, i + 1, listStr));
    if (lang === 'en' && groups.has('S') && groups.has('U')) cross.push(MSG.crossStress(m, i + 1, listStr));
  }
}

// ---- output ----
if (asTable) {
  for (const r of results) {
    if (!r.written) continue;
    console.log(`### ${r.ph.label}\n\n${MSG.tableHead[lang]}\n|---|---|---|---|---|---|---|`);
    r.rows.forEach((row, i) => {
      const pr = r.perRow[i];
      const check = isHeld(row.lyric) ? '' : (pr.checks.length ? pr.checks.join('; ') : MSG.ok);
      console.log(`| ${row.n} | ${row.name} | ${MSG.zone[r.zoneOf(row.midi)]} | ${row.orig} | ${row.lyric} | ${pr.marks.join(', ')} | ${check} |`);
    });
    console.log('');
  }
} else {
  let warnings = cross.length;
  for (const r of results) {
    console.log(MSG.phrase(r.ph.label, r.rows.length, r.newSyl, r.origSyl));
    if (!r.written) { console.log(MSG.notWritten); continue; }
    r.issues.forEach(x => console.log(x));
    r.hints.forEach(x => console.log(x));
    warnings += r.issues.length;
  }
  if (cross.length) { console.log(''); cross.forEach(x => console.log(x)); }
  console.log(MSG.summary(results.length, warnings));
}
