# {{Song title}}: English lyrics

<!--
The output file for one song. Replace every {{...}} and delete these comments.
Do not copy the full original lyrics into this file (copyright): the original appears only
syllable by syllable in the Comparison tables.
-->

* Original song: {{title}}, {{artist / songwriter}} ({{original language}})
* Melody source: {{file name, or URL of the score}}
* Original lyrics source: {{pasted by the user, or URL}}
* Purpose: {{cover, children's song, community singing...}}
* Scope: {{whole song / chorus only...}}

## Lyrics

<!--
Ready to print and sing.
* One "###" section per part of the song, in the order it is sung (Verse 1, Chorus...).
  When the user numbers verses (1., 2., 3.), follow the user.
* Break lines where the melody breaks (half-phrases). One blank line between groups of phrases.
* No stress marks, no "-" or "_" here: write plain words.
-->

### {{Verse 1}}

{{line}}
{{line}}

## Comparison

<!--
Paste the output of: node <skill>/scripts/check-lyrics.mjs <notes.md> --table
For every ⚠️ row that stays, the reason goes in Change notes.
-->

{{comparison tables}}

## Change notes

<!--
One row for each place that uses levels 2–5 of the fallback ladder (convention.md section 5),
and for each ⚠️ left in the Comparison tables.
Delete this section when there is nothing to note.
-->

| Phrase | Level | Lost from the original | Added |
|---|---|---|---|
| {{Verse 1 · P3}} | {{3}} | {{nothing}} | {{"…" fills two spare notes}} |

## Needs confirmation

<!--
Things the agent is not sure of: melody taken from an uncertain source (audio transcription,
unofficial score), choice of point of view, meaning of an original line...
Delete this section when there is nothing to confirm.
-->

* {{question}}
