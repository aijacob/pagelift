# Changelog

## Unreleased

- The license is now Apache 2.0 instead of MIT, with a NOTICE file that credits Athul Iyju Jacob. Versions already released stay under MIT.
- Published on npm as `@aijacob/pagelift` (the plain `pagelift` name belongs to another npm user). Run it with `npx @aijacob/pagelift` and import from `@aijacob/pagelift`; the `pagelift` command is unchanged.

## 1.1.1 (2026-12-11)

### Fixed
- **Words no longer glue together across inline tags.** Separate pieces such as badges (`<b>Free trial</b><b>No card</b>`), ratings (`<strong>4.9</strong><em>Google rating</em>`), prices (`From<strong>AED 99</strong>`), icon-separated words (`Learn<svg/>Robotics`) and sentences split across spans (`next.</span><span>Robots`) now read as separate words. In-word markup still joins: `1<sup>st</sup>`, `H<sub>2</sub>O`, `$<b>99</b>`, `1,200<b>+</b>`, and words written one letter per tag ("Athul Iyju Jacob", not "AthulIyjuJacob").
- **HTML fragments without `<body>`** (pasted Elementor blocks, partial pages) are now read as page copy instead of being skipped. `<!doctype>` and other declarations are ignored.
- No stray space before punctuation after links ("Read the guide." instead of "guide .").
- PL-C06 (long CTA labels) no longer judges links inside the navigation, matching PL-C04.

## 1.1.0 (2026-12-10)

### New
- **Rendered mobile mode** (`--render`): loads the page on a 390x844 phone in a real browser (optional Playwright) and adds 7 rules: CTA and headline on the first screen, tap targets, body text size, sideways scroll, LCP and CLS. Uses real visibility and hit-testing, so closed menus and overlays never count as visible.
- **HTML report** (`--report audit.html` or `--format html`): self-contained, shareable, light and dark mode, with a phone screenshot in render mode.
- **SARIF output** for GitHub code scanning (`--report pagelift.sarif`).
- **Sitemap crawling** (`--sitemap`, `--limit`) with a ranked summary table.
- **Baselines** (`--baseline before.json`, `--fail-on-regression`): score change, fixed and new findings.
- **Config file** (`pagelift.config.json` / `.pageliftrc.json`), **severity overrides** (`--severity PL-L01=off`) and **inline ignores** (`<!-- pagelift-ignore PL-L01 -->`).
- **A fix for every finding**, in every output format.
- **17 new static rules**: dead `#` CTAs, CTAs opening new tabs, WhatsApp links without a prefilled message, error status pages, redirects, stale copyright year, autofill blocked, exclamation overload, no WebP/AVIF, eager video embeds, unnamed buttons, font sprawl, UTM tags on internal links, missing favicon, accidental noindex, RTL pages without `dir="rtl"`, off-site canonical. 75 rules in total.
- Action inputs: `sitemap`, `limit`, `config`, `report`, `render`; `targets` accepts new lines.

### Fixed
- Parser now tracks a real element stack: `role="navigation"` and builder menu classes count as navigation, `hidden` / `aria-hidden` / `display:none` content is ignored, unclosed `<p>` and `<li>` close correctly, `<select>` options no longer leak into page copy.
- Arabic and other non-Latin copy is counted as words (no more "thin page" or "1-word headline" false positives).
- Analytics detection no longer matches words like "cheap" or "amplitude" in unrelated scripts.
- "30-day programme" no longer counts as a guarantee; generic words like "students" or "happy" no longer count as social proof.
- "US" (the country) no longer counts as "we/us".
- Subheadlines inside `<div>`s are detected.
- Product-grid buttons ("Add X to enquiry list") are no longer counted as CTAs.
- Sites that block bots (401/403/429 challenge pages) are reported as "not graded" instead of failing; 404/500 pages score 0 with a single clear finding; non-HTML URLs are refused.
- CLI validates `--format`, `--min-score`, `--fail-on`, `--ignore` and `--severity` and exits 2 on bad input; `--report` overwrites instead of appending; exit codes are documented.
- Action no longer drops every target after the first line.

## 1.0.0 (2026-12-10)

First release: 51-rule static audit, CLI, GitHub Action and Claude skill.
