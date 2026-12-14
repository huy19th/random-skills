# Improvements: progressive-disclosure-doc

Ideas for extending the skill, not yet implemented. Collected on 2026-12-09 by comparing the skill with similar community skills.

When implementing one: apply it to both `en/` and `vi/`, test on a sample `knowledge/` folder, rebuild the demo, then remove the item from this file.

## Compared skills

| Skill | What it does | Detail available |
|---|---|---|
| [knowledge-brain](https://raw.githubusercontent.com/LeoYeAI/openclaw-master-skills/main/skills/knowledge-brain/SKILL.md) | Captures URLs/videos/files, 100–400-word summary per source, category folders, recall mode | Full SKILL.md |
| [progressive-summarization](https://claudskills.com/skills/progressive-summarization/) | Tiago Forte's layered summarization (bold, highlight, summary) | Description only |
| [kb-ingest](https://claudskills.com/skills/kb-ingest/) | Source summary + updates entity/concept pages | Description only |
| [wiki-ingest](https://skills.sh/agricidaniel/claude-obsidian/wiki-ingest) | Cross-linked Obsidian notes, sources are read-only | Intro only |
| [research-summarizer](https://skills.sh/alirezarezvani/claude-skills/research-summarizer) | Summarizes papers, compares 2–5 sources, rates credibility/recency, formats citations | Intro only |

Already stronger than all of them, keep as is: verified verbatim quotes (`mark-quotes.mjs`), build fails on unsourced points, Inference label, L0–L3 reading levels.

## Should do

### 1. Answering from the knowledge base

* **Gap:** the skill only has "new topic" and "update topic". No process for answering a question with the knowledge already saved.
* **Seen in:** knowledge-brain (recall: cite entries, surface patterns, contradictions, complementary views).
* **Proposal:** add a section to `SKILL.md`, e.g. "Answering from the knowledge base":
  * Search `knowledge/*/content.html` and the glossary.
  * Answer with links to the topic and to the `[n]` / `#q-…` quotes, so every claim is verifiable.
  * Say clearly what the knowledge base does not cover; offer to add a source.
* **Files:** `SKILL.md`.

### 2. Links between topics

* **Gap:** topics only share the glossary. `convention.md` has no rule on when to link one topic to another. `build.mjs` already resolves links to another page's `index.html` (reads its `content.html`), so the build side may need little work.
* **Seen in:** kb-ingest, wiki-ingest (cross-linked notes).
* **Proposal:**
  * `convention.md`: rule for when to link to another topic (e.g. a point depends on a concept explained in topic B → link to B's group/heading, do not re-explain).
  * `templates/content.html`: optional "Related topics" section.
  * Check the build verifies the target topic and anchor exist.
* **Files:** `convention.md`, `templates/content.html`, maybe `scripts/build.mjs`.

### 3. Splitting a topic that grows too large

* **Gap:** `convention.md` section 3 aims for 3–7 groups, but repeated updates make a topic exceed it. No rule for what to do then.
* **Seen in:** knowledge-brain (category split/merge heuristics).
* **Proposal:** in "Updating an existing topic":
  * More than 8 groups, or one group large enough to stand alone → split into a new topic.
  * Terms now used by both topics → move to the shared glossary.
  * `#q-…` ids in sources stay unchanged; only `content.html` links move.
  * Link the two topics to each other (depends on item 2).
* **Files:** `SKILL.md`, maybe `convention.md` section 3.

### 4. Detecting an already-saved source

* **Gap:** Step 1 says "If the source already exists in `sources/`, reuse it" but not how to detect it. Matching by file name is unreliable.
* **Seen in:** knowledge-brain (grep the source URL before saving).
* **Proposal:** in Step 1, grep the original URL or file path in `knowledge/sources/*.html`. Normalize URLs first (drop tracking parameters such as `utm_*`, trailing `/`, `#fragment`).
* **Files:** `SKILL.md`.

## Worth considering

### 5. Source metadata

* **Gap:** the Sources section only has the saved date. No author, publication date or source type.
* **Seen in:** research-summarizer (rates credibility, evidence, recency).
* **Proposal:** add author and publication date to the Sources line (template) and to `make-source.mjs` options. Use them when sources contradict: note which is newer / more authoritative (e.g. RFC vs blog post) in Open questions.
* **Files:** `templates/content.html`, `convention.md` section 5, `scripts/make-source.mjs`, `assets/source.html`.

### 6. Wider search on the index page

* **Gap:** `knowledge/index.html` searches only title + TL;DR (`build.mjs`, the `data-text` of each topic).
* **Proposal:** also index L1 text and term names, still in a `data-*` attribute (pages are opened via `file://`, no fetch).
* **Files:** `scripts/build.mjs`, maybe `assets/app.js`.

### 7. Re-saving a source that changed online

* **Gap:** re-running `make-source.mjs` overwrites the saved copy and loses the `<mark id="q-…">`, breaking links from every topic.
* **Proposal:** save the new version as a new file with a date suffix (`mdn-http-caching-2026-12.html`), keep the old file for existing links, move points to the new file only when re-checked.
* **Files:** `SKILL.md`, `convention.md` section 7.

### 8. Very long sources

* **Gap:** Step 2 says "Read the whole saved copy". A book or a several-hundred-page PDF does not fit in context.
* **Proposal:** read by chapter / page range (`#page-N` anchors already exist), outline each part, then merge into groups. Consider one topic per large part.
* **Files:** `SKILL.md`.

## Rejected

* **Change history (auto git commit, CHANGELOG)** — knowledge-brain does this. Users can use git themselves; adds weight to the skill.
* **Spaced repetition / review** — none of the compared skills has it; outside the skill's purpose.
