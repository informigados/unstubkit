import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { scanProject, toHTML } from '../src/index.js';
import { fileURLToPath } from 'node:url';

test('standalone HTML filtering logic: search, severity, status, no results', async()=>{
  const root=fileURLToPath(new URL('../examples/demo/',import.meta.url));
  const report=await scanProject(root);
  // Exercise the actual emitted script with a minimal DOM double. This tests
  // filter behavior, not browser rendering or visual compatibility.
  report.findings[0].status='known';
  const html=toHTML(report);
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const rows=report.findings.map(f=>({dataset:{severity:f.severity,status:f.status},textContent:f.title+' '+f.file+' '+f.rule,hidden:false}));
  const field=()=>({value:'',events:{},addEventListener(event,cb){this.events[event]=cb}});
  const elements={search:field(),severity:field(),status:field(),count:{textContent:''},empty:{hidden:true}};
  vm.runInNewContext(script,{document:{getElementById:key=>elements[key],querySelectorAll:()=>rows}});
  const change=(id,value,event)=>{elements[id].value=value;elements[id].events[event]()};
  change('severity','high','change');
  assert.equal(rows.filter(r=>!r.hidden).length,4);
  change('search','api.js','input');
  assert.equal(rows.filter(r=>!r.hidden).length,2);
  change('search','no-match','input');
  assert.equal(elements.empty.hidden,false);
  change('search','','input');
  change('severity','','change');
  change('status','known','change');
  assert.equal(rows.filter(r=>!r.hidden).length,1);
  assert.equal(elements.count.textContent,'1 of 15 findings');
  assert.equal(elements.empty.hidden,true);
});
