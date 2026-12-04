# The American Corruption Tracker

A sourced, labelled, searchable database of corruption, conflicts of interest and abuses of power
involving Donald Trump, his administration and Republican officials since January 20, 2025.

**Live:** https://mmirzaei559.github.io/corruption-tracker/

Built for [POIDH bounty base/1577](https://poidh.xyz/base/bounty/1577).

## What it does

- **Search and filter** 21 curated entries by category, status and date.
- Every entry carries a **status label** — Documented, Allegation, Investigation or Official finding.
- Every entry links to the **reporting or records** behind it, so readers can verify it independently.
- The full dataset is **publicly downloadable** as JSON (`data.json`).
- An Open Graph card references the bounty number.

## Status labels

| Label | Meaning |
| --- | --- |
| Documented | Established by an official record, filing, contract, court document or on-the-record reporting. |
| Allegation | A credible public claim that has not been proven — not a finding of guilt. |
| Investigation | An official probe, lawsuit or fact-finding process without a final public conclusion. |
| Official finding | A conclusion by a court, regulator, legislative body or international body. Partisan staff reports are marked as such. |

## Data & methodology

Events are curated from public investigative journalism, official records and government filings, including
CREW, American Oversight, ProPublica, Reuters, the Campaign Legal Center, Public Citizen, Standing Record,
AP, BBC, Amnesty International and the UN OHCHR. This is a curated subset, not an exhaustive list.

The dataset schema is in `data.json`:

```json
{
  "id": "slug",
  "date": "YYYY-MM-DD",
  "title": "...",
  "category": "...",
  "actors": ["..."],
  "status": "documented | allegation | investigation | finding",
  "statusLabel": "...",
  "summary": "...",
  "note": "optional: conflicting figures or caveats",
  "sources": [{ "name": "...", "url": "..." }]
}
```

## Run locally

Serve the folder over HTTP (the page fetches `data.json`):

```sh
npx serve .
# or
python -m http.server
```

Then open the printed URL.

## Stack

Plain HTML, CSS and vanilla JavaScript. No build step, no runtime dependencies. `og.png` is a static
Open Graph image.

## License

MIT
