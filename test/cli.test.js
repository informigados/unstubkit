import test from 'node:test';
import assert from 'node:assert/strict';
import { link, mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/unstubkit.js',import.meta.url));
const run = (...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
async function temp(t){const root=await mkdtemp(path.join(tmpdir(),'unstubkit-cli-'));t.after(()=>rm(root,{recursive:true,force:true}));return root;}

test('help, version and rules',()=>{
  assert.match(run('--help').stdout,/Usage:/);
  assert.equal(run('--version').stdout.trim(),'1.1.0');
  assert.match(run('rules').stdout,/UK021/);
  const catalog=JSON.parse(run('rules','--format','json','--rule','UK021').stdout);
  assert.deepEqual(catalog.map(rule=>rule.id),['UK021']);
  assert.deepEqual(catalog[0].extensions,['js','ts']);
  assert.match(catalog[0].scope,/Next\.js/);
  assert.equal(JSON.parse(run('rules','--format','json','--ignore-rule','UK021').stdout).length,20);
});
test('CLI JSON, HTML, GitHub output and gating',async t=>{
  const root=await temp(t);await writeFile(path.join(root,'a.js'),'throw new Error("not implemented");');
  const json=run('scan',root,'--format','json','--fail-on','high');
  assert.equal(json.status,1);assert.equal(JSON.parse(json.stdout).summary.high,1);
  const html=run('scan',root,'--format','html');assert.equal(html.status,0);assert.match(html.stdout,/<!doctype html>/);
  const github=run('scan',root,'--format','github');assert.match(github.stdout,/::error file=a.js,line=1,col=1/);
});
test('baseline CLI and safe output overwrite',async t=>{
  const root=await temp(t);await writeFile(path.join(root,'a.js'),'return mockData;');
  const baseline=path.join(root,'baseline.json');
  assert.equal(run('baseline',root,'--output',baseline).status,0);
  assert.equal(run('baseline',root,'--output',baseline).status,2);
  assert.equal(run('scan',root,'--baseline',baseline,'--fail-on','low').status,0);
  const output=path.join(root,'report.html');
  assert.equal(run('scan',root,'--format','html','--output',output).status,0);
  const old=await readFile(output,'utf8');
  assert.equal(run('scan',root,'--format','json','--output',output).status,2);
  assert.equal(await readFile(output,'utf8'),old);
  assert.equal(run('scan',root,'--format','html','--output',output,'--force').status,0);
  assert.equal(run('scan',root,'--baseline',baseline,'--output',baseline,'--force').status,2);
  const alias=path.join(root,'baseline-alias.json');
  const baselineContents=await readFile(baseline,'utf8');
  await link(baseline,alias);
  assert.equal(run('scan',root,'--baseline',baseline,'--output',alias,'--force').status,2);
  assert.equal(await readFile(baseline,'utf8'),baselineContents);
  await writeFile(baseline,'\uFEFF'+baselineContents);
  assert.equal(run('scan',root,'--baseline',baseline,'--fail-on','low').status,0);
});
test('invalid commands and inputs fail with exit code 2',async t=>{
  const root=await temp(t);
  for(const args of [['nope'],['scan',root,'--format','xml'],['scan',root,'--max-kb','bad'],['scan',root,'--exclude','../'],['baseline',root],['scan',path.join(root,'missing')]])
    assert.equal(run(...args).status,2,args.join(' '));
  for(const args of [['rules','--format','html'],['rules','--ignore-rule','UK999'],['scan',root,'--rule','UK010','--ignore-rule','UK010'],['baseline',root,'--rule']])
    assert.equal(run(...args).status,2,args.join(' '));
});
test('baseline capture and scans share the same rule selection',async t=>{
  const root=await temp(t);
  await writeFile(path.join(root,'api.js'),'return mockData;\nreturn res.sendStatus(501);');
  const baseline=path.join(root,'baseline.json');
  assert.equal(run('baseline',root,'--output',baseline,'--rule','UK010').status,0);
  assert.equal(JSON.parse(await readFile(baseline,'utf8')).findings.length,1);
  const scan=run('scan',root,'--baseline',baseline,'--format','json','--fail-on','low','--ignore-rule','UK004');
  assert.equal(scan.status,0);
  assert.deepEqual(JSON.parse(scan.stdout).findings.map(({rule,status})=>[rule,status]),[['UK010','known']]);
});
test('empty scans exit 2 and cannot create a baseline',async t=>{
  const root=await temp(t);
  const result=run('scan',root,'--format','json','--fail-on','high');
  assert.equal(result.status,2);
  assert.equal(JSON.parse(result.stdout).stats.filesScanned,0);
  assert.equal(run('baseline',root,'--output',path.join(root,'baseline.json')).status,2);
});
