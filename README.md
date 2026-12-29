<p align="center">
  <img src="assets/banner.png" alt="pagelift: find out why your landing page isn't converting. Then fix it." width="100%">
</p>

<p align="center">
  <a href="https://github.com/aijacob/pagelift/actions/workflows/ci.yml"><img src="https://github.com/aijacob/pagelift/actions/workflows/ci.yml/badge.svg" alt="ci"></a>
  <a href="https://github.com/marketplace/actions/pagelift-cro-audit"><img src="https://img.shields.io/badge/marketplace-pagelift-1E9E57?logo=github" alt="GitHub Marketplace"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache_2.0-1E9E57.svg" alt="license: Apache 2.0"></a>
  <img src="https://img.shields.io/badge/dependencies-0-1E9E57.svg" alt="dependencies: 0">
  <img src="https://img.shields.io/badge/node-%3E%3D18-101613.svg" alt="node >= 18">
</p>

# pagelift

pagelift is a landing page CRO audit you can run three ways: as a **Claude skill**, as a **CLI**, and as a **GitHub Action**. A zero-dependency detector runs 68 deterministic rules over a URL, HTML file or whole sitemap and scores each page out of 100, with an optional rendered mobile check (7 more rules) that looks at what a phone visitor actually sees. The skill then does what a linter can't: the five-second test, ad-to-page message match, an objection map, and ready-to-paste rewrites for the headline, CTAs and form.

Built by a marketer who got tired of sending ad spend to pages that leak.

<p align="center">
  <img src="assets/demo.png" alt="pagelift terminal output: 0/100 grade F with findings for missing CTA above the fold, a 9-field form, a generic headline and a missing viewport tag" width="100%">
</p>

Real output on [`test/fixtures/weak.html`](test/fixtures/weak.html). The same command on [`test/fixtures/strong.html`](test/fixtures/strong.html) scores 100/100.

## What it checks

| Area | Rules | Examples |
|---|---|---|
| Hero and clarity | 7 | Missing or generic H1, buzzword-stuffed fold, no subheadline, headline below the fold |
| Calls to action | 9 | No CTA above the fold, "Submit" and "Learn more" labels, competing actions, dead `#` buttons, WhatsApp links with no prefilled message |
| Social proof | 4 | No testimonials or ratings, no specific numbers, proof buried at the bottom |
| Trust and risk | 8 | No guarantee or free trial, no contact path, no privacy link, HTTP, mixed content, 404s, redirects, stale copyright year |
| Forms | 7 | Too many fields, placeholder-only labels, required phone, wrong input types, visible CAPTCHA, autofill blocked |
| Copy | 5 | "We" outnumbers "you", low readability, thin page, walls of text, exclamation overload |
| Focus and leaks | 4 | Mega navigation, social exit links in the hero, unmuted autoplay, popups |
| Speed, mobile and a11y | 12 | No viewport tag, render-blocking scripts, heavy HTML, layout shift, lazy hero image, no WebP/AVIF, eager video embeds, unnamed buttons, font sprawl |
| Measurement | 3 | No analytics, no ad pixel on a paid page, UTM tags on internal links |
| Meta and sharing | 8 | Title and description length, Open Graph, `lang`, favicon, accidental `noindex`, RTL pages without `dir="rtl"`, off-site canonical |
| Message match | 1 | Ad copy promise missing from the hero (`--ad`) |
| Rendered mobile view | 7 | No CTA or headline on the first phone screen, small tap targets, tiny text, sideways scroll, slow LCP, layout shift (`--render`) |

**75 rules.** Every finding comes with a one-line fix. The full list, with what each checks and how to fix it: [references/rules.md](references/rules.md).

It is tuned for real pages, not textbook HTML: navigation, mega-menu and hidden text doesn't count toward the fold, menu toggles, cookie buttons and product-grid buttons aren't counted as CTAs, honeypot fields aren't counted as form fields, letter-by-letter animated headings are read as words, Arabic and other non-Latin copy is counted properly, and sites that block bots are reported as "not graded" instead of failing. Works on WordPress, Elementor, Webflow, Framer, Shopify and hand-built pages.

## Use it as a Claude skill

The repo is the skill. `SKILL.md` tells Claude to run the detector, sanity-check the findings, do the judgment pass in [references/playbook.md](references/playbook.md), and return:

- a score and a one-line verdict
- the top 3 fixes ranked by impact and effort
- 3 headline options, a subheadline, 3 CTA labels, a trimmed form and a hero proof line
- an objection map
- two A/B tests written as hypotheses
- a shareable HTML report when you ask for one

It never invents proof. Missing numbers come back as `[placeholders]` for you to fill with real ones.

**Claude Code**

```bash
git clone https://github.com/aijacob/pagelift ~/.claude/skills/pagelift
```

Then ask: *"Why isn't https://example.com/offer converting?"* or *"Audit dist/index.html before we launch the Meta campaign. The ad says: Free robotics class for kids in Dubai."*

**Claude apps**: download this repo as a zip and add it in Claude's skills settings.

**Fix mode**: if the page is your file, ask Claude to apply the fixes. It saves a baseline, edits the HTML, re-runs with `--baseline` and reports the score change, what got fixed and anything new.

## Use it as a CLI

No install, no dependencies for the static audit. Node 18 or newer.

```bash
npx @aijacob/pagelift https://example.com/offer
npx @aijacob/pagelift dist/index.html --min-score 80
npx @aijacob/pagelift https://example.com/lp --ad "Free robotics class for kids 8-14 in Dubai"
npx @aijacob/pagelift --sitemap https://example.com/sitemap.xml --limit 30
npx @aijacob/pagelift https://example.com/lp --report audit.html
cat page.html | npx @aijacob/pagelift -
```

| Option | What it does |
|---|---|
| `--format text\|json\|md\|sarif\|html` | Output format on stdout. JSON includes extracted facts (H1, CTAs, fold copy, forms) and a `fix` per finding. |
| `--report <file>` | Also write a report. Format from the extension: `.html`, `.md`, `.json`, `.sarif`. |
| `--render` | Load the page in a real mobile browser and add the 7 rendered rules. Needs `npm i -D playwright && npx playwright install chromium`. `--chrome <path>` to use an installed Chrome. |
| `--ad "<copy>"` | Check that the hero repeats the ad's promise. |
| `--sitemap <url>` / `--limit <n>` | Audit every page in a sitemap or sitemap index (default 20 pages). Prints a ranked summary. |
| `--baseline <report.json>` | Compare with a previous `--format json` run: score change, fixed and new findings. |
| `--min-score <n>` | Exit 1 if any page scores below n. |
| `--fail-on high\|medium` | Exit 1 on any finding at that severity or worse. |
| `--fail-on-regression` | With `--baseline`: exit 1 if a score dropped or a new high finding appeared. |
| `--ignore <ids>` | Skip rules, e.g. `--ignore PL-L01,PL-M02` for a homepage. |
| `--severity <id=level>` | Re-weight rules, e.g. `--severity PL-L01=off,PL-X04=info`. |
| `--fold <chars>` | Override the above-the-fold text window. |
| `--config <file>` | Load options from JSON. `pagelift.config.json` or `.pageliftrc.json` is picked up automatically. |
| `--no-fix` / `--quiet` | Hide fix lines / print only one score line per page. |
| `--rules` | List every rule. |

Exit codes: `0` ok, `1` a CI gate failed, `2` a page could not be audited or the arguments are wrong.

### HTML report

`--report audit.html` writes one self-contained page you can send to a client or developer: score ring, category breakdown, every finding with its fix, extracted headline and CTAs, and in `--render` mode a screenshot of the first phone screen. Light and dark mode, no external assets.

<p align="center"><img src="assets/report.png" alt="pagelift HTML report: score ring, category breakdown bars and findings with fixes" width="760"></p>

### Config file

```json
{
  "targets": ["dist/index.html", "dist/offer/index.html"],
  "minScore": 80,
  "ad": "Free robotics class for kids in Dubai",
  "ignore": ["PL-M02"],
  "severity": { "PL-L01": "off", "PL-X04": "info" }
}
```

Save as `pagelift.config.json` and run `pagelift` with no arguments. CLI flags override the file.

### Inline ignores

Skip rules for one page from inside its HTML, for example a homepage that is meant to have full navigation:

```html
<!-- pagelift-ignore PL-L01 PL-C04 -->
```

## Use it as a GitHub Action

```yaml
name: landing-page-check
on: [pull_request]

jobs:
  pagelift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm ci && npm run build
      - uses: aijacob/pagelift@v1.1.0
        with:
          targets: |
            dist/index.html
            dist/offer/index.html
          min-score: 80
          ignore: PL-M02
          report: pagelift-report.html
      - uses: actions/upload-artifact@v5
        if: always()
        with:
          name: pagelift-report
          path: pagelift-report.html
```

**Code scanning:** write SARIF and upload it, and findings show up in the Security tab and as PR annotations.

```yaml
      - uses: aijacob/pagelift@v1.1.0
        with:
          targets: dist/index.html
          report: pagelift.sarif
      - uses: github/codeql-action/upload-sarif@v3
        with:
          sarif_file: pagelift.sarif
```

**Rendered mobile check on a preview deploy:**

```yaml
      - uses: aijacob/pagelift@v1.1.0
        with:
          targets: ${{ steps.deploy.outputs.preview-url }}
          render: 'true'
          min-score: 75
```

| Input | Default | |
|---|---|---|
| `targets` | | URLs or HTML files, separated by spaces or new lines |
| `sitemap` / `limit` | / `20` | Audit pages from a sitemap |
| `min-score` | `0` | Fail below this score |
| `fail-on` | | `high` or `medium` |
| `ad` | | Ad copy for message match |
| `ignore` | | Comma-separated rule ids |
| `config` | | Path to a config file (`pagelift.config.json` is found automatically) |
| `report` | | Report file: `.html`, `.md`, `.json` or `.sarif` |
| `render` | `false` | `true` installs Playwright Chromium and adds the rendered mobile rules |

Outputs `score` and `grade`, and writes a markdown report to the job summary.

## Scoring

Start at 100. Each finding subtracts: high 8, medium 4, low 2, info 0. Grades: **A** 90+, **B** 80+, **C** 70+, **D** 55+, **F** below. A page that returns 4xx/5xx scores 0. The score is a triage tool, not a conversion-rate prediction: a page can score 95 with a weak offer. That is what the judgment pass is for.

## Programmatic use

```bash
npm i @aijacob/pagelift
```

```js
import { audit, auditTarget, urlsFromSitemap, compare } from '@aijacob/pagelift';

const report = audit(html, { url: 'https://example.com', ad: 'Free trial for teams' });
console.log(report.score, report.grade, report.findings.map((f) => `${f.id}: ${f.fix}`));

const live = await auditTarget('https://example.com/offer', { render: true });
```

## More tools by the same author

- [citable](https://github.com/aijacob/citable): GEO audit, how citable your site is by AI answers
- [unbot](https://github.com/aijacob/unbot): find and remove the tells of AI-generated writing
- [golive](https://github.com/aijacob/golive): launch-readiness checks before you ship
- [preflight](https://github.com/aijacob/preflight): pre-launch security audit
- [unslop-kit](https://github.com/aijacob/unslop-kit): skills that turn AI-looking UI into designed UI

## Contributing

Rules live in [`src/rules.js`](src/rules.js). Each one is a plain function returning a finding or `null`, with a `fix` string. New rules need a test in `test/` and a row in `references/rules.md`. Run `npm test` (38 tests, no network needed).

## License

Apache 2.0 © [Athul Iyju Jacob](https://athuliyjujacob.com)

**Using pagelift in your own project?** If you share it or something built on it, keep the [NOTICE](https://github.com/aijacob/pagelift/blob/main/NOTICE) file with it, as the license asks. A visible credit is optional and always welcome:

```md
[![Made with pagelift](https://img.shields.io/badge/made_with-pagelift-1E9E57)](https://github.com/aijacob/pagelift)
```

<p align="center"><img src="assets/logo.svg" alt="pagelift logo" width="56"></p>
