# pagelift rule canon

Every rule the detector runs (68 static, 7 rendered), what it checks and how to fix it. Every finding in the JSON, Markdown, HTML and SARIF output carries the same one-line fix. Scoring: each finding subtracts points from 100 (high 8, medium 4, low 2, info 0). Grades: A 90+, B 80+, C 70+, D 55+, F below.

"Fold" means the first stretch of visible copy, excluding navigation menus: 15% of the page text, clamped between 600 and 1,200 characters. Override with `--fold`. Text inside navigation (`<nav>`, `role="navigation"`, common menu classes) and hidden blocks (`hidden`, `aria-hidden`, `display:none`) never counts toward the fold or page copy.

Turn rules off or change their severity with `--ignore`, `--severity PL-L01=off,PL-X04=info`, a `pagelift.config.json`, or inline in the page with `<!-- pagelift-ignore PL-L01 -->`.

## Hero and clarity

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-H01 | high | Page has an `<h1>` | One H1 that states the outcome the visitor gets. |
| PL-H02 | medium | Only one unique H1 | Demote extra H1s to H2. Hidden duplicate H1s (desktop/mobile copies with the same text) are ignored. |
| PL-H03 | medium | H1 is 3 to 16 words | Under 3 cannot carry an offer; over 16 reads as a paragraph. Move detail to the subhead. |
| PL-H04 | high | H1 is not a page label ("Welcome", "Home", "Our services") and has fewer than 2 buzzwords | Replace with "[Outcome] for [who], [without pain / in timeframe]". |
| PL-H05 | medium | Fewer than 3 buzzwords in fold copy | Swap each buzzword for the concrete thing it stands for. "Innovative solutions" becomes what the product does. |
| PL-H06 | medium | A 6+ word subheadline or line follows the H1 | Add one sentence: who it is for and how it works. |
| PL-H07 | low | H1 appears inside the fold | Move announcement bars, sliders and intros below the headline. |

Buzzword list: innovative, cutting-edge, next-generation, world-class, best-in-class, seamless, synergy, leverage, empower, unlock, revolutionary, game-changing, holistic, robust, state-of-the-art, one-stop, unparalleled, unmatched, transformative, elevate, streamline, disruptive, paradigm, top-notch, ultimate, end-to-end, solutions, tailored, bespoke, leading provider, trusted partner, excellence.

## Calls to action

A CTA is a form submit button, or a button or link whose label starts with an action verb (get, book, start, try, join, download, contact, call, WhatsApp, and so on). Menu toggles, cookie banners, cart icons, search and footer links are ignored.

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-C01 | high | At least one CTA exists | Add a button with a verb + benefit label. |
| PL-C02 | high | A CTA appears inside the fold | Put the primary CTA directly under the subhead. |
| PL-C03 | medium | No CTA labelled Submit, Send, Click here, Learn more, Read more, Discover, Explore and similar | Say what they get: "Get my free quote", "Book my free class", "See pricing". |
| PL-C04 | medium | 6 or fewer distinct CTA labels outside the nav | Pick one primary action. Repeat it. Demote the rest to text links or remove them. |
| PL-C05 | low | Pages over 700 words repeat the CTA | Repeat after the proof section and at the end. |
| PL-C06 | low | CTA labels are 6 words or fewer | Trim. Move the extra words to a line under the button ("No payment needed"). |
| PL-C07 | low | Button-styled links point at a real URL, not `#` or `javascript:` | Link to the real page or a `#section` anchor so the button works before scripts load. |
| PL-C08 | low | On-site CTAs open in the same tab | Drop `target="_blank"` from on-site CTAs. |
| PL-C09 | low | WhatsApp links carry a prefilled `?text=` message | `https://wa.me/971...?text=Hi%2C%20I%20saw%20your%20page%20about...` starts the chat and tells you which page sent it. |

## Social proof

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-P01 | high | A testimonial, review, rating, case study, "trusted by" line, blockquote, customer number or Review schema (generic words like "students" or "happy" don't count) | Add 2 to 3 real, attributed testimonials and a rating or customer count. |
| PL-P02 | medium | At least one specific number (1,200+, 4.8/5, 38%, 300 reviews) | Quantify: customers served, rating and review count, result achieved. Use real figures only. |
| PL-P03 | low | Third-party validation: "trusted by", "as seen in", partners, certifications, or 4+ logo images | Add a logo strip or press line under the hero. |
| PL-P04 | low | When proof exists, some appears in the first two fold-lengths | Pull one short proof line up next to the CTA. |

## Trust and risk

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-T01 | medium | Risk reversal: guarantee, money-back, refund, free trial, no credit card, cancel anytime, free consultation/class/quote, "N-day money-back/trial" (a bare "30-day programme" doesn't count) | Add one line under the CTA that removes the risk of saying yes. |
| PL-T02 | medium | A phone, email, WhatsApp link or contact mention | Add a WhatsApp or phone link near the form. |
| PL-T03 | low | A privacy policy link | Link it in the footer and under every form. Meta and Google ads require it for lead forms. |
| PL-T04 | high | URL is HTTPS (URL input only) | Install SSL and force the redirect. |
| PL-T05 | medium | No `http://` images, scripts or stylesheets on an HTTPS page | Switch asset URLs to https or protocol-relative. |
| PL-T06 | high | URL returns 2xx/3xx | A 4xx/5xx page is graded 0 with only this finding. Pages blocked by bot protection (401/403/429 challenge pages) are not graded; audit a saved HTML file instead. |
| PL-T07 | low | URL does not redirect | Point ads and links at the final URL. Redirects add delay and can drop UTM tags. |
| PL-T08 | low | Footer copyright year is current (or last year) | Update the year or render it dynamically. |

## Forms

Only run when the page has a `<form>`. Hidden fields, honeypots and off-screen bot traps are not counted.

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-F01 | medium, high above 8 | 5 or fewer visible fields | Keep only what the first contact needs (usually name + email or phone). Collect the rest later. |
| PL-F02 | medium | Every field has a `<label>`, a wrapping label or `aria-label` | Add visible labels. Placeholders disappear when typing. |
| PL-F03 | medium | Submit button is not "Submit" / "Send" | "Book my free class", "Get the price list". |
| PL-F04 | low | Phone is not required | Make it optional unless sales calls every lead, then say why you ask. |
| PL-F05 | low | Email and phone fields use `type="email"` / `type="tel"` | Correct types bring up the right mobile keyboard and autofill. Add `autocomplete`. |
| PL-F06 | low | No visible CAPTCHA widget | Use invisible reCAPTCHA, Turnstile or a honeypot. |
| PL-F07 | low | Name, email and phone fields have `autocomplete` | `autocomplete="name"`, `"email"`, `"tel"` lets browsers fill the form in one tap. |

## Copy

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-W01 | medium | "you/your" appears at least as often as "we/our/us" (when "we" is 5+) | Rewrite sentences from the visitor's side: their problem, their result. |
| PL-W02 | low | Flesch reading ease of paragraph copy is 45+ | Shorter sentences, everyday words, one idea per line. |
| PL-W03 | low | At least 120 words | Cover the offer, how it works, proof, objections and the CTA. |
| PL-W04 | low | No paragraph over 90 words | Break up. Use bullets for features and steps. |
| PL-W05 | low | 6 or fewer exclamation marks | Let specifics carry the excitement. |

## Focus and leaks

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-L01 | medium | 7 or fewer unique navigation destinations (header nav, not footer) | Campaign pages: logo + one CTA. Homepages can ignore this with `--ignore PL-L01`. |
| PL-L02 | low | Fewer than 2 external (or social) links inside the fold | Move social icons and partner links to the footer. |
| PL-L03 | medium | No unmuted autoplay video | Autoplay muted with captions, or click to play. |
| PL-L04 | low | Popup tool scripts | Delay popups until scroll or exit intent; never on first paint on mobile. |

## Speed and mobile

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-S01 | high | `<meta name="viewport">` exists | `<meta name="viewport" content="width=device-width, initial-scale=1">` |
| PL-S02 | medium | 2 or fewer synchronous external scripts in `<head>` | Add `defer`, or `async` for independent tags. |
| PL-S03 | medium | HTML document under 400 KB | Remove unused page-builder widgets, inline SVG sprites and duplicated mobile sections. |
| PL-S04 | low | 3 or fewer images without `width` and `height` | Set both to stop layout shift (CLS). |
| PL-S05 | low | 5 or fewer eager images below the fold | Add `loading="lazy"`. |
| PL-S06 | low | First fold image is not lazy-loaded | Remove `loading="lazy"` from the hero image, add `fetchpriority="high"`. |
| PL-S07 | low | 10 or fewer third-party script domains | Remove dead tags; load the rest through one tag manager. |
| PL-S08 | low | Every `<img>` has an `alt` attribute | Describe meaningful images; use `alt=""` for decoration. |
| PL-S09 | low | Some WebP/AVIF images when the page has 4+ raster images | Convert to WebP or AVIF; most CMSs and CDNs do it automatically. |
| PL-S10 | low | YouTube/Vimeo/Wistia/Loom iframes have `loading="lazy"` | Lazy-load embeds or use a click-to-load thumbnail. |
| PL-S11 | low | Every `<button>` has text or `aria-label` | Name icon-only buttons with `aria-label`. |
| PL-S12 | low | 4 or fewer font families referenced | One heading family and one body family, self-hosted. |

## Measurement

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-M01 | medium | An analytics tag (GA4, GTM, Plausible, Umami, Clarity, Matomo, Yandex Metrika, PostHog, Segment, Mixpanel, Amplitude, Hotjar, Heap, Fathom, Cloudflare or Vercel analytics) | Install one and set the CTA click and form submit as conversions. |
| PL-M02 | info | An ad pixel (Meta, TikTok, LinkedIn, Google Ads, Snap, X) | Only needed when paid traffic lands here. Scored 0. |
| PL-M03 | low | Links between your own pages carry no `utm_` parameters | Internal UTMs overwrite the real campaign source in analytics. Remove them. |

## Meta and sharing

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-X01 | medium | `<title>` exists and is 15 to 65 characters | "[Offer] for [who] in [place] \| Brand" |
| PL-X02 | low | Meta description exists and is 70 to 165 characters | One sentence of benefit plus the CTA. |
| PL-X03 | low | `og:title`, `og:description`, `og:image` | Pages shared on WhatsApp, LinkedIn and Slack use these for the preview card. |
| PL-X04 | low | `<html lang>` is set | `lang="en"`, `lang="ar"` and so on. |
| PL-X05 | low | A favicon is declared | Add `<link rel="icon">`. |
| PL-X06 | medium | No `noindex` in meta robots | Remove it unless the page is deliberately hidden from search. |
| PL-X07 | low | Arabic, Hebrew, Persian, Urdu pages set `dir="rtl"` | Add `dir="rtl"` to `<html>`. |
| PL-X08 | low | Canonical stays on the same site | Point the canonical at the page's own URL. |

## Message match

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-A01 | high under 25%, medium under 50% | With `--ad`, at least half of the ad's key terms appear in the H1 and fold copy | Reuse the ad's promise, offer and audience words in the headline. One ad group, one landing page variant. |

## Rendered mobile view

Only with `--render` (needs Playwright). The page is loaded on a 390x844 phone viewport with a real browser, scripts run, and these are measured on what is actually painted. Elements under closed menus or overlays do not count as visible.

| Rule | Sev | Checks | Fix |
|---|---|---|---|
| PL-R01 | high | A CTA is visible on the first phone screen without scrolling | Shrink hero imagery, padding and headline size on mobile until the CTA shows. |
| PL-R02 | medium | The H1 is visible on the first phone screen | Put the headline above sliders and hero images on mobile. |
| PL-R03 | low | 3 or fewer visible links/buttons smaller than 40x40 px (inline text links exempt) | Make tap targets at least 44x44 px with spacing. |
| PL-R04 | low | Typical paragraph text is 14px or larger | Body copy at 16px on mobile. |
| PL-R05 | medium | No horizontal scrolling | Constrain the element wider than the screen. |
| PL-R06 | low above 2.5s, medium above 4s | Largest Contentful Paint in a lab run | Compress and preload the hero image, cut blocking scripts, use a CDN. Lab runs are unthrottled, so treat a pass as optimistic. |
| PL-R07 | low | Cumulative Layout Shift 0.1 or less | Reserve space for images, embeds, fonts and banners. |
