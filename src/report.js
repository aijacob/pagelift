const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const c = {
  bold: paint('1'), dim: paint('2'), red: paint('31'), yellow: paint('33'),
  blue: paint('34'), green: paint('32'), magenta: paint('35'), cyan: paint('36'),
};
const SEV = {
  high: { label: 'HIGH', color: c.red },
  medium: { label: 'MED ', color: c.yellow },
  low: { label: 'LOW ', color: c.blue },
  info: { label: 'INFO', color: c.dim },
};
const gradeColor = (g) => ({ A: c.green, B: c.green, C: c.yellow, D: c.yellow, F: c.red }[g] || ((s) => s));

export function toText(r) {
  const out = [];
  out.push('');
  out.push(`${c.bold('pagelift')} ${c.dim(r.target)}`);
  out.push(`${gradeColor(r.grade)(c.bold(`${r.score}/100  grade ${r.grade}`))}   ${c.red(`${r.summary.high} high`)}  ${c.yellow(`${r.summary.medium} medium`)}  ${c.blue(`${r.summary.low} low`)}  ${c.dim(`${r.summary.passed} passed`)}`);
  if (r.facts.h1.length) out.push(c.dim(`H1: ${r.facts.h1[0]}`));
  if (r.facts.ctas.length) out.push(c.dim(`CTAs: ${r.facts.ctas.slice(0, 6).join(' | ')}`));
  out.push('');
  for (const f of r.findings) {
    const s = SEV[f.severity];
    out.push(`  ${s.color(s.label)} ${c.dim(f.id)}  ${c.bold(f.title)} ${c.dim(`· ${r.categories[f.category].label}`)}`);
    out.push(`       ${f.detail}`);
  }
  if (!r.findings.length) out.push(c.green('  No issues found. Run the judgment pass in SKILL.md for what a linter cannot see.'));
  out.push('');
  return out.join('\n');
}

export function toMarkdown(reports) {
  const list = Array.isArray(reports) ? reports : [reports];
  const out = ['# pagelift report', ''];
  for (const r of list) {
    out.push(`## ${r.target}`, '');
    out.push(`**Score ${r.score}/100 (grade ${r.grade})** · ${r.summary.high} high · ${r.summary.medium} medium · ${r.summary.low} low · ${r.summary.passed} passed`, '');
    if (r.facts.h1.length) out.push(`- **H1:** ${r.facts.h1[0]}`);
    if (r.facts.ctas.length) out.push(`- **CTAs:** ${r.facts.ctas.slice(0, 6).join(' · ')}`);
    out.push(`- **Words:** ${r.facts.words} · **Forms:** ${r.facts.forms.length} · **HTML:** ${r.facts.htmlKB} KB`, '');
    if (r.findings.length) {
      out.push('| Severity | Rule | Issue | Detail |', '|---|---|---|---|');
      for (const f of r.findings) {
        out.push(`| ${f.severity} | ${f.id} | ${f.title} | ${f.detail.replace(/\|/g, '\\|')} |`);
      }
    } else {
      out.push('No issues found.');
    }
    out.push('');
  }
  return out.join('\n');
}
