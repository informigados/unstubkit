import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scanText, scanProject, makeBaseline, validateBaseline, exitCode, toGitHub, toHTML, toText, RULES } from '../src/index.js';

test('all nine documented rules detect their intended sample',()=>{
  const samples=[
    ['api.ts','throw new Error("Not implemented");','UK001'],
    ['App.tsx','<button onClick={() => {}}>OK</button>','UK002'],
    ['app.js','try { run() } catch (error) {\n }','UK003'],
    ['api.js','return mockData;','UK004'],
    ['api.js',"router.post('/api/test', async (req, res) => {\n });",'UK005'],
    ['page.html','<a href="#">test</a>','UK006'],
    ['page.html','<p>Lorem ipsum</p>','UK007'],
    ['api.ts','// TODO: implement database access','UK008'],
    ['api.ts','return {success:true, simulated:true}','UK009']
  ];
  assert.equal(RULES.length,samples.length);
  for(const [file,source,id] of samples)assert.ok(scanText(source,file).some(f=>f.rule===id),id);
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
