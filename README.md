# pagelift

**Find out why your landing page isn't converting. Then fix it.**

[![ci](https://github.com/aijacob/pagelift/actions/workflows/ci.yml/badge.svg)](https://github.com/aijacob/pagelift/actions/workflows/ci.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen.svg)
![node >= 18](https://img.shields.io/badge/node-%3E%3D18-blue.svg)

pagelift is a landing page CRO audit you can run three ways: as a **Claude skill**, as a **CLI**, and as a **GitHub Action**. A zero-dependency detector runs 51 deterministic rules over a URL or HTML file and scores the page out of 100. The skill then does what a linter can't: the five-second test, ad-to-page message match, an objection map, and ready-to-paste rewrites for the headline, CTAs and form.

Built by a marketer who got tired of sending ad spend to pages that leak.

```text
$ node bin/pagelift.js test/fixtures/weak.html   # from a clone

pagelift test/fixtures/weak.html
0/100  grade F   4 high  14 medium  11 low  20 passed
H1: Welcome
CTAs: Submit | Learn more

  HIGH PL-C02  No call to action above the fold · Calls to action
       First CTA "Submit" appears after about 861 characters. Put it next to the headline.
  HIGH PL-F01  Form asks for too much · Forms
       A form has 9 visible fields. Every extra field costs completions; ask only what the first call needs.
  HIGH PL-H04  Headline is generic · Hero & clarity
       H1 "Welcome" names the page, not the value. Say what the visitor gets.
  MED  PL-C03  Weak CTA labels · Calls to action
       Labels that say nothing about the outcome: "Submit", "Learn more". Use verb + benefit ("Get my free quote").
  MED  PL-W01  Copy talks about "we" more than "you" · Copy
       "we/our/us" appears 18 times vs "you/your" 0 times. Rewrite around the visitor's problem.
  ...
```

The same command on [`test/fixtures/strong.html`](test/fixtures/strong.html) scores 100/100.

## What it checks

| Area | Rules | Examples |
|---|---|---|
| Hero and clarity | 7 | Missing or generic H1, buzzword-stuffed fold, no subheadline, headline below the fold |
| Calls to action | 6 | No CTA above the fold, "Submit" and "Learn more" labels, too many competing actions |
| Social proof | 4 | No testimonials or ratings, no specific numbers, proof buried at the bottom |
| Trust and risk | 5 | No guarantee or free trial, no contact path, no privacy link, HTTP, mixed content |
| Forms | 6 | Too many fields, placeholder-only labels, required phone, wrong input types, visible CAPTCHA |
| Copy | 4 | "We" outnumbers "you", low readability, thin page, walls of text |
| Focus and leaks | 4 | Mega navigation, social exit links in the hero, unmuted autoplay, popups |
| Speed and mobile | 8 | No viewport tag, render-blocking scripts, heavy HTML, layout shift, lazy hero image |
| Measurement | 2 | No analytics, no ad pixel on a paid page |
| Meta and sharing | 4 | Title and description length, Open Graph tags, `lang` |
| Message match | 1 | Ad copy promise missing from the hero (`--ad`) |

Every rule, with what it checks and how to fix it: [references/rules.md](references/rules.md).

It is tuned for real pages, not textbook HTML: navigation and mega-menu text doesn't count toward the fold, menu toggles and cookie buttons aren't counted as CTAs, honeypot fields aren't counted as form fields, and letter-by-letter animated headings are read as words. Works on WordPress, Elementor, Webflow, Framer, Shopify and hand-built pages.

## Use it as a Claude skill

The repo is the skill. `SKILL.md` tells Claude to run the detector, sanity-check the findings, do the judgment pass in [references/playbook.md](references/playbook.md), and return:

- a score and a one-line verdict
- the top 3 fixes ranked by impact and effort
- 3 headline options, a subheadline, 3 CTA labels, a trimmed form and a hero proof line
- an objection map
- two A/B tests written as hypotheses

It never invents proof. Missing numbers come back as `[placeholders]` for you to fill with real ones.

**Claude Code**

```bash
git clone https://github.com/aijacob/pagelift ~/.claude/skills/pagelift
```

Then ask: *"Why isn't https://example.com/offer converting?"* or *"Audit dist/index.html before we launch the Meta campaign. The ad says: Free robotics class for kids in Dubai."*

**Claude apps**: download this repo as a zip and add it in Claude's skills settings.

**Fix mode**: if the page is your file, ask Claude to apply the fixes. It edits the HTML, re-runs the detector and reports before and after scores.

## Use it as a CLI

No install, no dependencies. Node 18 or newer.

```bash
npx github:aijacob/pagelift https://example.com/offer
npx github:aijacob/pagelift dist/index.html --min-score 80
npx github:aijacob/pagelift https://example.com/lp --ad "Free robotics class for kids 8-14 in Dubai"
cat page.html | npx github:aijacob/pagelift -
```

| Option | What it does |
|---|---|
| `--format text\|json\|md` | Output format. JSON includes the extracted H1, CTAs, fold text and form facts. |
| `--min-score <n>` | Exit 1 if any page scores below n. |
| `--fail-on high\|medium` | Exit 1 on any finding at that severity or worse. |
| `--ad "<copy>"` | Check that the hero repeats the ad's promise. |
| `--ignore <ids>` | Skip rules, e.g. `--ignore PL-L01,PL-M02` for a homepage. |
| `--fold <chars>` | Override the above-the-fold text window. |
| `--out <file>` | Also write a markdown report. |
| `--rules` | List every rule. |

JavaScript-rendered pages (client-side React apps) return an empty shell to any fetch. Save the rendered HTML from your browser or build output and audit that file.

## Use it as a GitHub Action

```yaml
name: landing-page-check
on: [pull_request]

jobs:
  pagelift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npm run build
      - uses: aijacob/pagelift@v1.0.0
        with:
          targets: dist/index.html dist/offer/index.html
          min-score: 80
          ignore: PL-M02
```

| Input | Default | |
|---|---|---|
| `targets` | required | Space-separated URLs or HTML files |
| `min-score` | `0` | Fail below this score |
| `fail-on` | | `high` or `medium` |
| `ad` | | Ad copy for message match |
| `ignore` | | Comma-separated rule ids |

Outputs `score` and `grade`, and writes a markdown report to the job summary.

## Scoring

Start at 100. Each finding subtracts: high 8, medium 4, low 2, info 0. Grades: **A** 90+, **B** 80+, **C** 70+, **D** 55+, **F** below. The score is a triage tool, not a conversion-rate prediction: a page can score 95 with a weak offer. That is what the judgment pass is for.

## Programmatic use

```bash
npm i github:aijacob/pagelift
```

```js
import { audit, auditTarget } from 'pagelift';

const report = audit(html, { url: 'https://example.com', ad: 'Free trial for teams' });
console.log(report.score, report.grade, report.findings);
```

## More tools by the same author

- [citable](https://github.com/aijacob/citable): GEO audit, how citable your site is by AI answers
- [unbot](https://github.com/aijacob/unbot): find and remove the tells of AI-generated writing
- [golive](https://github.com/aijacob/golive): launch-readiness checks before you ship
- [preflight](https://github.com/aijacob/preflight): pre-launch security audit
- [unslop-kit](https://github.com/aijacob/unslop-kit): skills that turn AI-looking UI into designed UI

## Contributing

Rules live in [`src/rules.js`](src/rules.js). Each one is a plain function returning a finding or `null`. New rules need a fixture case in `test/` and a row in `references/rules.md`. Run `npm test`.

## License

MIT © [Athul Iyju Jacob](https://athuliyjujacob.com)
