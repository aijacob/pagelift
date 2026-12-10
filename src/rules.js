// The pagelift rule set. Every rule is deterministic and explainable.
// Severity drives scoring: high = 8, medium = 4, low = 2, info = 0.

export const POINTS = { high: 8, medium: 4, low: 2, info: 0 };

export const CATEGORIES = {
  hero: 'Hero & clarity',
  cta: 'Calls to action',
  proof: 'Social proof',
  trust: 'Trust & risk',
  form: 'Forms',
  copy: 'Copy',
  focus: 'Focus & leaks',
  speed: 'Speed & mobile',
  track: 'Measurement',
  meta: 'Meta & sharing',
  match: 'Message match',
};

const BUZZWORDS = [
  'innovative', 'cutting-edge', 'cutting edge', 'next-generation', 'next-gen', 'world-class',
  'best-in-class', 'seamless', 'seamlessly', 'synergy', 'leverage', 'empower', 'empowering',
  'unlock', 'revolutionary', 'revolutionize', 'game-changing', 'game changer', 'holistic',
  'robust', 'state-of-the-art', 'one-stop', 'unparalleled', 'unmatched', 'transformative',
  'elevate', 'streamline', 'disruptive', 'paradigm', 'top-notch', 'ultimate', 'end-to-end',
  'solutions', 'tailored', 'bespoke', 'leading provider', 'trusted partner', 'excellence',
];
const GENERIC_H1 = /^(welcome|home|hello|hi there|about( us)?|our (services|company|products)|services|products|untitled|homepage|landing page)\b/i;
const WEAK_CTA = /^(submit|send|click( here)?|here|go|ok|more|read more|learn more|see more|continue|next|enter|details|info|discover|explore)$/i;
const ACTION = /\b(get|start|book|try|buy|shop|sign ?up|join|register|download|request|claim|schedule|contact|talk|enrol+|subscribe|reserve|order|apply|call|whatsapp|chat|demo|quote|reserve|create|grab|see pricing|pricing|free trial|get started|learn more|enquire|inquire)\b/i;
const ACTION_START = /^(get|start|book|try|buy|shop|sign|join|register|download|request|claim|schedule|contact|talk|enrol+|subscribe|reserve|order|apply|call|whatsapp|chat|message|see|view|explore|discover|learn|watch|take|create|grab|build|begin|unlock|save|go|send|submit|continue|read|find|compare|choose|pick|reach|let'?s|speak|meet|visit|play|install|add|enquire|inquire|ask|claim|secure|check|upgrade|activate|redeem|donate|reserve|hire|launch|sell|open an?|book)\b/i;
const NOISE = /(\bmenu\b|search|^\d+$|\bcart\b|^close|toggle|^show |^hide |cookie|^(yes|no)\b|accept|reject|decline|got it|dismiss|^skip|^previous|^next$|^back$|^×|^x$|language|^en$|^ar$|log ?in|sign ?in)/i;
const PROOF = /\b(testimonial|review(s|ed)?|rated|rating|stars?|trusted by|loved by|used by|customers|clients|case stud(y|ies)|success stor(y|ies)|as seen (in|on)|featured in|award|partners?|students|families|members|happy|verified)\b/i;
const NUMBER_PROOF = /(\b\d[\d,.]*\s?(\+|k\+?|m\+?|%)|\b\d(\.\d)?\s?\/\s?5\b|\b\d(\.\d)?\s?(stars?|out of 5)\b|\b\d{2,}[\d,]*\s+(customers|clients|students|users|reviews|companies|teams|businesses|families|members|projects|schools))/i;
const LOGO_PROOF = /\b(trusted by|as seen (in|on)|featured in|our (clients|partners)|partnered with|backed by|in partnership with|accredited|certified by)\b/i;
const RISK = /\b(guarantee[d]?|money[- ]back|refund|free trial|no credit card|cancel any ?time|risk[- ]free|no commitment|no obligation|free (consultation|demo|class|session|quote|assessment|trial lesson)|try (it )?free|30[- ]day|14[- ]day|7[- ]day)\b/i;
const ANALYTICS = /(googletagmanager\.com|google-analytics\.com|gtag\(|\bga\(|plausible\.io|umami|matomo|piwik|clarity\.ms|mc\.yandex|ym\(\d|posthog|segment\.(com|io)|mixpanel|amplitude|hotjar|heap(analytics)?|fathom|simpleanalytics|vercel-insights|_vercel\/insights|cloudflareinsights)/i;
const PIXELS = [
  ['Meta Pixel', /(connect\.facebook\.net|fbq\(|fbq-noscript)/i],
  ['TikTok Pixel', /(analytics\.tiktok\.com|ttq\.)/i],
  ['LinkedIn Insight', /(snap\.licdn\.com|_linkedin_partner_id)/i],
  ['Google Ads', /(AW-\d{6,}|googleadservices\.com)/i],
  ['Snap Pixel', /(sc-static\.net|snaptr\()/i],
  ['X Pixel', /(static\.ads-twitter\.com|twq\()/i],
];
const POPUPS = /(optinmonster|sumo\.com|popupmaker|pum-|hellobar|privy\.com|elementor-popup|klaviyo.*popup|wisepops|poptin|convertful|getsitecontrol)/i;
const CONTACT = /^(tel:|mailto:|https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|m\.me|t\.me))/i;

const words = (s) => (s.toLowerCase().match(/[a-z0-9'’]+/g) || []);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const quote = (s, n = 70) => `"${s.length > n ? `${s.slice(0, n - 3)}...` : s}"`;

function syllables(w) {
  const s = w.toLowerCase().replace(/[^a-z]/g, '');
  if (s.length <= 3) return 1;
  const m = s.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}

export function flesch(text) {
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) || []).length);
  const ws = words(text).filter((w) => /[a-z]/.test(w));
  if (ws.length < 30) return null;
  const syl = ws.reduce((a, w) => a + syllables(w), 0);
  return Math.round(206.835 - 1.015 * (ws.length / sentences) - 84.6 * (syl / ws.length));
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

// Rough registrable domain: shop.example.co.uk -> example.co.uk
function siteOf(host) {
  const p = host.split('.');
  if (p.length <= 2) return host;
  const sld = p[p.length - 2];
  const take = p[p.length - 1].length === 2 && /^(co|com|org|net|gov|ac|edu|ne|or)$/.test(sld) ? 3 : 2;
  return p.slice(-take).join('.');
}

export function buildContext(doc, opts = {}) {
  const textLength = doc.textLength || doc.text.length;
  const fold = opts.fold || Math.min(1200, Math.max(600, Math.round(textLength * 0.15)));
  const pageHost = hostOf(opts.url || doc.canonical || doc.meta['og:url'] || '');
  const pageSite = siteOf(pageHost);
  // A CTA is a form submit, or a button / action link whose label starts with
  // an action verb (or is a known weak label). Menu toggles, cookie banners,
  // cart icons and card titles are not CTAs.
  const candidates = doc.buttons
    .concat(doc.links.filter((l) => !doc.buttons.some((b) => b.kind === 'link' && b.offset === l.offset)))
    .filter((b) => b.text && !b.toggle && !b.inFooter && !NOISE.test(b.text.trim()))
    .filter((b) => b.submit || WEAK_CTA.test(b.text.trim()) || (ACTION_START.test(b.text.trim()) && words(b.text).length <= 10));
  const seen = new Set();
  const ctas = candidates
    .filter((b) => { const k = `${b.offset}|${b.text}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.offset - b.offset);
  const h1all = doc.headings.filter((h) => h.level === 1 && h.text);
  const h1s = h1all.filter((h, i) => h1all.findIndex((x) => x.text === h.text) === i);
  const scriptsText = doc.scripts.map((s) => `${s.src} ${s.inline}`).join('\n');
  const external = doc.links.filter((l) => /^https?:/i.test(l.href) && hostOf(l.href) && (!pageSite || siteOf(hostOf(l.href)) !== pageSite));
  return {
    doc, opts, fold, pageHost, pageSite,
    foldText: doc.text.slice(0, fold),
    ctas, h1s, scriptsText, external,
    wordCount: words(doc.text).length,
  };
}

export const RULES = [
  // Hero & clarity
  { id: 'PL-H01', cat: 'hero', sev: 'high', title: 'Page has no H1 headline',
    check: (c) => (c.h1s.length === 0 ? { detail: 'No <h1> found. Visitors and search engines need one clear headline that says what this is.' } : null) },
  { id: 'PL-H02', cat: 'hero', sev: 'medium', title: 'More than one H1 competes for attention',
    check: (c) => (c.h1s.length > 1 ? { detail: `${c.h1s.length} H1s found: ${c.h1s.slice(0, 3).map((h) => quote(h.text, 40)).join(', ')}. Keep one headline.` } : null) },
  { id: 'PL-H03', cat: 'hero', sev: 'medium', title: 'Headline length is off',
    check: (c) => {
      const h = c.h1s[0]; if (!h) return null;
      const n = words(h.text).length;
      if (n < 3) return { detail: `H1 ${quote(h.text)} has ${plural(n, 'word')}. Too short to carry an offer.` };
      if (n > 16) return { detail: `H1 has ${n} words. Over 16 words reads as a paragraph; cut to the outcome.` };
      return null;
    } },
  { id: 'PL-H04', cat: 'hero', sev: 'high', title: 'Headline is generic',
    check: (c) => {
      const h = c.h1s[0]; if (!h) return null;
      if (GENERIC_H1.test(h.text)) return { detail: `H1 ${quote(h.text)} names the page, not the value. Say what the visitor gets.` };
      const hits = BUZZWORDS.filter((b) => h.text.toLowerCase().includes(b));
      if (hits.length >= 2) return { detail: `H1 leans on vague words (${hits.join(', ')}). Replace with a concrete outcome.` };
      return null;
    } },
  { id: 'PL-H05', cat: 'hero', sev: 'medium', title: 'Above-the-fold copy is full of buzzwords',
    check: (c) => {
      const t = c.foldText.toLowerCase();
      const hits = [...new Set(BUZZWORDS.filter((b) => new RegExp(`\\b${b.replace(/[-\s]/g, '[-\\s]')}\\b`).test(t)).map((b) => b.replace(/\s/g, '-')))];
      return hits.length >= 3 ? { detail: `Fold copy uses ${hits.length} vague terms: ${hits.slice(0, 6).join(', ')}.` } : null;
    } },
  { id: 'PL-H06', cat: 'hero', sev: 'medium', title: 'No supporting subheadline under the H1',
    check: (c) => {
      const h = c.h1s[0]; if (!h) return null;
      const near = c.doc.paragraphs.concat(c.doc.headings.filter((x) => x.level > 1))
        .some((p) => p.offset > h.offset && p.offset - h.offset < 400 && words(p.text).length >= 6);
      return near ? null : { detail: 'Nothing of substance follows the headline. Add one line on who it is for and how it works.' };
    } },
  { id: 'PL-H07', cat: 'hero', sev: 'low', title: 'H1 sits below the fold',
    check: (c) => {
      const h = c.h1s[0];
      return h && h.offset > c.fold ? { detail: `The H1 appears after about ${h.offset} characters of other text. Lead with it.` } : null;
    } },

  // Calls to action
  { id: 'PL-C01', cat: 'cta', sev: 'high', title: 'No call to action found',
    check: (c) => (c.ctas.length === 0 ? { detail: 'No button or action link detected. Every landing page needs one obvious next step.' } : null) },
  { id: 'PL-C02', cat: 'cta', sev: 'high', title: 'No call to action above the fold',
    check: (c) => (c.ctas.length && !c.ctas.some((x) => x.offset <= c.fold)
      ? { detail: `First CTA ${quote(c.ctas[0].text, 40)} appears after about ${c.ctas[0].offset} characters. Put it next to the headline.` } : null) },
  { id: 'PL-C03', cat: 'cta', sev: 'medium', title: 'Weak CTA labels',
    check: (c) => {
      const weak = [...new Set(c.ctas.filter((x) => WEAK_CTA.test(x.text.trim())).map((x) => x.text.trim()))];
      return weak.length ? { detail: `Labels that say nothing about the outcome: ${weak.map((w) => quote(w, 30)).join(', ')}. Use verb + benefit ("Get my free quote").` } : null;
    } },
  { id: 'PL-C04', cat: 'cta', sev: 'medium', title: 'Too many competing actions',
    check: (c) => {
      const labels = [...new Set(c.ctas.filter((x) => !x.inNav).map((x) => x.text.toLowerCase().trim()))];
      return labels.length > 6 ? { detail: `${labels.length} different CTA labels (${labels.slice(0, 6).map((l) => quote(l, 25)).join(', ')}${labels.length > 6 ? ', ...' : ''}). A campaign page should drive one action.` } : null;
    } },
  { id: 'PL-C05', cat: 'cta', sev: 'low', title: 'Long page with a single CTA',
    check: (c) => (c.wordCount > 700 && c.ctas.filter((x) => !x.inNav).length === 1
      ? { detail: `${c.wordCount} words and only one CTA. Repeat it after proof and at the end.` } : null) },
  { id: 'PL-C06', cat: 'cta', sev: 'low', title: 'CTA labels are too long',
    check: (c) => {
      const long = c.ctas.filter((x) => words(x.text).length > 6);
      return long.length ? { detail: `${plural(long.length, 'CTA')} over 6 words, e.g. ${quote(long[0].text, 50)}. Buttons should scan in one glance.` } : null;
    } },

  // Social proof
  { id: 'PL-P01', cat: 'proof', sev: 'high', title: 'No social proof',
    check: (c) => {
      const has = PROOF.test(c.doc.text) || c.doc.blockquotes.length > 0
        || c.doc.jsonLd.some((j) => /Review|AggregateRating/.test(JSON.stringify(j)));
      return has ? null : { detail: 'No testimonials, reviews, ratings, client names or numbers. Strangers need evidence others chose you.' };
    } },
  { id: 'PL-P02', cat: 'proof', sev: 'medium', title: 'Proof has no specific numbers',
    check: (c) => (NUMBER_PROOF.test(c.doc.text) ? null
      : { detail: 'No concrete figures like "1,200+ students", "4.8/5 from 300 reviews" or "38% faster". Specific beats vague.' }) },
  { id: 'PL-P03', cat: 'proof', sev: 'low', title: 'No third-party validation',
    check: (c) => {
      const logos = c.doc.images.filter((i) => /logo|client|partner|brand/i.test(`${i.alt || ''} ${i.src} ${i.cls}`)).length;
      return LOGO_PROOF.test(c.doc.text) || logos >= 4 ? null
        : { detail: 'No "trusted by" logos, press mentions, partners or certifications detected.' };
    } },
  { id: 'PL-P04', cat: 'proof', sev: 'low', title: 'No proof near the top',
    check: (c) => {
      if (!PROOF.test(c.doc.text)) return null;
      const early = c.doc.text.slice(0, c.fold * 2);
      return PROOF.test(early) || NUMBER_PROOF.test(early) ? null
        : { detail: 'Proof exists but only deep in the page. Pull one short proof point (rating, customer count) up near the CTA.' };
    } },

  // Trust & risk
  { id: 'PL-T01', cat: 'trust', sev: 'medium', title: 'No risk reversal',
    check: (c) => (RISK.test(c.doc.text) ? null
      : { detail: 'No guarantee, free trial, "no credit card", refund or free consultation. Lower the cost of saying yes.' }) },
  { id: 'PL-T02', cat: 'trust', sev: 'medium', title: 'No direct contact path',
    check: (c) => {
      const has = c.doc.links.some((l) => CONTACT.test(l.href)) || /\b(contact|call us|whatsapp|email us)\b/i.test(c.doc.text)
        || /\+?\d[\d\s()-]{7,}\d/.test(c.doc.text);
      return has ? null : { detail: 'No phone, email, WhatsApp or contact link. Visitors want to know a human is reachable.' };
    } },
  { id: 'PL-T03', cat: 'trust', sev: 'low', title: 'No privacy policy link',
    check: (c) => (c.doc.links.some((l) => /privacy/i.test(`${l.href} ${l.text}`)) ? null
      : { detail: 'No privacy link found. Required for most ad platforms and expected next to any form.' }) },
  { id: 'PL-T04', cat: 'trust', sev: 'high', title: 'Page is served over HTTP',
    check: (c) => (/^http:\/\//i.test(c.opts.url || '') ? { detail: 'Browsers mark HTTP pages "Not secure". Serve over HTTPS.' } : null) },
  { id: 'PL-T05', cat: 'trust', sev: 'medium', title: 'Mixed content on an HTTPS page',
    check: (c) => {
      if (!/^https:/i.test(c.opts.url || '')) return null;
      const bad = c.doc.images.map((i) => i.src).concat(c.doc.scripts.map((s) => s.src), c.doc.stylesheets.map((s) => s.href))
        .filter((u) => /^http:\/\//i.test(u));
      return bad.length ? { detail: `${plural(bad.length, 'asset')} loaded over HTTP, e.g. ${bad[0]}. Can trigger security warnings.` } : null;
    } },

  // Forms
  { id: 'PL-F01', cat: 'form', sev: 'medium', title: 'Form asks for too much',
    check: (c) => {
      const big = c.doc.forms.filter((f) => f.fields.length > 5).sort((a, b) => b.fields.length - a.fields.length)[0];
      if (!big) return null;
      return { sev: big.fields.length > 8 ? 'high' : 'medium',
        detail: `A form has ${big.fields.length} visible fields. Every extra field costs completions; ask only what the first call needs.` };
    } },
  { id: 'PL-F02', cat: 'form', sev: 'medium', title: 'Form fields without real labels',
    check: (c) => {
      const bad = c.doc.forms.flatMap((f) => f.fields).filter((f) => !f.labelled);
      return bad.length ? { detail: `${plural(bad.length, 'field')} rely on placeholder text only (${bad.slice(0, 4).map((f) => f.name || f.placeholder || f.type).join(', ')}). Placeholders vanish on typing and fail screen readers.` } : null;
    } },
  { id: 'PL-F03', cat: 'form', sev: 'medium', title: 'Generic form submit button',
    check: (c) => {
      const weak = c.doc.forms.flatMap((f) => f.submits).filter((s) => /^(submit|send|send message|go|ok|enter|)$/i.test(s.trim()));
      return weak.length ? { detail: `Submit reads ${quote(weak[0] || 'Submit', 30)}. Say what happens next ("Book my free class").` } : null;
    } },
  { id: 'PL-F04', cat: 'form', sev: 'low', title: 'Phone number is required',
    check: (c) => {
      const req = c.doc.forms.flatMap((f) => f.fields).some((f) => f.required && (f.type === 'tel' || /phone|mobile|tel/i.test(`${f.name} ${f.placeholder}`)));
      return req ? { detail: 'A required phone field is one of the biggest form drop-off points. Make it optional unless you call every lead.' } : null;
    } },
  { id: 'PL-F05', cat: 'form', sev: 'low', title: 'Wrong input types for mobile keyboards',
    check: (c) => {
      const bad = c.doc.forms.flatMap((f) => f.fields).filter((f) =>
        (/email/i.test(`${f.name} ${f.placeholder}`) && f.type === 'text') || (/phone|mobile|tel\b/i.test(`${f.name} ${f.placeholder}`) && f.type === 'text'));
      return bad.length ? { detail: `${plural(bad.length, 'field')} (${bad.map((f) => f.name || f.placeholder).slice(0, 3).join(', ')}) use type="text". Use type="email" / type="tel" with autocomplete.` } : null;
    } },
  { id: 'PL-F06', cat: 'form', sev: 'low', title: 'Visible CAPTCHA on the form',
    check: (c) => (c.doc.forms.some((f) => f.captcha) ? { detail: 'A visible CAPTCHA adds friction. Prefer invisible checks or a honeypot field.' } : null) },

  // Copy
  { id: 'PL-W01', cat: 'copy', sev: 'medium', title: 'Copy talks about "we" more than "you"',
    check: (c) => {
      const ws = words(c.doc.text);
      const you = ws.filter((w) => /^(you|your|yours|you're|you’re|yourself)$/.test(w)).length;
      const we = ws.filter((w) => /^(we|our|ours|us|we're|we’re|ourselves)$/.test(w)).length;
      return we >= 5 && we > you ? { detail: `"we/our/us" appears ${we} times vs "you/your" ${you} times. Rewrite around the visitor's problem.` } : null;
    } },
  { id: 'PL-W02', cat: 'copy', sev: 'low', title: 'Copy is hard to read',
    check: (c) => {
      const body = c.doc.paragraphs.map((p) => p.text).join('. ');
      const score = flesch(body);
      return score !== null && score < 45 ? { detail: `Flesch reading ease ${score}. Aim for 60+: shorter sentences, plainer words.` } : null;
    } },
  { id: 'PL-W03', cat: 'copy', sev: 'low', title: 'Page is too thin to persuade',
    check: (c) => (c.wordCount < 120 ? { detail: `Only ${c.wordCount} words. Not enough to cover the offer, proof and objections.` } : null) },
  { id: 'PL-W04', cat: 'copy', sev: 'low', title: 'Walls of text',
    check: (c) => {
      const walls = c.doc.paragraphs.filter((p) => p.tag === 'p' && words(p.text).length > 90);
      return walls.length ? { detail: `${plural(walls.length, 'paragraph')} over 90 words. Break into short lines and bullets; people scan.` } : null;
    } },

  // Focus & leaks
  { id: 'PL-L01', cat: 'focus', sev: 'medium', title: 'Navigation leaks visitors',
    check: (c) => (c.doc.navUnique > 7 ? { detail: `${c.doc.navUnique} unique navigation destinations. Fine for a homepage; on a campaign page strip the nav to logo + one CTA.` } : null) },
  { id: 'PL-L02', cat: 'focus', sev: 'low', title: 'Exit links above the fold',
    check: (c) => {
      const social = /(^|\.)(facebook|instagram|twitter|x|linkedin|youtube|tiktok|pinterest|snapchat|threads)\.(com|net)$/;
      const early = c.external.filter((l) => l.offset <= c.fold && !CONTACT.test(l.href) && !l.inNav
        && (c.pageSite || social.test(hostOf(l.href))));
      return early.length >= 2 ? { detail: `${plural(early.length, 'external link')} near the top (${[...new Set(early.map((l) => hostOf(l.href)))].slice(0, 4).join(', ')}). Move social icons to the footer.` } : null;
    } },
  { id: 'PL-L03', cat: 'focus', sev: 'medium', title: 'Autoplaying video with sound',
    check: (c) => {
      const loud = c.doc.videos.some((v) => v.autoplay && !v.muted) || c.doc.iframes.some((f) => /autoplay=1/.test(f.src) && !/mute=1/.test(f.src));
      return loud ? { detail: 'Video autoplays unmuted. Visitors bounce or mute the tab. Autoplay muted or click-to-play.' } : null;
    } },
  { id: 'PL-L04', cat: 'focus', sev: 'low', title: 'Popup tool detected',
    check: (c) => {
      const m = c.scriptsText.match(POPUPS);
      return m ? { detail: `Popup script found (${m[0]}). Make sure it never fires before the visitor has read the hero, especially on mobile.` } : null;
    } },

  // Speed & mobile
  { id: 'PL-S01', cat: 'speed', sev: 'high', title: 'No mobile viewport tag',
    check: (c) => (c.doc.meta.viewport ? null : { detail: 'Missing <meta name="viewport">. The page renders as a shrunken desktop site on phones.' }) },
  { id: 'PL-S02', cat: 'speed', sev: 'medium', title: 'Render-blocking scripts in <head>',
    check: (c) => {
      const blocking = c.doc.scripts.filter((s) => s.inHead && s.src && !s.async && !s.defer && s.type !== 'module');
      return blocking.length > 2 ? { detail: `${blocking.length} synchronous scripts in <head> delay first paint. Add defer or move them down.` } : null;
    } },
  { id: 'PL-S03', cat: 'speed', sev: 'medium', title: 'Heavy HTML document',
    check: (c) => (c.doc.bytes > 400_000 ? { detail: `HTML alone is ${Math.round(c.doc.bytes / 1024)} KB before images and scripts. Page builders bloat; trim unused widgets.` } : null) },
  { id: 'PL-S04', cat: 'speed', sev: 'low', title: 'Images without dimensions',
    check: (c) => {
      const n = c.doc.images.filter((i) => !i.width || !i.height).length;
      return n > 3 ? { detail: `${n} images lack width/height, which causes layout shift (CLS) while loading.` } : null;
    } },
  { id: 'PL-S05', cat: 'speed', sev: 'low', title: 'Below-fold images not lazy-loaded',
    check: (c) => {
      const n = c.doc.images.filter((i) => i.offset > c.fold && i.loading !== 'lazy' && !/lazy/i.test(i.cls)).length;
      return n > 5 ? { detail: `${n} below-fold images load eagerly. Add loading="lazy".` } : null;
    } },
  { id: 'PL-S06', cat: 'speed', sev: 'low', title: 'Hero image is lazy-loaded',
    check: (c) => {
      const first = c.doc.images.find((i) => i.offset <= c.fold && !/logo|icon/i.test(`${i.src} ${i.alt || ''} ${i.cls}`));
      return first && first.loading === 'lazy' ? { detail: 'The first large image has loading="lazy", which delays Largest Contentful Paint. Use fetchpriority="high" instead.' } : null;
    } },
  { id: 'PL-S07', cat: 'speed', sev: 'low', title: 'Too many third-party scripts',
    check: (c) => {
      const hosts = new Set(c.doc.scripts.map((s) => hostOf(s.src)).filter((h) => h && h !== c.pageHost));
      return [...hosts].filter((h) => siteOf(h) !== c.pageSite).length > 10 ? { detail: `Scripts from ${hosts.size} third-party domains. Each one costs load time and main-thread work.` } : null;
    } },
  { id: 'PL-S08', cat: 'speed', sev: 'low', title: 'Images missing alt text',
    check: (c) => {
      const n = c.doc.images.filter((i) => !i.hasAlt).length;
      return n > 0 ? { detail: `${plural(n, 'image')} without an alt attribute. Hurts accessibility and image search.` } : null;
    } },

  // Measurement
  { id: 'PL-M01', cat: 'track', sev: 'medium', title: 'No analytics detected',
    check: (c) => (ANALYTICS.test(c.scriptsText) ? null : { detail: 'No GA4, GTM, Plausible, Clarity or similar found. You cannot improve what you do not measure.' }) },
  { id: 'PL-M02', cat: 'track', sev: 'info', title: 'No ad platform pixel',
    check: (c) => (PIXELS.some(([, re]) => re.test(c.scriptsText)) ? null
      : { detail: 'No Meta, TikTok, LinkedIn or Google Ads tag. Fine for organic pages; required if you run paid traffic here.' }) },

  // Meta & sharing
  { id: 'PL-X01', cat: 'meta', sev: 'medium', title: 'Title tag missing or wrong length',
    check: (c) => {
      const t = c.doc.title;
      if (!t) return { detail: 'No <title>. It is the first thing shown in search results and browser tabs.' };
      if (t.length < 15 || t.length > 65) return { detail: `Title is ${t.length} characters (${quote(t, 60)}). Aim for 30 to 60.` };
      return null;
    } },
  { id: 'PL-X02', cat: 'meta', sev: 'low', title: 'Meta description missing or wrong length',
    check: (c) => {
      const d = c.doc.meta.description;
      if (!d) return { detail: 'No meta description. Search engines and AI previews will improvise one.' };
      if (d.length < 70 || d.length > 165) return { detail: `Meta description is ${d.length} characters. Aim for 120 to 160.` };
      return null;
    } },
  { id: 'PL-X03', cat: 'meta', sev: 'low', title: 'Missing social share tags',
    check: (c) => {
      const miss = ['og:title', 'og:description', 'og:image'].filter((k) => !c.doc.meta[k]);
      return miss.length ? { detail: `Missing ${miss.join(', ')}. Links shared on WhatsApp, LinkedIn and Slack will look broken.` } : null;
    } },
  { id: 'PL-X04', cat: 'meta', sev: 'low', title: 'No lang attribute',
    check: (c) => (c.doc.lang ? null : { detail: 'Add <html lang="..."> so browsers, translators and screen readers handle the page correctly.' }) },

  // Message match (only with --ad)
  { id: 'PL-A01', cat: 'match', sev: 'high', title: 'Ad and landing page do not match',
    applies: (c) => Boolean(c.opts.ad),
    check: (c) => {
      const stop = new Set('a an the and or for to of in on with your you our we is are be at by from this that it get now'.split(' '));
      const adWords = [...new Set(words(c.opts.ad).filter((w) => w.length > 2 && !stop.has(w)))];
      if (!adWords.length) return null;
      const hero = `${c.h1s.map((h) => h.text).join(' ')} ${c.foldText}`.toLowerCase();
      const hit = adWords.filter((w) => hero.includes(w.replace(/s$/, '')));
      const ratio = hit.length / adWords.length;
      if (ratio >= 0.5) return null;
      return { sev: ratio < 0.25 ? 'high' : 'medium',
        detail: `Only ${hit.length} of ${adWords.length} key ad terms appear in the hero (missing: ${adWords.filter((w) => !hit.includes(w)).slice(0, 8).join(', ')}). The click promise must be the first thing they read.` };
    } },
];

export function runRules(ctx, { ignore = [] } = {}) {
  const findings = [];
  const passed = [];
  for (const rule of RULES) {
    if (ignore.includes(rule.id)) continue;
    if (rule.applies && !rule.applies(ctx)) continue;
    if (rule.cat === 'form' && ctx.doc.forms.length === 0) continue;
    let res = null;
    try { res = rule.check(ctx); } catch (e) { res = null; }
    if (res) {
      const sev = res.sev || rule.sev;
      findings.push({ id: rule.id, category: rule.cat, severity: sev, points: POINTS[sev], title: rule.title, detail: res.detail });
    } else {
      passed.push(rule.id);
    }
  }
  return { findings, passed };
}
