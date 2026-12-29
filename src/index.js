import { createHash } from 'node:crypto';
import { readdir, readFile, stat, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import packageInfo from '../package.json' with {type: 'json'};
import { RULES, EXTENSIONS, SEVERITIES, selectRules } from './rules.js';

export const VERSION = packageInfo.version;

const OMIT = new Set(['node_modules', 'vendor', 'dist', 'build', 'coverage', 'out', 'target']);
const TEST_DIRS = new Set(['test', 'tests', '__tests__', '__mocks__', 'fixtures', 'examples', 'demo', 'demos', 'docs', 'storybook', 'stories']);
const isTestFile = name => /(?:^|\.)(?:test|spec|stories|fixture|mock)\.[^.]+$/i.test(name);
const asPosix = p => p.split(path.sep).join('/');
const sha = value => createHash('sha256').update(value).digest('hex');
const clean = value => value.replace(/[\u0000-\u001f\u007f-\u009f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const normal = value => value.replace(/\s+/g, ' ').trim();

// Preserve offsets while masking whole-line comments. Inline comments, strings,
// template literals and unusual syntax remain heuristic and can false-positive.
function maskWholeLineComments(text) {
  let inBlock = false, closer = '';
  return text.split(/(\r?\n)/).map(part => {
    if (/^\r?\n$/.test(part)) return part;
    const trimmed = part.trimStart();
    if (inBlock) {
      const end = part.indexOf(closer);
      if (end === -1) return ' '.repeat(part.length);
      inBlock = false;
      const offset = end + closer.length;
      return ' '.repeat(offset) + part.slice(offset);
    }
    if (trimmed.startsWith('//')) return ' '.repeat(part.length);
    if (trimmed.startsWith('/*') || trimmed.startsWith('<!--')) {
      closer = trimmed.startsWith('/*') ? '*/' : '-->';
      const end = trimmed.indexOf(closer);
      if (end === -1) inBlock = true;
      if (end === -1) return ' '.repeat(part.length);
      const offset = part.length - trimmed.length + end + closer.length;
      return ' '.repeat(offset) + part.slice(offset);
    }
    return part;
  }).join('');
}

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}
function locate(starts, index) {
  let lo = 0, hi = starts.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= index) lo = mid; else hi = mid;
  }
  return {line: lo + 1, column: index - starts[lo] + 1};
}

export function scanText(text, relativePath, options) {
  const rules = applicableRules(relativePath, options === undefined ? RULES : selectRules(options));
  return scanFile(text, relativePath, rules);
}

function applicableRules(relativePath, rules) {
  const normalizedPath = relativePath.replaceAll('\\', '/');
  const extension = path.posix.extname(normalizedPath).slice(1).toLowerCase();
  return rules.filter(rule => rule.extensions.includes(extension) && (!rule.pathPattern || rule.pathPattern.test(normalizedPath)));
}

function scanFile(text, relativePath, rules) {
  if (!rules.length) return [];
  const masked = maskWholeLineComments(text);
  const starts = lineStarts(text);
  const lines = text.split(/\r?\n/);
  const findings = [];
  for (const rule of rules) {
    const subject = rule.comments ? text : masked;
    const regexp = new RegExp(rule.pattern.source, rule.pattern.flags);
    const ordinals = new Map();
    for (const match of subject.matchAll(regexp)) {
      const pos = locate(starts, match.index);
      // No source excerpts are exported. The stable ID uses a one-way hash
      // of the matching construct plus its starting line and occurrence count.
      // It survives inserted/deleted lines elsewhere, but not edits or moves.
      const signature = sha(JSON.stringify([relativePath, rule.id, normal(match[0]), normal(lines[pos.line - 1])]));
      const ordinal = (ordinals.get(signature) ?? 0) + 1;
      ordinals.set(signature, ordinal);
      findings.push({
        id: sha(signature + ':' + ordinal), rule: rule.id, severity: rule.severity,
        title: rule.name, file: relativePath, ...pos, hint: rule.hint
      });
    }
  }
  return findings.sort((a, b) => a.line - b.line || a.column - b.column || a.rule.localeCompare(b.rule));
}

function isExcluded(relative, name, options) {
  const lower = name.toLowerCase();
  if (name.startsWith('.') || OMIT.has(lower)) return true;
  if (!options.includeTests && (TEST_DIRS.has(lower) || isTestFile(lower))) return true;
  return options.exclude.some(prefix => relative === prefix || relative.startsWith(prefix + '/') || (!prefix.includes('/') && name === prefix));
}

export async function scanProject(directory = '.', options = {}) {
  const opts = { includeTests: false, exclude: [], maxBytes: 512 * 1024, ...options };
  if (!Array.isArray(opts.exclude) || opts.exclude.some(x => typeof x !== 'string' || !x || x.split('/').includes('..'))) throw new Error('Invalid exclusions.');
  if (!Number.isSafeInteger(opts.maxBytes) || opts.maxBytes < 1) throw new Error('Invalid file size limit.');
  const rules = selectRules(opts);
  const baseline = opts.baseline == null ? null : validateBaseline(opts.baseline);
  const root = await realpath(path.resolve(directory));
  if (!(await stat(root)).isDirectory()) throw new Error('Scan target must be a directory.');
  const findings = [], errors = [];
  const stats = { filesScanned: 0, skippedLarge: 0, skippedBinary: 0, skippedSymlinks: 0, skippedPaths: 0 };
  async function walk(folder) {
    let entries;
    try { entries = await readdir(folder, {withFileTypes:true}); }
    catch (e) { errors.push({file: asPosix(path.relative(root,folder)) || '.', reason:e.code || 'READ_ERROR'}); return; }
    entries.sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const entry of entries) {
      const full = path.join(folder,entry.name);
      const rel = asPosix(path.relative(root,full));
      if (isExcluded(rel,entry.name,opts)) { stats.skippedPaths++; continue; }
      if (entry.isSymbolicLink()) { stats.skippedSymlinks++; continue; }
      if (entry.isDirectory()) { await walk(full); continue; }
      if (!entry.isFile() || !EXTENSIONS.has(path.extname(entry.name).slice(1).toLowerCase()) ||
          /\.min\.(?:js|mjs|cjs)$/i.test(entry.name)) continue;
      const fileRules = applicableRules(rel, rules);
      if (!fileRules.length) continue;
      try {
        const meta = await lstat(full);
        if (meta.isSymbolicLink() || !meta.isFile()) { stats.skippedSymlinks++; continue; }
        if (meta.size > opts.maxBytes) { stats.skippedLarge++; continue; }
        const bytes = await readFile(full);
        if (bytes.length > opts.maxBytes) { stats.skippedLarge++; continue; }
        if (bytes.includes(0)) { stats.skippedBinary++; continue; }
        let content;
        try { content = new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
        catch { stats.skippedBinary++; continue; }
        stats.filesScanned++;
        for (const finding of scanFile(content,rel,fileRules)) findings.push(finding);
      } catch(e) { errors.push({file:rel, reason:e.code || 'READ_ERROR'}); }
    }
  }
  await walk(root);
  const known = new Set(baseline?.findings ?? []);
  const current = new Set(findings.map(f => f.id));
  const annotated = findings.map(f => ({...f, status: known.has(f.id) ? 'known' : 'new'}));
  const newFindings = annotated.filter(f => f.status === 'new');
  return {
    schemaVersion: 1, tool: 'UnstubKit', version: VERSION,
    ruleIds: rules.map(rule => rule.id),
    baselineApplied: baseline !== null, stats,
    summary: {
      total: annotated.length, new: newFindings.length, known: annotated.length - newFindings.length,
      baselineNotObserved: [...known].filter(id=>!current.has(id)).length,
      high: newFindings.filter(f=>f.severity==='high').length,
      medium: newFindings.filter(f=>f.severity==='medium').length,
      low: newFindings.filter(f=>f.severity==='low').length
    }, findings: annotated, errors
  };
}

export function validateBaseline(value) {
  if (value?.schemaVersion !== 1 || value?.tool !== 'UnstubKit' || !Array.isArray(value.findings) ||
      value.findings.some(id=>typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id))) {
    throw new Error('Invalid UnstubKit baseline (expected schema version 1).');
  }
  return value;
}
export function makeBaseline(report) {
  if (report.errors.length || !report.stats.filesScanned) throw new Error('Cannot capture a baseline from an incomplete or empty scan.');
  return {schemaVersion:1, tool:'UnstubKit', findings:report.findings.map(f=>f.id).sort()};
}

export function exitCode(report, failOn = 'none') {
  if (report.errors.length || !report.stats.filesScanned) return 2;
  if (failOn === 'none') return 0;
  if (!SEVERITIES.includes(failOn)) throw new Error('Invalid failure threshold.');
  return report.findings.some(f=>f.status==='new' && SEVERITIES.indexOf(f.severity)>=SEVERITIES.indexOf(failOn)) ? 1 : 0;
}

export function toText(report) {
  const {summary:s, stats:t} = report;
  const lines = ['UnstubKit | unfinished-work scan', '',
    `Scanned ${t.filesScanned} files. ${s.total} signals: ${s.new} new, ${s.known} known.`,
    `New by severity: ${s.high} high / ${s.medium} medium / ${s.low} low.`,
    `Skipped: ${t.skippedLarge} oversized, ${t.skippedBinary} non-text, ${t.skippedSymlinks} symlinks, ${t.skippedPaths} excluded paths.`];
  if (report.ruleIds && report.ruleIds.length < RULES.length) lines.push(`Active rules: ${report.ruleIds.join(', ')}.`);
  if (report.baselineApplied) lines.push(`Baseline signals not observed: ${s.baselineNotObserved} (not proof of resolution).`);
  if (!t.filesScanned) lines.push('No supported source files scanned. Check your target and exclusions.');
  if (report.findings.length) lines.push('');
  for (const f of report.findings) {
    lines.push(`[${f.severity.toUpperCase()} / ${f.status}] ${f.rule} ${f.title}`,
      `  ${clean(f.file)}:${f.line}:${f.column}`, `  ${f.hint}`);
  }
  for (const error of report.errors) lines.push(`Scan error: ${clean(error.file)} (${clean(error.reason)})`);
  lines.push('', 'Signals are review leads, not proof that functionality is broken or complete.', '');
  return lines.join('\n');
}

function ghData(s) { return String(s).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A'); }
function ghProp(s) { return ghData(s).replace(/:/g,'%3A').replace(/,/g,'%2C'); }
export function toGitHub(report) {
  const output = report.findings.filter(f=>f.status==='new').map(f=>
    `::${f.severity==='high'?'error':f.severity==='medium'?'warning':'notice'} file=${ghProp(f.file)},line=${f.line},col=${f.column},title=${ghProp(f.rule+' '+f.title)}::${ghData(f.hint)}`);
  for(const error of report.errors) output.push(`::error title=Scan incomplete::${ghData(error.file+' ('+error.reason+')')}`);
  output.push(`::notice title=UnstubKit::${report.summary.new} new signals, ${report.summary.known} known, ${report.stats.filesScanned} files scanned.`);
  return output.join('\n')+'\n';
}

export { RULES, selectRules };
export { toHTML } from './report.js';
