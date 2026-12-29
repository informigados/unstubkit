const esc = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function toHTML(report) {
  const {summary:s, stats:t} = report;
  const items = report.findings.map(f=>`
      <tr data-severity="${esc(f.severity)}" data-status="${esc(f.status)}">
        <td><span class="severity ${esc(f.severity)}">${esc(f.severity)}</span></td>
        <td><strong>${esc(f.title)}</strong><small>${esc(f.rule)} · ${esc(f.hint)}</small></td>
        <td><code>${esc(f.file)}:${f.line}:${f.column}</code></td>
        <td><span class="status">${esc(f.status)}</span></td>
      </tr>`).join('');
  const errors = report.errors.map(e=>`<li><code>${esc(e.file)}</code>: ${esc(e.reason)}</li>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><link rel="icon" href="data:,"><title>UnstubKit — Scan report</title>
<style>
:root{color-scheme:light dark;--bg:#f3f6f8;--panel:#fff;--ink:#16242f;--muted:#5b6977;--line:#dbe2e8;--accent:#087d67;--soft:#e0f4ee;--high:#ae2631;--high-bg:#fae6e7;--medium:#8b5704;--medium-bg:#fff1d8;--low:#235b96;--low-bg:#e7f0fd}
@media(prefers-color-scheme:dark){:root{--bg:#101820;--panel:#1a252f;--ink:#ecf3f7;--muted:#a6b7c7;--line:#344451;--accent:#61dfb6;--soft:#213f37;--high:#ff9a9e;--high-bg:#51292e;--medium:#ffd080;--medium-bg:#49391e;--low:#9ac9fc;--low-bg:#243e5b}}
*{box-sizing:border-box}body{margin:0;color:var(--ink);background:var(--bg);font:15px/1.55 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{max-width:1200px;margin:auto;padding:40px 24px 60px}.brand{display:flex;align-items:center;gap:10px;font-size:19px;font-weight:800;letter-spacing:-.03em}.mark{border:1px solid var(--accent);color:var(--accent);border-radius:8px;padding:2px 8px;font-family:monospace;font-size:16px}.brand small{margin-left:auto;color:var(--muted);font-size:12px;font-weight:500;letter-spacing:0}h1{font-size:clamp(26px,4vw,38px);margin:24px 0 4px;line-height:1.15;letter-spacing:-.04em}h2{font-size:19px;margin:0 0 15px}p{margin:0;color:var(--muted)}.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:24px 0}.metric{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px 18px}.metric strong{font-size:29px;display:block;line-height:1.15;font-variant-numeric:tabular-nums}.metric span{font-size:13px;color:var(--muted)}.metric.new strong{color:var(--accent)}.panel{padding:20px;background:var(--panel);border:1px solid var(--line);border-radius:12px;margin-top:16px}.summary{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 16px}.severity,.status{font-size:12px;padding:3px 8px;border-radius:6px;font-weight:650;display:inline-block;text-transform:capitalize}.high{color:var(--high);background:var(--high-bg)}.medium{color:var(--medium);background:var(--medium-bg)}.low{color:var(--low);background:var(--low-bg)}.status{background:var(--soft);color:var(--accent)}.filters{display:grid;grid-template-columns:minmax(180px,1fr) minmax(115px,140px) minmax(115px,140px);gap:10px;margin-bottom:14px}label{display:block;font-size:12px;color:var(--muted);font-weight:600}input,select{display:block;width:100%;margin-top:4px;padding:9px 10px;border:1px solid var(--line);border-radius:7px;background:var(--panel);color:var(--ink);font:inherit}input:focus,select:focus{outline:2px solid var(--accent);outline-offset:2px}.wrap{overflow:auto}table{border-collapse:collapse;width:100%;text-align:left}th{font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:var(--muted);padding:11px 9px;border-bottom:1px solid var(--line);white-space:nowrap}td{padding:12px 9px;border-bottom:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere}td small{display:block;color:var(--muted);font-size:12px;margin-top:3px;max-width:420px}code{font-size:12px;overflow-wrap:anywhere}tr[hidden]{display:none}.count{font-size:13px;margin-bottom:8px}.foot{padding:20px 0;font-size:13px}.notice{border-left:3px solid var(--medium);padding:10px 14px;background:var(--medium-bg);border-radius:5px;margin:15px 0;color:var(--ink)}.empty{padding:24px;text-align:center;color:var(--muted)}@media(max-width:700px){main{padding:22px 14px}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.filters{grid-template-columns:1fr 1fr}.filters label:first-child{grid-column:1/-1}.panel{padding:14px}table{min-width:570px}}@media print{body{background:white;color:black}.filters{display:none}.panel,.metric{border:1px solid #bbb}td{break-inside:avoid}}
.severity,.status{white-space:nowrap}.wrap{border-radius:4px}.wrap:focus-visible{outline:2px solid var(--accent);outline-offset:3px}.table-hint{display:none}
@media(max-width:700px){.table-hint{display:block;font-size:12px;margin-bottom:10px}.brand small{text-align:right}}
@media print{:root{color-scheme:light;--panel:#fff;--ink:#16242f;--muted:#465462;--line:#bbb;--accent:#086752;--soft:#e0f4ee;--high:#ae2631;--high-bg:#fae6e7;--medium:#795004;--medium-bg:#fff1d8;--low:#235b96;--low-bg:#e7f0fd}main{padding:0}.wrap{overflow:visible}table{min-width:0}.table-hint{display:none}}
</style></head><body><main>
<header class="brand"><span class="mark" aria-hidden="true">[!]</span> UnstubKit <small>v${esc(report.version)} · local report</small></header>
<h1>Unfinished-work scan</h1><p>Potential implementation gaps worth reviewing before release.</p>
<section class="metrics" aria-label="Scan summary">
<div class="metric"><strong>${t.filesScanned}</strong><span>Files scanned</span></div>
<div class="metric"><strong>${s.total}</strong><span>Total signals</span></div>
<div class="metric new"><strong>${s.new}</strong><span>New signals</span></div>
<div class="metric"><strong>${s.known}</strong><span>Known signals</span></div>
</section>
${report.errors.length?`<section class="notice"><strong>Scan incomplete</strong><ul>${errors}</ul></section>`:''}
${!t.filesScanned?'<p class="notice">No supported source files scanned. Check your target and exclusions.</p>':''}
<section class="panel"><h2 id="findings-heading">Findings</h2>
<div class="summary" aria-label="New signal counts"><span class="severity high">${s.high} high</span><span class="severity medium">${s.medium} medium</span><span class="severity low">${s.low} low</span></div>
<div class="filters"><label>Search<input id="search" type="search" placeholder="Rule, title or file…"></label><label>Severity<select id="severity"><option value="">All severities</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label><label>Status<select id="status"><option value="">All statuses</option><option value="new">New</option><option value="known">Known</option></select></label></div>
<p class="count" id="count" aria-live="polite">${s.total} findings</p>
<p class="table-hint">Scroll the table sideways to see all columns.</p>
<div class="wrap" role="region" aria-labelledby="findings-heading" tabindex="0"><table><thead><tr><th scope="col">Severity</th><th scope="col">Signal &amp; next step</th><th scope="col">Location</th><th scope="col">Status</th></tr></thead><tbody id="findings">${items}</tbody></table></div>
<p id="empty" class="empty" ${s.total?'hidden':''}>No matching signals.</p></section>
<section class="panel"><h2>Scan scope</h2><p>${t.skippedLarge} oversized files · ${t.skippedBinary} non-text files · ${t.skippedSymlinks} symlinks · ${t.skippedPaths} excluded paths</p>${report.ruleIds?`<p>Active rules (${report.ruleIds.length}): ${esc(report.ruleIds.join(', '))}</p>`:''}<p>${report.baselineApplied?`Baseline applied · ${s.baselineNotObserved} baseline IDs not observed (not proof of resolution).`:'No baseline applied; all observed signals are new.'}</p></section>
<p class="foot">A static, heuristic scan cannot prove that a feature works or is broken. Review findings in context and run real functional tests. No source excerpts are included.</p>
</main><script>
const search=document.getElementById('search'), severity=document.getElementById('severity'), status=document.getElementById('status'), rows=[...document.querySelectorAll('#findings tr')];
function filter(){const q=search.value.trim().toLowerCase();let count=0;for(const row of rows){const show=(!q||row.textContent.toLowerCase().includes(q))&&(!severity.value||row.dataset.severity===severity.value)&&(!status.value||row.dataset.status===status.value);row.hidden=!show;if(show)count++}document.getElementById('count').textContent=count+' of '+rows.length+' findings';document.getElementById('empty').hidden=count!==0}
search.addEventListener('input',filter);severity.addEventListener('change',filter);status.addEventListener('change',filter);
</script></body></html>`;
}
