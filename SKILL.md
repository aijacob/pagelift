---
name: pagelift
description: Landing page CRO audit. Use when asked why a landing page, sales page, signup page or homepage is not converting, to audit or review a page before running ads to it, to check ad-to-page message match, to improve hero copy, CTAs, forms or social proof, or to add a conversion check to CI. Runs a zero-dependency 75-rule detector (static HTML plus an optional rendered mobile view) on a URL, HTML file or sitemap, then a judgment pass, and returns a scored, prioritized fix list with ready-to-paste rewrites and an optional shareable HTML report.
---

# pagelift

Find out why a page is not converting, then fix it. Two passes:

1. **Detector** (`bin/pagelift.js`, next to this file): 68 deterministic rules across hero clarity, CTAs, social proof, trust and risk reversal, forms, copy, focus and leaks, speed and accessibility, measurement, meta and ad message match, plus 7 rendered mobile-view rules with `--render`. Same input, same output. Scores 0 to 100. Every finding carries a one-line fix.
2. **Judgment pass** (you): the things a linter cannot see. Offer strength, objections, proof quality, visual hierarchy. Then rewrites.

Never skip pass 1 and never stop at pass 1.

## Step 1: get the page

| Input | What to do |
|---|---|
| A URL | Run the detector on it directly. |
| A local `.html` file or built site (`dist/`, `out/`, `public/`) | Run it on the file. |
| Pasted HTML or an Elementor HTML block | Save it to a temp `.html` file, run on that. |
| A screenshot only | Skip the detector, say so, and do the judgment pass from the image. |
| A whole site | `--sitemap https://site.com/sitemap.xml --limit 20`, then focus the report on the lowest scorers. |

If the URL returns almost no text (a JavaScript-rendered app) the detector sees an empty shell. Use `--render`, or get the rendered HTML with a browser tool (`document.documentElement.outerHTML`), save it, and audit that file instead. If the detector says the site **blocked** it (bot protection), do the same: save the page and audit the file. Say which one you audited.

Ask once, only if it is not already clear: **what is the one action this page should drive**, and **what ad or link sends traffic here**. If an ad exists, pass its headline and primary text with `--ad`.

## Step 2: run the detector

```bash
node <skill-dir>/bin/pagelift.js <url-or-file> --format json
node <skill-dir>/bin/pagelift.js <url-or-file> --ad "Free robotics class for kids 8-14 in Dubai" --format json
```

Useful flags:

| Flag | Use it when |
|---|---|
| `--render` | Playwright is installed (try `node -e "import('playwright')"`). Loads the page on a 390x844 phone, runs scripts, and checks first-screen CTA and headline, tap targets, font size, sideways scroll, LCP and CLS. Pass `--chrome <path>` if only system Chrome exists. Prefer this whenever it works: mobile is where paid traffic lands. |
| `--report pagelift-report.html` | The person will share the audit (client, manager, developer). Self-contained page with score ring, category bars, every finding with its fix, and the phone screenshot in render mode. Send them the file. |
| `--ignore PL-L01,PL-M02` / `--severity PL-L01=off` | A rule does not apply (nav on a homepage, no paid traffic). |
| `--baseline before.json` | Fix mode: compare the after-run to the before-run. |
| `--fold 900` | The hero copy is long and the default window cuts it. |

Node 18 or newer, no install step for the static audit.

Read `findings` (each has `detail` and `fix`), `facts.h1`, `facts.ctas`, `facts.foldText`, `facts.forms` and, in render mode, `facts.render`. `foldText` is the copy a visitor sees first; use it in the judgment pass. Look up any rule id you need to explain in `references/rules.md`.

Sanity-check before reporting. The detector reads markup, not pixels. Drop a finding when the page clearly contradicts it (for example PL-C02 fires but the hero CTA is an image link with no text) and say you dropped it and why.

## Step 3: judgment pass

Work through `references/playbook.md`. At minimum answer these, quoting the page:

1. **Five-second test.** From the H1, subhead and first CTA alone: what is it, who is it for, what do I get, what do I do next? Any blank is the top fix.
2. **Message match.** Does the hero repeat the promise of the ad or link that brought them here, in the same words?
3. **One goal.** Is there one primary action, repeated, with everything else secondary?
4. **Objections.** List the 3 to 5 reasons this visitor would not act (price, time, trust, effort, "is this for me"). Mark which ones the page answers and where.
5. **Proof quality.** Is proof specific, attributed and close to the CTA, or vague and buried?
6. **Friction.** Form length, required fields, surprises after the click.

## Step 4: report

Lead with the verdict, then the fixes. Use this shape:

```
pagelift: <page>  ·  <score>/100 (<grade>)  ·  <one-line verdict>

Top 3 fixes (ranked by expected impact on conversion, then effort)
1. <fix> | why | effort: S/M/L
2. ...
3. ...

Rewrites
- Headline: 3 options (outcome-led, problem-led, specific-number)
- Subheadline: 1 option
- Primary CTA: 3 options (verb + what they get)
- Form: fields to cut, fields to keep, new submit label
- Proof line for the hero: 1 option using the page's own real numbers

Objection map: objection -> answered? -> where / what to add

All findings: the detector table (severity, id, issue, detail)

Test next: 2 A/B tests, each "If we <change>, then <metric> will <move> because <reason>"
```

Keep it tight. The person wants fixes, not a lecture on CRO.

## Fix mode

If the person owns the file and asks you to apply the fixes:

1. Save the before-run: `pagelift page.html --format json > before.json`.
2. Edit the HTML directly: rewrite the H1 and subhead, relabel CTAs, trim the form, add `loading="lazy"`, `width`/`height`, the viewport tag, OG tags, `?text=` on WhatsApp links and so on.
3. Re-run with `--baseline before.json` and report the score change, what got fixed and anything new. For page-builder blocks (Elementor HTML widgets and similar) keep each block self-contained and keep the existing class prefixes.

## Rules for rewrites

- **Never invent proof.** No made-up numbers, ratings, testimonials, client logos or awards. Use the page's real figures or leave a placeholder like `[number of students]` and tell the person to fill it.
- Keep the brand's voice and any regulated wording (prices, guarantees, legal terms) exactly as stated unless asked.
- Specific beats clever. "Book a free 60-minute class" beats "Start your journey".
- Write for the visitor ("you"), lead with the outcome, cut buzzwords (see PL-H05 list).
- Match the page language. Arabic or bilingual pages get rewrites in the same language.

## CI

The same detector ships as a GitHub Action (`aijacob/pagelift`), with `min-score`, `fail-on`, `sitemap`, `render`, `report` (HTML, Markdown, JSON or SARIF for code scanning) and a job summary. A `pagelift.config.json` in the repo sets defaults for both the CLI and the Action. See the README for snippets.
