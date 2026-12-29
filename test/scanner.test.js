import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scanText, scanProject, makeBaseline, validateBaseline, exitCode, toGitHub, toHTML, toText, RULES } from '../src/index.js';

test('all documented rules detect their intended sample',()=>{
  const samples=[
    ['api.ts','throw new Error("Not implemented");','UK001'],
    ['App.tsx','<button onClick={() => {}}>OK</button>','UK002'],
    ['app.js','try { run() } catch (error) {\n }','UK003'],
    ['api.js','return mockData;','UK004'],
    ['api.js',"router.post('/api/test', async (req, res) => {\n });",'UK005'],
    ['page.html','<a href="#">test</a>','UK006'],
    ['page.html','<p>Lorem ipsum</p>','UK007'],
    ['api.ts','// TODO: implement database access','UK008'],
    ['api.ts','return {success:true, simulated:true}','UK009'],
    ['api.ts','return res.status(501).json({error: "Unsupported"});','UK010'],
    ['app.js','button.addEventListener("click", async () => {}, {once: true});','UK011'],
    ['App.tsx','React.useLayoutEffect(() => {}, []);','UK012'],
    ['App.vue','<button v-on:click.prevent=" ">Save</button>','UK013'],
    ['App.svelte','<button onclick={() => {}}>Save</button>','UK014'],
    ['page.html','<a href="javascript:void(0);">Open</a>','UK015'],
    ['App.jsx','window.alert("Em breve!");','UK016'],
    ['page.html','<h2 class="notice">Coming soon…</h2>','UK017'],
    ['app.js','axios.post("https://api.example.org/orders", order);','UK018'],
    ['app.ts','save().catch(error => {});','UK019'],
    ['App.tsx','<Image src={"https://placehold.co/300x200"} alt="Preview" />','UK020'],
    ['src/app/api/[id]/route.ts','export async function GET(request: Request): Promise<Response> {}','UK021']
  ];
  assert.equal(RULES.length,samples.length);
  for(const [file,source,id] of samples)assert.ok(scanText(source,file).some(f=>f.rule===id),id);
});
test('new rules leave working and similarly named constructs alone',()=>{
  const samples=[
    ['api.ts','return res.status(201).json({id});'],
    ['app.js','button.addEventListener("click", () => save());'],
    ['App.tsx','useEffect(() => { subscribe(); }, []);'],
    ['App.vue',`<button @click="save" title='@click=""'>Save</button>`],
    ['App.svelte','<button on:click|preventDefault={save}>Save</button>'],
    ['App.svelte','<button onclick={(event) => save(event)}>Save</button>'],
    ['page.html',`<a href="/account" title='href="javascript:void(0)"'>Open</a>`],
    ['App.jsx','window.alert("Invalid email");'],
    ['App.jsx','dialog.alert("Coming soon");'],
    ['page.html','<p>Coming soon to mobile devices</p>'],
    ['app.js','fetch("https://api.example.com.product.test/orders");'],
    ['app.js','fetch("https://example.org:unused@product.test/orders");'],
    ['app.js','fetch(billingUrl); save().catch(reportError);'],
    ['App.tsx','<img src="https://placehold.co.product.test/photo.webp" />'],
    ['src/routes/route.ts','export const GET = async () => {};'],
    ['app/api/route.ts','export function GET() { return Response.json({id}); }']
  ];
  for (const [file,source] of samples) assert.deepEqual(scanText(source,file),[],source);
});
test('new rules cover supported syntax variants and preserve source locations',()=>{
  assert.equal(scanText('<button on:click|preventDefault={async () => { }}>Save</button>','App.svelte')[0].rule,'UK014');
  assert.equal(scanText('<a href={"javascript:void 0"}>Open</a>','App.jsx')[0].rule,'UK015');
  assert.equal(scanText('fetch("https://backend.invalid");','app.js')[0].rule,'UK018');
  const [route] = scanText('// route\n  export const GET = async () => {};','app\\api\\route.ts');
  assert.deepEqual([route.rule,route.line,route.column],['UK021',2,3]);
});
test('ordinary handlers and real links do not trigger the obvious stub rules',()=>{
  const code=`<button onClick={() => { save(); }}>Save</button>
  <a href="/account">My account</a>
  try { await save() } catch(e) { console.error(e); }
  return {success:true};`;
  assert.deepEqual(scanText(code,'App.tsx'),[]);
});
test('whole-line commented code does not trigger implementation rules',()=>{
  assert.deepEqual(scanText('// throw new Error("Not implemented")\n/*\nreturn mockData;\n*/','api.js'),[]);
});
test('code after a leading block comment is scanned at its original location',()=>{
  const code = '/* return mockData;\n*/ throw new Error("Not implemented");\n/* return mockData; */ return fakeData;';
  const findings = scanText(code,'api.js');
  assert.deepEqual(findings.map(({rule,line,column})=>[rule,line,column]),[['UK001',2,4],['UK004',3,24]]);
});
test('accurate line/column and stable fingerprint after inserted preceding lines',()=>{
  const a=scanText('  throw new Error("not implemented");','a.js')[0];
  const b=scanText('\n\n  throw new Error("not implemented");','a.js')[0];
  assert.equal(a.line,1);assert.equal(a.column,3);assert.equal(b.line,3);assert.equal(a.id,b.id);
});
test('duplicate matches have unique fingerprints',()=>{
  const items=scanText('return mockData;\nreturn mockData;','a.js');
  assert.equal(items.length,2); assert.notEqual(items[0].id,items[1].id);
});
test('rule set is extension scoped',()=>assert.deepEqual(scanText('return mockData;','notes.md'),[]));
test('text scans accept an allowlist and an exclusion list',()=>{
  const source='return mockData;\nreturn res.sendStatus(501);';
  assert.deepEqual(scanText(source,'api.js',{rules:['UK010','UK004'],ignoreRules:['UK004']}).map(f=>f.rule),['UK010']);
  assert.throws(()=>scanText(source,'api.js',{rules:['UK999']}),/Unknown rule ID/);
  assert.throws(()=>scanText(source,'api.js',{rules:['UK010'],ignoreRules:['UK010']}),/No rules selected/);
});

async function temp(t){
  const root=await mkdtemp(path.join(tmpdir(),'unstubkit-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  return root;
}
test('scan excludes hidden, dependency, test, oversized, binary and user-excluded paths',async t=>{
  const root=await temp(t);
  for(const dir of ['src','node_modules','tests','.git','skip','public'])await mkdir(path.join(root,dir));
  for(const file of ['src/a.js','node_modules/b.js','tests/c.js','.git/d.js','skip/e.js','public/f.js','src/app.test.ts'])await writeFile(path.join(root,file),'return mockData;');
  await writeFile(path.join(root,'src/large.js'),'x'.repeat(200));
  await writeFile(path.join(root,'src/binary.js'),Buffer.from([0,1,2]));
  await writeFile(path.join(root,'src/image.png'),'Lorem ipsum');
  const r=await scanProject(root,{maxBytes:100,exclude:['skip']});
  assert.equal(r.stats.filesScanned,2);assert.equal(r.findings.length,2);
  assert.equal(r.stats.skippedLarge,1);assert.equal(r.stats.skippedBinary,1);
  assert.ok(r.findings.some(f=>f.file==='public/f.js'));
  const included=await scanProject(root,{includeTests:true,maxBytes:100,exclude:['skip']});
  assert.equal(included.stats.filesScanned,4);
});
test('symlinks are not traversed',async t=>{
  const root=await temp(t);
  const other=await temp(t);
  await writeFile(path.join(other,'secret.js'),'return mockData;');
  try{await symlink(other,path.join(root,'linked'),'junction');}catch(e){if(e.code==='EPERM'){t.skip('Symlink creation not permitted');return;}throw e;}
  const r=await scanProject(root);assert.equal(r.stats.skippedSymlinks,1);assert.equal(r.findings.length,0);
});
test('only files covered by the selected rules count as scanned',async t=>{
  const root=await temp(t);
  await writeFile(path.join(root,'page.html'),'<p>Coming soon</p>');
  await writeFile(path.join(root,'route.ts'),'export function GET() {}');
  const report=await scanProject(root,{rules:['UK021']});
  assert.deepEqual(report.ruleIds,['UK021']);
  assert.equal(report.stats.filesScanned,0);
  assert.equal(exitCode(report),2);
  assert.match(toText(report),/Active rules: UK021/);
  assert.match(toHTML(report),/Active rules \(1\): UK021/);
});
test('baseline recognizes existing signals and gates only new ones',async t=>{
  const root=await temp(t);
  const file=path.join(root,'app.js');
  await writeFile(file,'throw new Error("Not implemented");');
  const first=await scanProject(root);
  assert.equal(exitCode(first,'high'),1);
  const baseline=makeBaseline(first);
  await writeFile(file,'\nthrow new Error("Not implemented");\nreturn mockData;');
  const second=await scanProject(root,{baseline});
  assert.equal(second.summary.known,1);assert.equal(second.summary.new,1);
  assert.equal(exitCode(second,'high'),0);assert.equal(exitCode(second,'medium'),1);
  await writeFile(file,'return mockData;');
  const third=await scanProject(root,{baseline});
  assert.equal(third.summary.baselineNotObserved,1);
});
test('malformed baselines are rejected',()=>{
  for(const baseline of [{},{schemaVersion:2,tool:'UnstubKit',findings:[]},{schemaVersion:1,tool:'UnstubKit',findings:['oops']}])assert.throws(()=>validateBaseline(baseline),/Invalid/);
});
test('report escapes HTML and GitHub workflow commands, with no source excerpts',async t=>{
  const root=await temp(t);
  await writeFile(path.join(root,'safe.js'),'return mockData; // SOURCE_SECRET_123');
  const report=await scanProject(root);
  assert.ok(!JSON.stringify(report).includes('SOURCE_SECRET_123'));
  assert.ok(!toText(report).includes('SOURCE_SECRET_123'));
  report.findings[0].file='evil<svg onload=alert(1)>:\n::error::hi,%.js';
  const html=toHTML(report);
  assert.ok(!html.includes('evil<svg'));assert.ok(html.includes('&lt;svg'));
  const gh=toGitHub(report);
  assert.ok(!gh.includes('\n::error::hi'));assert.ok(gh.includes('%0A'));assert.ok(gh.includes('%25'));
});
test('error status is distinct from policy failures',()=>{
  assert.equal(exitCode({errors:[{}],findings:[]},'none'),2);
  assert.throws(()=>makeBaseline({errors:[{}],findings:[]}),/incomplete/);
});
