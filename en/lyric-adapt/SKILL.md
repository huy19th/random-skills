---
name: lyric-adapt
description: Write singable English lyrics for a song in another language, on the original melody - stressed syllables on strong beats and long notes, the original's meaning kept, with a note-by-note comparison table and notes on every change. Use this skill when the user wants to "write English lyrics", "adapt", "translate a song to sing", or do an English cover of a foreign song, even if they do not name the skill.
---

# lyric-adapt

Write English lyrics for a song in another language. The lyrics must be **singable** on the original melody:
* listeners hear the right words (stress falls where the melody puts weight),
* the lines sound like natural English, not like a translation,
* the original's meaning is kept; every departure is recorded.

## The skill's reference files

**Read before writing.** SKILL.md only describes the *process*.

| File | Defines | Priority on conflict |
|---|---|---|
| [convention.md](convention.md) | **How to write**: stress, choosing words, syllable count, rhyme and repetition, fallback ladder, point of view | 1 |
| [templates/](templates/) | **Shape** of the files: `notes.md` (working note table), `song.md` (output) | 2 |

Scripts (no dependencies, Node only):
* [scripts/parse-musicxml.mjs](scripts/parse-musicxml.mjs): MusicXML → note table.
* [scripts/check-lyrics.mjs](scripts/check-lyrics.mjs): checks the lyrics in the note table, prints the comparison tables.

In the commands below, `<skill>` is the folder containing this SKILL.md.

## Principles

1. **Never guess the melody.** The agent cannot hear audio: it works from notes written as text. No reliable melody → ask the user.
2. **The criteria are guidelines.** Follow them as far as possible; every place that does not is marked ⚠️ and explained.
3. **Record every departure** from the original (fallback levels 2–5) in Change notes.
4. **Do not copy the full original lyrics** into the output (copyright): the original appears only syllable by syllable in the comparison tables.

## Inputs

Ask the user (only what is unclear):
* **The song**: title + artist, link, or files (score, lyrics).
* **Which part**: the whole song, or only the verse / chorus.
* **Purpose**: cover, children's song, community singing... → affects the tone.
* **Priority**: close to the meaning, or easy to sing. Default: easy to sing, keep the core meaning.
* **Hook / title line**: keep it in the original language, or translate it.

## Output folder

In the user's working directory:

```
lyrics/
  <song-name>/
    notes.md     # working file: note table + new lyrics (templates/notes.md)
    song.md      # output (templates/song.md)
```

`<song-name>`: the original title in lowercase Latin letters, words joined by `-` (e.g. `sayonara-no-natsu`).

## Process

### Step 1 — Get the melody and the lyrics

Melody sources, in order of priority:
1. **A file from the user**: MusicXML (`.musicxml`, `.mxl`), MIDI, ABC, or hand notation (e.g. `C4 D4 E4- | G4 ...`).
   * MusicXML exported from MuseScore usually has the lyrics attached to each note → the syllable ↔ note table comes for free.
2. **Search the web** for a public MusicXML / MIDI / ABC score (MuseScore, folk-song ABC collections...).
3. **Transcribe the audio** with a tool (e.g. basic-pitch → MIDI).
   * The result is often inaccurate → list it in **Needs confirmation**, and ask the user to check the note table before writing lyrics.
4. None of the above works → **stop and ask the user**.

Original lyrics: pasted by the user, or found on the web.

### Step 2 — Build the note table

* MusicXML:

  ```bash
  node <skill>/scripts/parse-musicxml.mjs <score.musicxml|.mxl> --out lyrics/<song-name>/notes.md
  ```

  * One table per phrase (phrases are split at rests) and per verse (lyric numbers in the score).
  * Several parts → `--part <n>` picks the vocal part (default 1); the error message lists the parts.
* MIDI: convert to MusicXML first if a tool is available (MuseScore: `mscore -o out.musicxml in.mid`, or music21). Otherwise write the table by hand.
* ABC, hand notation: write the table by hand following [templates/notes.md](templates/notes.md).

Then check and fix the table by hand:
* Phrase breaks: split / merge tables so each matches one sung phrase.
* **Melody ids**: phrases sung to the same melody (verse 1, 2, 3 of a section) must share the `[id]`. The script compares them.
* Original column: attach the original syllables when the score has no lyrics.
* Mark the hook / title line, and where the original rhymes or repeats (in a comment next to the heading).

### Step 3 — Analyse the meaning

For each original line, note (in your working notes, not in the output):
* the literal meaning,
* the **core** of the line: subject, object / image, emotion. This part must not be dropped.
* secondary details: may be dropped when notes run short.

### Step 4 — Draft line by line

* Count the notes of the phrase → choose words so that each syllable takes one note and the stress pattern matches the notes, following convention.md section 2 (Choosing words).
* Write the lyrics into the Lyric column of `notes.md` (one syllable per row, `*` on stressed syllables).

### Step 5 — Apply the fallback ladder

* When a line will not fit, use the levels of convention.md section 5, from the top down.
* Write down every place using levels 2–5: phrase, level, what is lost / added. It goes into Change notes.

### Step 6 — Run the check

```bash
node <skill>/scripts/check-lyrics.mjs lyrics/<song-name>/notes.md
```

* The script warns on:
  * stressed syllables on weak, short notes; unstressed syllables on strong, long notes;
  * phrases sharing a melody whose stress differs at the same note;
  * syllable counts that differ from the original (and by more than ±2);
  * words cut across the end of a phrase; notes with no lyric.
* Warnings are guidelines: fix what can be fixed (back to Step 4); the rest stays ⚠️ with a reason in Change notes.
* The script exits 0 even with warnings; exit 1 = invalid table (wrong note, length...) → fix the table.

### Step 7 — Review the whole song

Read it straight through, as speech:
* it sounds natural, not like a translation,
* rhyme (convention.md section 4),
* consistent pronouns (convention.md section 6),
* no accidental repeated words; intended repetitions are in the right places.

### Step 8 — Write the output

* Copy [templates/song.md](templates/song.md) to `lyrics/<song-name>/song.md`, replace every `{{...}}`, delete the comments.
* Comparison section: paste the output of:

  ```bash
  node <skill>/scripts/check-lyrics.mjs lyrics/<song-name>/notes.md --table
  ```

* Tell the user: the path of `song.md`, the number of ⚠️ left, and the Needs confirmation items.

## Handling feedback

The user reviews the lyrics and comments, usually as wrong / right pairs. Decide what kind of feedback it is, and fix it in the right place:

| Kind of feedback | Where to fix |
|---|---|
| How to write: stress, word choice, rhyme, fallback, point of view | `convention.md`: add the rule, and add the user's wrong/right pair verbatim to the ❌ Wrong / ✅ Right table of the relevant section |
| Shape of the files: sections, columns | `templates/` |
| A mistake in one specific song | Only that song's `notes.md` and `song.md`; run the check again and regenerate the Comparison section |

Keep the exact wording of rules the user has settled; do not paraphrase them.
