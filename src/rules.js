// The pagelift rule set. Every rule is deterministic and explainable.
// Severity drives scoring: high = 8, medium = 4, low = 2, info = 0.
// Every rule carries a `fix`: the one-line instruction a marketer or developer acts on.

export const POINTS = { high: 8, medium: 4, low: 2, info: 0 };

export const CATEGORIES = {
  hero: 'Hero & clarity',
  cta: 'Calls to action',
  proof: 'Social proof',
  trust: 'Trust & risk',
  form: 'Forms',
  copy: 'Copy',
  focus: 'Focus & leaks',
  speed: 'Speed, mobile & a11y',
  track: 'Measurement',
  meta: 'Meta & sharing',
  match: 'Message match',
  render: 'Rendered mobile view',
};

export const BUZZWORDS = [
  'innovative', 'cutting-edge', 'next-generation', 'next-gen', 'world-class',
  'best-in-class', 'seamless', 'seamlessly', 'synergy', 'leverage', 'empower', 'empowering',
  'unlock', 'revolutionary', 'revolutionize', 'game-changing', 'game-changer', 'holistic',
  'robust', 'state-of-the-art', 'one-stop', 'unparalleled', 'unmatched', 'transformative',
  'elevate', 'streamline', 'disruptive', 'paradigm', 'top-notch', 'ultimate', 'end-to-end',
  'solutions', 'tailored', 'bespoke', 'leading provider', 'trusted partner', 'excellence',
];
const GENERIC_H1 = /^(welcome|home|hello|hi there|about( us)?|our (services|company|products)|services|products|untitled|homepage|landing page)\b/i;
export const WEAK_CTA = /^(submit|send|click( here)?|here|go|ok|more|read more|learn more|see more|continue|next|enter|details|info|discover|explore)$/i;
export const ACTION_START = /^(get|start|book|try|buy|shop|sign|join|register|download|request|claim|schedule|contact|talk|enrol+|subscribe|reserve|order|apply|call|whatsapp|chat|message|see|view|explore|discover|learn|watch|take|create|grab|build|begin|unlock|save|go|send|submit|continue|read|find|compare|choose|pick|reach|let'?s|speak|meet|visit|play|install|add|enquire|inquire|ask|secure|check|upgrade|activate|redeem|donate|hire|launch|sell|open an?)\b/i;
const NOISE = /(\bmenu\b|search|^\d+$|\bcart\b|^close|toggle|^show |^hide |cookie|^(yes|no)\b|accept|reject|decline|got it|dismiss|^skip|^previous|^next$|^back$|^×|^x$|language|^en$|^ar$|log ?in|sign ?in|^add .+ to (bag|basket|wish ?list|enquiry list|inquiry list|list|compare|favou?rites)|quick ?view)/i;
// Strong proof words only. Generic nouns ("students", "happy") are not proof on their own.
const PROOF = /\b(testimonials?|reviews?|reviewed|rated|ratings?|\d(\.\d)?\s?stars?|trusted by|loved by|used by|case stud(y|ies)|success stor(y|ies)|as seen (in|on)|featured in|award(s|ed)?|what (our )?(customers|clients|parents|students|people) say)\b/i;
const NUMBER_PROOF = /(\b\d[\d,.]{0,30}\s?(\+|k\+|m\+|%)|\b\d(\.\d)?\s?\/\s?5\b|\b\d(\.\d)?\s?(stars?|out of 5)\b|\b\d{2,15}[\d,]{0,30}\s+(happy |satisfied )?(customers|clients|students|users|reviews|companies|teams|businesses|families|members|projects|schools|parents|graduates))/i;
const LOGO_PROOF = /\b(trusted by|as seen (in|on)|featured in|our (clients|partners)|partnered with|backed by|in partnership with|accredited|certified by|official partner)\b/i;
const RISK = /\b(guarantee[d]?|money[- ]back|refund(s|able)?|free trial|no credit card|cancel any ?time|risk[- ]free|no commitment|no obligation|free (consultation|demo|class|session|quote|assessment|trial lesson|estimate|audit)|try (it )?(for )?free|\d+[- ]day (money[- ]back|guarantee|free trial|trial|refund|return))\b/i;
const ANALYTICS = /(googletagmanager\.com|google-analytics\.com|gtag\(|\bga\('(create|send)|plausible\.io|umami\.(is|js)|data-website-id|matomo|piwik|clarity\.ms|mc\.yandex|\bym\(\d|posthog|cdn\.segment\.(com|io)|analytics\.js|mixpanel|cdn\.amplitude\.com|amplitude\.getInstance|static\.hotjar\.com|heapanalytics|heap\.load|usefathom|scripts\.simpleanalyticscdn|_vercel\/insights|cloudflareinsights|static\.cloudflareinsights)/i;
const PIXELS = [
  ['Meta Pixel', /(connect\.facebook\.net|fbq\(|fbq-noscript)/i],
  ['TikTok Pixel', /(analytics\.tiktok\.com|\bttq\.)/i],
  ['LinkedIn Insight', /(snap\.licdn\.com|_linkedin_partner_id)/i],
  ['Google Ads', /(AW-\d{6,}|googleadservices\.com)/i],
  ['Snap Pixel', /(sc-static\.net|snaptr\()/i],
  ['X Pixel', /(static\.ads-twitter\.com|twq\()/i],
];
const POPUPS = /(optinmonster|sumo\.com|popupmaker|popup-maker|hellobar|privy\.com|elementor-popup|klaviyo.*popup|wisepops|poptin|convertful|getsitecontrol)/i;
const CONTACT = /^(tel:|mailto:|https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|m\.me|t\.me))/i;
const RTL_LANGS = /^(ar|he|fa|ur|ps|yi|ku|dv)\b/i;

// Unicode-aware tokenizer so Arabic, Hindi and other scripts count as words.
const words = (s) => (s.toLowerCase().match(/[\p{L}\p{N}'’]+/gu) || []);
const latinWords = (s) => (s.toLowerCase().match(/[a-z0-9'’]+/g) || []);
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
  const ws = latinWords(text).filter((w) => /[a-z]/.test(w));
  if (ws.length < 30) return null;
  const syl = ws.reduce((a, w) => a + syllables(w), 0);
  return Math.round(206.835 - 1.015 * (ws.length / sentences) - 84.6 * (syl / ws.length));
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

// Rough registrable domain: shop.example.co.uk -> example.co.uk
export function siteOf(host) {
  const p = host.split('.');
  if (p.length <= 2) return host;
  const sld = p[p.length - 2];
  const take = p[p.length - 1].length === 2 && /^(co|com|org|net|gov|ac|edu|ne|or)$/.test(sld) ? 3 : 2;
  return p.slice(-take).join('.');
}

export function isCtaLabel(text) {
  const t = text.trim();
  return Boolean(t) && !NOISE.test(t) && (WEAK_CTA.test(t) || (ACTION_START.test(t) && words(t).length <= 10));
}

export function buildContext(doc, opts = {}) {
  const textLength = doc.textLength || doc.text.length;
  const fold = opts.fold || Math.min(1200, Math.max(600, Math.round(textLength * 0.15)));
  const pageHost = hostOf(opts.url || doc.canonical || doc.meta['og:url'] || '');
  const pageSite = siteOf(pageHost);
  // A CTA is a form submit, or a visible button / action link whose label starts
  // with an action verb (or is a known weak label). Menu toggles, cookie banners,
  // cart icons, footer links and card titles are not CTAs.
  const candidates = doc.buttons
    .concat(doc.links.filter((l) => !doc.buttons.some((b) => b.kind === 'link' && b.offset === l.offset)))
    .filter((b) => b.text && !b.toggle && !b.inFooter && !b.hidden)
    .filter((b) => (b.submit && !NOISE.test(b.text.trim())) || isCtaLabel(b.text));
  const seen = new Set();
  const ctas = candidates
    .filter((b) => { const k = `${b.offset}|${b.text}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.offset - b.offset);
  const h1all = doc.headings.filter((h) => h.level === 1 && h.text);
  const h1s = h1all.filter((h, i) => h1all.findIndex((x) => x.text === h.text) === i);
  const scriptsText = doc.scripts.map((s) => `${s.src} ${s.inline}`).join('\n');
  const external = doc.links.filter((l) => /^https?:/i.test(l.href) && hostOf(l.href) && (!pageSite || siteOf(hostOf(l.href)) !== pageSite));
  const visibleForms = doc.forms.filter((f) => !f.hidden);
  return {
    doc, opts, fold, pageHost, pageSite,
    foldText: doc.text.slice(0, fold),
    ctas, h1s, scriptsText, external,
    forms: visibleForms.length ? visibleForms : doc.forms,
    wordCount: words(doc.text).length,
    latin: latinWords(doc.text).length >= words(doc.text).length * 0.6,
    now: opts.now ? new Date(opts.now) : new Date(),
    render: opts.render || null,
  };
}

const fields = (c) => c.forms.flatMap((f) => f.fields);

export const RULES = [
  // Hero & clarity
  { id: 'PL-H01', cat: 'hero', sev: 'high', title: 'Page has no H1 headline',
    fix: 'Add one <h1> that states the outcome the visitor gets: "[Result] for [who], [without pain]".',
    check: (c) => (c.h1s.length === 0 ? { detail: 'No visible <h1> found. Visitors and search engines need one clear headline that says what this is.' } : null) },
  { id: 'PL-H02', cat: 'hero', sev: 'medium', title: 'More than one H1 competes for attention',
    fix: 'Keep the hero headline as the only H1 and demote the others to H2.',
    check: (c) => (c.h1s.length > 1 ? { detail: `${c.h1s.length} different H1s found: ${c.h1s.slice(0, 3).map((h) => quote(h.text, 40)).join(', ')}.` } : null) },
  { id: 'PL-H03', cat: 'hero', sev: 'medium', title: 'Headline length is off',
    fix: 'Aim for 4 to 12 words. Move supporting detail into the subheadline.',
    check: (c) => {
      const h = c.h1s[0]; if (!h) return null;
      const n = words(h.text).length;
      if (n < 3) return { detail: `H1 ${quote(h.text)} has ${plural(n, 'word')}. Too short to carry an offer.` };
      if (n > 16) return { detail: `H1 has ${n} words. Over 16 words reads as a paragraph.` };
      return null;
    } },
  { id: 'PL-H04', cat: 'hero', sev: 'high', title: 'Headline is generic',
    fix: 'Replace page labels and buzzwords with a concrete outcome: what they get, for whom, how fast.',
    check: (c) => {
      const h = c.h1s[0]; if (!h) return null;
      if (GENERIC_H1.test(h.text)) return { detail: `H1 ${quote(h.text)} names the page, not the value.` };
      const t = h.text.toLowerCase().replace(/\s+/g, '-');
      const hits = BUZZWORDS.filter((b) => t.includes(b.replace(/\s/g, '-')));
      if (hits.length >= 2) return { detail: `H1 leans on vague words (${hits.join(', ')}).` };
      return null;
    } },
  { id: 'PL-H05', cat: 'hero', sev: 'medium', title: 'Above-the-fold copy is full of buzzwords',
    fix: 'Swap each buzzword for the specific thing it stands for. "Innovative solutions" becomes what the product does.',
    check: (c) => {
      const t = c.foldText.toLowerCase();
      const hits = BUZZWORDS.filter((b) => new RegExp(`\\b${b.replace(/[-\s]/g, '[-\\s]')}\\b`).test(t));
      return hits.length >= 3 ? { detail: `Fold copy uses ${hits.length} vague terms: ${hits.slice(0, 6).join(', ')}.` } : null;
    } },
  { id: 'PL-H06', cat: 'hero', sev: 'medium', title: 'No supporting subheadline under the H1',
    fix: 'Add one 12 to 25 word sentence under the H1: who it is for and how it works.',
    check: (c) => {
      const h = c.h1s[0]; if (!h) return null;
      const near = c.doc.paragraphs.concat(c.doc.headings.filter((x) => x.level > 1))
        .some((p) => p.offset > h.offset && p.offset - h.offset < 400 && words(p.text).length >= 6);
      if (near) return null;
      // Fallback for builders that put the subhead in a <div>: look at the copy right after the H1.
      const at = c.doc.text.indexOf(h.text);
      if (at !== -1) {
        let after = c.doc.text.slice(at + h.text.length, at + h.text.length + 300);
        for (const cta of c.ctas) after = after.replace(cta.text, ' | ');
        if (after.split('|').some((part) => words(part).length >= 8)) return null;
      }
      return { detail: 'Nothing of substance follows the headline.' };
    } },
  { id: 'PL-H07', cat: 'hero', sev: 'low', title: 'H1 sits below the fold',
    fix: 'Move announcement bars, sliders and intro text below the headline.',
    check: (c) => {
      const h = c.h1s[0];
      return h && h.offset > c.fold ? { detail: `The H1 appears after about ${h.offset} characters of other copy.` } : null;
    } },

  // Calls to action
  { id: 'PL-C01', cat: 'cta', sev: 'high', title: 'No call to action found',
    fix: 'Add a button with a verb + benefit label ("Book my free class") that leads to the conversion.',
    check: (c) => (c.ctas.length === 0 ? { detail: 'No button or action link detected.' } : null) },
  { id: 'PL-C02', cat: 'cta', sev: 'high', title: 'No call to action above the fold',
    fix: 'Put the primary CTA directly under the subheadline.',
    check: (c) => (c.ctas.length && !c.ctas.some((x) => x.offset <= c.fold)
      ? { detail: `First CTA ${quote(c.ctas[0].text, 40)} appears after about ${c.ctas[0].offset} characters.` } : null) },
  { id: 'PL-C03', cat: 'cta', sev: 'medium', title: 'Weak CTA labels',
    fix: 'Say what they get: "Get my free quote", "Book my free class", "See pricing".',
    check: (c) => {
      const weak = [...new Set(c.ctas.filter((x) => WEAK_CTA.test(x.text.trim())).map((x) => x.text.trim()))];
      return weak.length ? { detail: `Labels that say nothing about the outcome: ${weak.map((w) => quote(w, 30)).join(', ')}.` } : null;
    } },
  { id: 'PL-C04', cat: 'cta', sev: 'medium', title: 'Too many competing actions',
    fix: 'Pick one primary action and repeat it. Demote the rest to text links or remove them.',
    check: (c) => {
      const labels = [...new Set(c.ctas.filter((x) => !x.inNav).map((x) => x.text.toLowerCase().trim()))];
      return labels.length > 6 ? { detail: `${labels.length} different CTA labels (${labels.slice(0, 5).map((l) => quote(l, 25)).join(', ')}, ...).` } : null;
    } },
  { id: 'PL-C05', cat: 'cta', sev: 'low', title: 'Long page with a single CTA',
    fix: 'Repeat the primary CTA after the proof section and at the end of the page.',
    check: (c) => (c.wordCount > 700 && c.ctas.filter((x) => !x.inNav).length === 1
      ? { detail: `${c.wordCount} words and only one CTA.` } : null) },
  { id: 'PL-C06', cat: 'cta', sev: 'low', title: 'CTA labels are too long',
    fix: 'Trim to 2 to 5 words. Put reassurance ("No payment needed") on a line under the button.',
    check: (c) => {
      const long = c.ctas.filter((x) => !x.inNav && words(x.text).length > 6);
      return long.length ? { detail: `${plural(long.length, 'CTA')} over 6 words, e.g. ${quote(long[0].text, 50)}.` } : null;
    } },
  { id: 'PL-C07', cat: 'cta', sev: 'low', title: 'CTA buttons that go nowhere without JavaScript',
    fix: 'Point every button at a real URL or #section anchor so it works before scripts load and for crawlers.',
    check: (c) => {
      const dead = c.ctas.filter((x) => x.kind === 'link' && x.js);
      return dead.length ? { detail: `${plural(dead.length, 'button-styled link')} with href "#" or javascript:, e.g. ${quote(dead[0].text, 40)}.` } : null;
    } },
  { id: 'PL-C08', cat: 'cta', sev: 'low', title: 'CTA opens a new tab',
    fix: 'Open on-site CTAs in the same tab. New tabs break the back button and confuse mobile users.',
    check: (c) => {
      const onSite = (h) => (h.startsWith('//') ? siteOf(hostOf(`https:${h}`)) === c.pageSite : !/^[a-z][a-z0-9+.-]*:/i.test(h))
        || (c.pageSite && siteOf(hostOf(h)) === c.pageSite);
      const nt = c.ctas.filter((x) => x.target === '_blank' && x.href && onSite(x.href));
      return nt.length ? { detail: `${plural(nt.length, 'on-site CTA')} use target="_blank", e.g. ${quote(nt[0].text, 40)}.` } : null;
    } },
  { id: 'PL-C09', cat: 'cta', sev: 'low', title: 'WhatsApp link has no prefilled message',
    fix: 'Add ?text= to wa.me links ("Hi, I saw your page about...") so chats start faster and you can tell which page sent them.',
    check: (c) => {
      const wa = c.doc.links.filter((l) => /^https?:\/\/(wa\.me\/|api\.whatsapp\.com\/send)/i.test(l.href));
      const bare = wa.filter((l) => !/[?&]text=/i.test(l.href));
      return bare.length ? { detail: `${plural(bare.length, 'WhatsApp link')} without ?text=.` } : null;
    } },

  // Social proof
  { id: 'PL-P01', cat: 'proof', sev: 'high', title: 'No social proof',
    fix: 'Add 2 to 3 real, attributed testimonials and a rating or customer count. Never invent them.',
    check: (c) => {
      const has = PROOF.test(c.doc.text) || NUMBER_PROOF.test(c.doc.text) || c.doc.blockquotes.length > 0
        || c.doc.jsonLd.some((j) => /Review|AggregateRating/.test(JSON.stringify(j)));
      return has ? null : { detail: 'No testimonials, reviews, ratings, case studies or customer numbers.' };
    } },
  { id: 'PL-P02', cat: 'proof', sev: 'medium', title: 'Proof has no specific numbers',
    fix: 'Quantify with real figures: customers served, rating with review count, results achieved.',
    check: (c) => (NUMBER_PROOF.test(c.doc.text) ? null
      : { detail: 'No concrete figures like "1,200+ students", "4.8/5 from 300 reviews" or "38% faster".' }) },
  { id: 'PL-P03', cat: 'proof', sev: 'low', title: 'No third-party validation',
    fix: 'Add a "trusted by" logo strip, press mentions, partners or certifications under the hero.',
    check: (c) => {
      const logos = c.doc.images.filter((i) => /logo|client|partner|brand/i.test(`${i.alt || ''} ${i.src} ${i.cls}`) && !i.inNav).length;
      return LOGO_PROOF.test(c.doc.text) || logos >= 4 ? null
        : { detail: 'No logos, press mentions, partners or certifications detected.' };
    } },
  { id: 'PL-P04', cat: 'proof', sev: 'low', title: 'No proof near the top',
    fix: 'Pull one short proof line (rating, customer count) up next to the hero CTA.',
    check: (c) => {
      if (!PROOF.test(c.doc.text) && !NUMBER_PROOF.test(c.doc.text)) return null;
      const early = c.doc.text.slice(0, c.fold * 2);
      return PROOF.test(early) || NUMBER_PROOF.test(early) ? null : { detail: 'Proof exists but only deep in the page.' };
    } },

  // Trust & risk
  { id: 'PL-T01', cat: 'trust', sev: 'medium', title: 'No risk reversal',
    fix: 'Add one line under the CTA that removes risk: guarantee, free trial, "no payment needed", free consultation.',
    check: (c) => (RISK.test(c.doc.text) ? null : { detail: 'No guarantee, free trial, refund, "no credit card" or free consultation.' }) },
  { id: 'PL-T02', cat: 'trust', sev: 'medium', title: 'No direct contact path',
    fix: 'Add a WhatsApp, phone or email link near the form.',
    check: (c) => {
      const has = c.doc.links.some((l) => CONTACT.test(l.href)) || /\b(contact us|call us|whatsapp|email us)\b/i.test(c.doc.text)
        || /(\+\d{1,3}[\s-]?|\b0)\d{1,3}[\s-]?\d{3}[\s-]?\d{3,4}\b/.test(c.doc.text);
      return has ? null : { detail: 'No phone, email, WhatsApp or contact link.' };
    } },
  { id: 'PL-T03', cat: 'trust', sev: 'low', title: 'No privacy policy link',
    fix: 'Link a privacy policy in the footer and under every form. Ad platforms require it for lead forms.',
    check: (c) => (c.doc.links.some((l) => /privacy|datenschutz|confidentialit|خصوصية/i.test(`${l.href} ${l.text}`)) ? null
      : { detail: 'No privacy link found.' }) },
  { id: 'PL-T04', cat: 'trust', sev: 'high', title: 'Page is served over HTTP',
    fix: 'Install SSL and force an HTTPS redirect.',
    check: (c) => (/^http:\/\//i.test(c.opts.url || '') ? { detail: 'Browsers mark HTTP pages "Not secure".' } : null) },
  { id: 'PL-T05', cat: 'trust', sev: 'medium', title: 'Mixed content on an HTTPS page',
    fix: 'Load every image, script and stylesheet over https.',
    check: (c) => {
      if (!/^https:/i.test(c.opts.url || '')) return null;
      const bad = c.doc.images.map((i) => i.src).concat(c.doc.scripts.map((s) => s.src), c.doc.stylesheets.map((s) => s.href))
        .filter((u) => /^http:\/\//i.test(u));
      return bad.length ? { detail: `${plural(bad.length, 'asset')} loaded over HTTP, e.g. ${bad[0]}.` } : null;
    } },
  { id: 'PL-T06', cat: 'trust', sev: 'high', title: 'Page returns an error status',
    fix: 'Fix the URL or server so it returns 200. Ads and links pointing here are wasted.',
    check: (c) => (c.opts.status >= 400 ? { detail: `The server answered HTTP ${c.opts.status}.` } : null) },
  { id: 'PL-T07', cat: 'trust', sev: 'low', title: 'URL redirects before loading',
    fix: 'Link ads and campaigns straight to the final URL. Each redirect adds delay and can strip UTM tags.',
    check: (c) => (c.opts.redirected && c.opts.finalUrl && c.opts.requestUrl
      && c.opts.finalUrl.replace(/\/$/, '') !== c.opts.requestUrl.replace(/\/$/, '')
      ? { detail: `${c.opts.requestUrl} redirects to ${c.opts.finalUrl}.` } : null) },
  { id: 'PL-T08', cat: 'trust', sev: 'low', title: 'Copyright year is out of date',
    fix: 'Update the footer year (or render it dynamically). A stale year makes the business look inactive.',
    check: (c) => {
      const years = [...c.doc.text.matchAll(/(?:©|\(c\)|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi)].map((m) => Number(m[1]));
      if (!years.length) return null;
      const y = Math.max(...years);
      return y < c.now.getFullYear() - 1 ? { detail: `Footer says © ${y}.` } : null;
    } },

  // Forms (only run when the page has a form)
  { id: 'PL-F01', cat: 'form', sev: 'medium', title: 'Form asks for too much',
    fix: 'Keep only what the first contact needs (usually name + email or phone). Collect the rest later.',
    check: (c) => {
      const big = c.forms.filter((f) => f.fields.length > 5).sort((a, b) => b.fields.length - a.fields.length)[0];
      if (!big) return null;
      return { sev: big.fields.length > 8 ? 'high' : 'medium', detail: `A form has ${big.fields.length} visible fields.` };
    } },
  { id: 'PL-F02', cat: 'form', sev: 'medium', title: 'Form fields without real labels',
    fix: 'Give every field a visible <label>. Placeholders vanish on typing and fail screen readers.',
    check: (c) => {
      const bad = fields(c).filter((f) => !f.labelled);
      return bad.length ? { detail: `${plural(bad.length, 'field')} rely on placeholder text only (${bad.slice(0, 4).map((f) => f.name || f.placeholder || f.type).join(', ')}).` } : null;
    } },
  { id: 'PL-F03', cat: 'form', sev: 'medium', title: 'Generic form submit button',
    fix: 'Label the submit with what happens next: "Book my free class", "Get the price list".',
    check: (c) => {
      const weak = c.forms.flatMap((f) => f.submits).filter((s) => /^(submit|send|send message|go|ok|enter|)$/i.test(s.trim()));
      return weak.length ? { detail: `Submit reads ${quote(weak[0] || 'Submit', 30)}.` } : null;
    } },
  { id: 'PL-F04', cat: 'form', sev: 'low', title: 'Phone number is required',
    fix: 'Make phone optional unless sales calls every lead, and say why you ask.',
    check: (c) => (fields(c).some((f) => f.required && (f.type === 'tel' || /phone|mobile|\btel\b/i.test(`${f.name} ${f.placeholder}`)))
      ? { detail: 'A required phone field is one of the biggest form drop-off points.' } : null) },
  { id: 'PL-F05', cat: 'form', sev: 'low', title: 'Wrong input types for mobile keyboards',
    fix: 'Use type="email" and type="tel" so phones show the right keyboard.',
    check: (c) => {
      const bad = fields(c).filter((f) => f.type === 'text' && /email|phone|mobile|\btel\b/i.test(`${f.name} ${f.placeholder}`));
      return bad.length ? { detail: `${plural(bad.length, 'field')} (${bad.map((f) => f.name || f.placeholder).slice(0, 3).join(', ')}) use type="text".` } : null;
    } },
  { id: 'PL-F06', cat: 'form', sev: 'low', title: 'Visible CAPTCHA on the form',
    fix: 'Use invisible reCAPTCHA, Cloudflare Turnstile or a honeypot field.',
    check: (c) => (c.forms.some((f) => f.captcha) ? { detail: 'A visible CAPTCHA widget adds friction.' } : null) },
  { id: 'PL-F07', cat: 'form', sev: 'low', title: 'Form fields block autofill',
    fix: 'Add autocomplete="name", "email" and "tel" so browsers fill the form in one tap.',
    check: (c) => {
      const miss = fields(c).filter((f) => !f.autocomplete && /name|email|phone|mobile|\btel\b/i.test(`${f.name} ${f.type} ${f.placeholder}`));
      return miss.length >= 2 ? { detail: `${plural(miss.length, 'contact field')} without an autocomplete attribute.` } : null;
    } },

  // Copy
  { id: 'PL-W01', cat: 'copy', sev: 'medium', title: 'Copy talks about "we" more than "you"',
    fix: 'Rewrite sentences from the visitor\'s side: their problem, their result.',
    check: (c) => {
      const raw = c.doc.text.match(/[A-Za-z'’]+/g) || [];
      const you = raw.filter((w) => /^(you|your|yours|you're|you’re|yourself)$/i.test(w)).length;
      const we = raw.filter((w) => /^(we|our|ours|we're|we’re|ourselves)$/i.test(w) || w === 'us' || w === 'Us').length;
      return we >= 5 && we > you ? { detail: `"we/our/us" appears ${we} times vs "you/your" ${you} times.` } : null;
    } },
  { id: 'PL-W02', cat: 'copy', sev: 'low', title: 'Copy is hard to read',
    fix: 'Shorter sentences, everyday words, one idea per line. Aim for a Flesch score of 60+.',
    check: (c) => {
      if (!c.latin) return null;
      const score = flesch(c.doc.paragraphs.map((p) => p.text).join('. '));
      return score !== null && score < 45 ? { detail: `Flesch reading ease ${score}.` } : null;
    } },
  { id: 'PL-W03', cat: 'copy', sev: 'low', title: 'Page is too thin to persuade',
    fix: 'Cover the offer, how it works, proof, objections and the CTA.',
    check: (c) => (c.wordCount < 120 ? { detail: `Only ${c.wordCount} words of visible copy.` } : null) },
  { id: 'PL-W04', cat: 'copy', sev: 'low', title: 'Walls of text',
    fix: 'Break long paragraphs into short lines and bullets. People scan.',
    check: (c) => {
      const walls = c.doc.paragraphs.filter((p) => p.tag === 'p' && words(p.text).length > 90);
      return walls.length ? { detail: `${plural(walls.length, 'paragraph')} over 90 words.` } : null;
    } },
  { id: 'PL-W05', cat: 'copy', sev: 'low', title: 'Exclamation overload',
    fix: 'Keep at most one or two exclamation marks. Let specifics create the excitement.',
    check: (c) => {
      const n = (c.doc.text.match(/!/g) || []).length;
      return n > 6 ? { detail: `${n} exclamation marks in the copy.` } : null;
    } },

  // Focus & leaks
  { id: 'PL-L01', cat: 'focus', sev: 'medium', title: 'Navigation leaks visitors',
    fix: 'On campaign pages strip the nav to logo + one CTA. Homepages can ignore this rule.',
    check: (c) => (c.doc.navUnique > 7 ? { detail: `${c.doc.navUnique} unique navigation destinations.` } : null) },
  { id: 'PL-L02', cat: 'focus', sev: 'low', title: 'Exit links above the fold',
    fix: 'Move social icons and partner links to the footer.',
    check: (c) => {
      const social = /(^|\.)(facebook|instagram|twitter|x|linkedin|youtube|tiktok|pinterest|snapchat|threads)\.(com|net)$/;
      const early = c.external.filter((l) => l.offset <= c.fold && !CONTACT.test(l.href) && !l.inNav
        && (c.pageSite || social.test(hostOf(l.href))));
      return early.length >= 2 ? { detail: `${plural(early.length, 'external link')} near the top (${[...new Set(early.map((l) => hostOf(l.href)))].slice(0, 4).join(', ')}).` } : null;
    } },
  { id: 'PL-L03', cat: 'focus', sev: 'medium', title: 'Autoplaying video with sound',
    fix: 'Autoplay muted with captions, or use click-to-play.',
    check: (c) => {
      const loud = c.doc.videos.some((v) => v.autoplay && !v.muted) || c.doc.iframes.some((f) => /autoplay=1/.test(f.src) && !/mute=1/.test(f.src));
      return loud ? { detail: 'Video autoplays unmuted.' } : null;
    } },
  { id: 'PL-L04', cat: 'focus', sev: 'low', title: 'Popup tool detected',
    fix: 'Delay popups until scroll depth or exit intent; never fire on first paint on mobile.',
    check: (c) => {
      const m = c.scriptsText.match(POPUPS);
      return m ? { detail: `Popup script found (${m[0]}).` } : null;
    } },

  // Speed, mobile & accessibility
  { id: 'PL-S01', cat: 'speed', sev: 'high', title: 'No mobile viewport tag',
    fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.',
    check: (c) => (c.doc.meta.viewport ? null : { detail: 'The page renders as a shrunken desktop site on phones.' }) },
  { id: 'PL-S02', cat: 'speed', sev: 'medium', title: 'Render-blocking scripts in <head>',
    fix: 'Add defer (or async for independent tags) to scripts in <head>.',
    check: (c) => {
      const blocking = c.doc.scripts.filter((s) => s.inHead && s.src && !s.async && !s.defer && s.type !== 'module');
      return blocking.length > 2 ? { detail: `${blocking.length} synchronous scripts in <head> delay first paint.` } : null;
    } },
  { id: 'PL-S03', cat: 'speed', sev: 'medium', title: 'Heavy HTML document',
    fix: 'Remove unused page-builder widgets, inline SVG sprites and duplicated mobile sections.',
    check: (c) => (c.doc.bytes > 400_000 ? { detail: `HTML alone is ${Math.round(c.doc.bytes / 1024)} KB before images and scripts.` } : null) },
  { id: 'PL-S04', cat: 'speed', sev: 'low', title: 'Images without dimensions',
    fix: 'Set width and height on every <img> to stop layout shift (CLS).',
    check: (c) => {
      const n = c.doc.images.filter((i) => (!i.width || !i.height) && !/^data:/.test(i.src) && !i.hidden).length;
      return n > 3 ? { detail: `${n} images lack width/height.` } : null;
    } },
  { id: 'PL-S05', cat: 'speed', sev: 'low', title: 'Below-fold images not lazy-loaded',
    fix: 'Add loading="lazy" to images below the first screen.',
    check: (c) => {
      const n = c.doc.images.filter((i) => i.offset > c.fold && i.loading !== 'lazy' && !/lazy/i.test(i.cls)).length;
      return n > 5 ? { detail: `${n} below-fold images load eagerly.` } : null;
    } },
  { id: 'PL-S06', cat: 'speed', sev: 'low', title: 'Hero image is lazy-loaded',
    fix: 'Remove loading="lazy" from the hero image and add fetchpriority="high".',
    check: (c) => {
      const first = c.doc.images.find((i) => i.offset <= c.fold && !i.inNav && !i.hidden && !/logo|icon/i.test(`${i.src} ${i.alt || ''} ${i.cls}`));
      return first && first.loading === 'lazy' ? { detail: 'The first large image has loading="lazy", which delays Largest Contentful Paint.' } : null;
    } },
  { id: 'PL-S07', cat: 'speed', sev: 'low', title: 'Too many third-party scripts',
    fix: 'Remove dead tags and load the rest through one tag manager.',
    check: (c) => {
      const hosts = new Set(c.doc.scripts.map((s) => hostOf(s.src)).filter((h) => h && siteOf(h) !== c.pageSite));
      return hosts.size > 10 ? { detail: `Scripts from ${hosts.size} third-party domains.` } : null;
    } },
  { id: 'PL-S08', cat: 'speed', sev: 'low', title: 'Images missing alt text',
    fix: 'Describe meaningful images in alt; use alt="" for decoration.',
    check: (c) => {
      const n = c.doc.images.filter((i) => !i.hasAlt).length;
      return n > 0 ? { detail: `${plural(n, 'image')} without an alt attribute.` } : null;
    } },
  { id: 'PL-S09', cat: 'speed', sev: 'low', title: 'No modern image formats',
    fix: 'Serve WebP or AVIF (most CMSs and CDNs can convert automatically). They are 25 to 50% smaller.',
    check: (c) => {
      const imgs = c.doc.images.filter((i) => i.src && !/^data:|\.svg(\?|$)/i.test(i.src));
      if (imgs.length < 4) return null;
      const modern = imgs.some((i) => /\.(webp|avif)(\?|\s|$)/i.test(`${i.src} ${i.srcset}`)) || c.doc.pictureTypes.some((t) => /webp|avif/.test(t));
      return modern ? null : { detail: `${imgs.length} images, all JPEG/PNG/GIF.` };
    } },
  { id: 'PL-S10', cat: 'speed', sev: 'low', title: 'Video embeds load eagerly',
    fix: 'Add loading="lazy" to YouTube/Vimeo iframes, or use a click-to-load thumbnail.',
    check: (c) => {
      const eager = c.doc.iframes.filter((f) => /youtube|vimeo|wistia|loom/i.test(f.src) && f.loading !== 'lazy');
      return eager.length ? { detail: `${plural(eager.length, 'video embed')} without loading="lazy". Each pulls about 1 MB of player code.` } : null;
    } },
  { id: 'PL-S11', cat: 'speed', sev: 'low', title: 'Buttons without an accessible name',
    fix: 'Give icon-only buttons an aria-label.',
    check: (c) => {
      const n = c.doc.buttons.filter((b) => b.kind === 'button' && b.named === false && !b.hidden).length;
      return n > 0 ? { detail: `${plural(n, 'button')} with no text or aria-label.` } : null;
    } },
  { id: 'PL-S12', cat: 'speed', sev: 'low', title: 'Too many web font families',
    fix: 'Use at most two families (one for headings, one for body) and self-host them.',
    check: (c) => {
      const fams = new Set(c.doc.fonts.filter((f) => !/^(inherit|initial|var\(|sans-serif|serif|monospace|system-ui|-apple-system|arial|helvetica|georgia|times|verdana|tahoma|roboto mono)$/.test(f)));
      return fams.size > 4 ? { detail: `${fams.size} font families referenced (${[...fams].slice(0, 5).join(', ')}).` } : null;
    } },

  // Measurement
  { id: 'PL-M01', cat: 'track', sev: 'medium', title: 'No analytics detected',
    fix: 'Install GA4, Plausible or similar and mark CTA clicks and form submits as conversions.',
    check: (c) => (ANALYTICS.test(c.scriptsText) ? null : { detail: 'No GA4, GTM, Plausible, Clarity, Matomo or similar found.' }) },
  { id: 'PL-M02', cat: 'track', sev: 'info', title: 'No ad platform pixel',
    fix: 'Only needed when paid traffic lands here: add the Meta, TikTok, LinkedIn or Google Ads tag.',
    check: (c) => (PIXELS.some(([, re]) => re.test(c.scriptsText)) ? null
      : { detail: 'No Meta, TikTok, LinkedIn or Google Ads tag.' }) },
  { id: 'PL-M03', cat: 'track', sev: 'low', title: 'Internal links carry UTM tags',
    fix: 'Remove utm_ parameters from links between your own pages. They overwrite the real campaign source in analytics.',
    check: (c) => {
      const bad = c.doc.links.filter((l) => /[?&]utm_/i.test(l.href) && (/^(\/|#|\?)/.test(l.href) || (c.pageSite && siteOf(hostOf(l.href)) === c.pageSite)));
      return bad.length ? { detail: `${plural(bad.length, 'internal link')} with utm_ parameters.` } : null;
    } },

  // Meta & sharing
  { id: 'PL-X01', cat: 'meta', sev: 'medium', title: 'Title tag missing or wrong length',
    fix: 'Write a 30 to 60 character title: "[Offer] for [who] in [place] | Brand".',
    check: (c) => {
      const t = c.doc.title;
      if (!t) return { detail: 'No <title>.' };
      if (t.length < 15 || t.length > 65) return { detail: `Title is ${t.length} characters (${quote(t, 60)}).` };
      return null;
    } },
  { id: 'PL-X02', cat: 'meta', sev: 'low', title: 'Meta description missing or wrong length',
    fix: 'Write one 120 to 160 character sentence: the benefit plus the CTA.',
    check: (c) => {
      const d = c.doc.meta.description;
      if (!d) return { detail: 'No meta description.' };
      if (d.length < 70 || d.length > 165) return { detail: `Meta description is ${d.length} characters.` };
      return null;
    } },
  { id: 'PL-X03', cat: 'meta', sev: 'low', title: 'Missing social share tags',
    fix: 'Add og:title, og:description and a 1200x630 og:image for WhatsApp, LinkedIn and Slack previews.',
    check: (c) => {
      const miss = ['og:title', 'og:description', 'og:image'].filter((k) => !c.doc.meta[k]);
      return miss.length ? { detail: `Missing ${miss.join(', ')}.` } : null;
    } },
  { id: 'PL-X04', cat: 'meta', sev: 'low', title: 'No lang attribute',
    fix: 'Add <html lang="en"> (or the page language).',
    check: (c) => (c.doc.lang ? null : { detail: 'Browsers, translators and screen readers cannot tell the page language.' }) },
  { id: 'PL-X05', cat: 'meta', sev: 'low', title: 'No favicon',
    fix: 'Add a favicon. Tabs and bookmarks without one look unfinished.',
    check: (c) => (c.doc.icon ? null : { detail: 'No <link rel="icon">.' }) },
  { id: 'PL-X06', cat: 'meta', sev: 'medium', title: 'Page is set to noindex',
    fix: 'Remove noindex unless this page is meant to be hidden from search (some paid-only pages are).',
    check: (c) => (/noindex/i.test(`${c.doc.meta.robots || ''} ${c.doc.meta.googlebot || ''}`) ? { detail: 'meta robots contains noindex.' } : null) },
  { id: 'PL-X07', cat: 'meta', sev: 'low', title: 'Right-to-left page without dir="rtl"',
    fix: 'Add dir="rtl" to <html> for Arabic, Hebrew, Persian and Urdu pages.',
    check: (c) => (RTL_LANGS.test(c.doc.lang) && c.doc.dir.toLowerCase() !== 'rtl' ? { detail: `lang="${c.doc.lang}" but no dir="rtl".` } : null) },
  { id: 'PL-X08', cat: 'meta', sev: 'low', title: 'Canonical points to another site',
    fix: 'Point the canonical at this page\'s own URL unless the duplicate is intentional.',
    check: (c) => {
      const can = hostOf(c.doc.canonical || '');
      const here = hostOf(c.opts.finalUrl || c.opts.url || '');
      return can && here && siteOf(can) !== siteOf(here) ? { detail: `Canonical is ${c.doc.canonical}.` } : null;
    } },

  // Message match (only with --ad)
  { id: 'PL-A01', cat: 'match', sev: 'high', title: 'Ad and landing page do not match',
    fix: 'Reuse the ad\'s promise, offer and audience words in the H1. One ad group, one page variant.',
    applies: (c) => Boolean(c.opts.ad),
    check: (c) => {
      const stop = new Set('a an the and or for to of in on with your you our we is are be at by from this that it get now new'.split(' '));
      const adWords = [...new Set(words(c.opts.ad).filter((w) => w.length > 2 && !stop.has(w)))];
      if (!adWords.length) return null;
      const hero = `${c.h1s.map((h) => h.text).join(' ')} ${c.foldText}`.toLowerCase();
      const hit = adWords.filter((w) => hero.includes(w.replace(/s$/, '')));
      const ratio = hit.length / adWords.length;
      if (ratio >= 0.5) return null;
      return { sev: ratio < 0.25 ? 'high' : 'medium',
        detail: `Only ${hit.length} of ${adWords.length} key ad terms appear in the hero (missing: ${adWords.filter((w) => !hit.includes(w)).slice(0, 8).join(', ')}).` };
    } },

  // Rendered mobile view (only with --render)
  { id: 'PL-R01', cat: 'render', sev: 'high', title: 'No CTA in the first mobile screen',
    fix: 'Shrink the hero (image, padding, headline size) until the primary CTA shows on a 390x844 screen.',
    applies: (c) => Boolean(c.render),
    check: (c) => (c.render.ctasInView.length ? null
      : { detail: `On a ${c.render.viewport} phone screen no CTA is visible before scrolling.${c.render.firstCtaY ? ` The first one starts ${c.render.firstCtaY}px down.` : ''}` }) },
  { id: 'PL-R02', cat: 'render', sev: 'medium', title: 'Headline not in the first mobile screen',
    fix: 'Move the H1 above hero images and sliders on mobile.',
    applies: (c) => Boolean(c.render),
    check: (c) => (c.render.h1InView === false ? { detail: 'The H1 is not visible on the first mobile screen.' } : null) },
  { id: 'PL-R03', cat: 'render', sev: 'low', title: 'Tap targets too small',
    fix: 'Make buttons and links at least 44x44 px on mobile, with space between them.',
    applies: (c) => Boolean(c.render),
    check: (c) => (c.render.smallTargets > 3 ? { detail: `${c.render.smallTargets} visible links or buttons smaller than 40x40 px, e.g. ${c.render.smallExamples.map((s) => quote(s, 25)).join(', ')}.` } : null) },
  { id: 'PL-R04', cat: 'render', sev: 'low', title: 'Body text too small on mobile',
    fix: 'Set body copy to at least 16px on mobile.',
    applies: (c) => Boolean(c.render),
    check: (c) => (c.render.bodyFontPx && c.render.bodyFontPx < 14 ? { detail: `Typical paragraph text renders at ${c.render.bodyFontPx}px.` } : null) },
  { id: 'PL-R05', cat: 'render', sev: 'medium', title: 'Page scrolls sideways on mobile',
    fix: 'Find the element wider than the screen (often an image, table or fixed-width section) and constrain it.',
    applies: (c) => Boolean(c.render),
    check: (c) => (c.render.overflowPx > 4 ? { detail: `Content is ${c.render.overflowPx}px wider than the screen.` } : null) },
  { id: 'PL-R06', cat: 'render', sev: 'medium', title: 'Slow Largest Contentful Paint',
    fix: 'Compress and preload the hero image, cut render-blocking scripts, and serve from a CDN.',
    applies: (c) => Boolean(c.render && c.render.lcpMs),
    check: (c) => {
      const s = c.render.lcpMs / 1000;
      if (s <= 2.5) return null;
      return { sev: s > 4 ? 'medium' : 'low', detail: `LCP measured at ${s.toFixed(1)}s in a lab run (good is under 2.5s).` };
    } },
  { id: 'PL-R07', cat: 'render', sev: 'low', title: 'Layout shifts while loading',
    fix: 'Reserve space for images, embeds, fonts and banners so content does not jump.',
    applies: (c) => Boolean(c.render),
    check: (c) => (c.render.cls > 0.1 ? { detail: `Cumulative Layout Shift ${c.render.cls.toFixed(2)} (good is under 0.1).` } : null) },
];

export function runRules(ctx, { ignore = [], severity = {} } = {}) {
  const findings = [];
  const passed = [];
  const skip = new Set([...ignore, ...(ctx.doc.ignores || [])].map((s) => s.toUpperCase()));
  for (const rule of RULES) {
    const override = severity[rule.id];
    if (skip.has(rule.id) || override === 'off') continue;
    if (rule.applies && !rule.applies(ctx)) continue;
    if (rule.cat === 'form' && ctx.forms.length === 0) continue;
    let res = null;
    try { res = rule.check(ctx); } catch { res = null; }
    if (res) {
      const sev = override && POINTS[override] !== undefined ? override : (res.sev || rule.sev);
      findings.push({ id: rule.id, category: rule.cat, severity: sev, points: POINTS[sev], title: rule.title, detail: res.detail, fix: rule.fix });
    } else {
      passed.push(rule.id);
    }
  }
  return { findings, passed };
}
