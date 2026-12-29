#!/usr/bin/env node
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { scanProject, makeBaseline, validateBaseline, exitCode, toText, toGitHub, toHTML, selectRules, VERSION } from '../src/index.js';

const HELP = `UnstubKit ${VERSION} — find unfinished work before you ship.

Usage:
  unstubkit scan [directory] [options]
  unstubkit baseline [directory] --output <file> [options]
  unstubkit rules [--format <text|json>] [--rule <ID>] [--ignore-rule <ID>]
  unstubkit --help | --version

Scan options:
  --format <text|json|html|github>   Output format (default: text)
  --output <file>                   Write instead of printing to stdout
  --baseline <file>                 Compare against an existing baseline
  --fail-on <none|low|medium|high>  Exit 1 for NEW signals at or above level
                                    (default: none)
  --include-tests                   Include test, example and docs paths
  --exclude <path-or-name>          Exclude relative path or folder/file name;
                                    repeat flag as needed
  --max-kb <integer>                Maximum input file size in KiB (default: 512)
  --rule <ID>                       Run only selected rules; repeat as needed
  --ignore-rule <ID>                Skip selected rules; repeat as needed
  --force                           Replace existing output file (off by default)

Baseline options: --output, --include-tests, --exclude, --max-kb,
                  --rule, --ignore-rule, --force.
Use the same scope and rule selection for a baseline and future scans.
Exit codes: 0 = scan complete / gate passed, 1 = gate failed, 2 = error or empty scan.
`;

function parse(args) {
  const command = args[0];
  if (!['scan','baseline','rules'].includes(command)) throw new Error('Unknown command. Use --help.');
  const opts={command, directory:'.', format:'text', failOn:'none', exclude:[], maxBytes:512*1024, rules:[], ignoreRules:[]};
  const formats = command === 'rules' ? ['text','json'] : ['text','json','html','github'];
  let gotDirectory=false;
  for(let i=1;i<args.length;i++){
    const arg=args[i];
    if(command==='rules'&&!['--format','--rule','--ignore-rule'].includes(arg)) throw new Error('Invalid argument for rules: '+arg);
    if(!arg.startsWith('-')){
      if(gotDirectory) throw new Error('Only one scan directory may be provided.');
      opts.directory=arg;gotDirectory=true;continue;
    }
    if(arg==='--include-tests'){opts.includeTests=true;continue}
    if(arg==='--force'){opts.force=true;continue}
    if(!['--format','--output','--baseline','--fail-on','--exclude','--max-kb','--rule','--ignore-rule'].includes(arg)) throw new Error('Unknown option: '+arg);
    const val=args[++i];
    if(!val||val.startsWith('--')) throw new Error('Missing value for '+arg);
    if(command==='baseline'&&['--format','--baseline','--fail-on'].includes(arg)) throw new Error(arg+' is not valid for baseline.');
    if(arg==='--format'){if(!formats.includes(val))throw new Error('Invalid format.');opts.format=val;}
    else if(arg==='--fail-on'){if(!['none','low','medium','high'].includes(val))throw new Error('Invalid failure threshold.');opts.failOn=val;}
    else if(arg==='--output')opts.output=val;
    else if(arg==='--baseline')opts.baselineFile=val;
    else if(arg==='--rule')opts.rules.push(val);
    else if(arg==='--ignore-rule')opts.ignoreRules.push(val);
    else if(arg==='--exclude'){
      const p=val.replace(/\\/g,'/').replace(/^\.\//,'').replace(/\/+$/,'');
      if(!p||p==='.'||p.startsWith('/')||/^[a-z]:/i.test(p)||p.split('/').includes('..'))throw new Error('Exclusion must be a relative path or name.');
      opts.exclude.push(p);
    }else if(arg==='--max-kb'){
      if(!/^\d+$/.test(val)||!Number.isSafeInteger(Number(val))||Number(val)<1||Number(val)>10240)throw new Error('--max-kb must be between 1 and 10240.');
      opts.maxBytes=Number(val)*1024;
    }
  }
  if(command==='baseline'&&!opts.output)throw new Error('Baseline requires --output <file>.');
  if(opts.baselineFile&&opts.output&&path.resolve(opts.baselineFile)===path.resolve(opts.output))throw new Error('Output must not be the input baseline.');
  return opts;
}

async function writeReport(dest, data, force) {
  await writeFile(dest,data,{encoding:'utf8',flag:force?'w':'wx'});
  process.stderr.write('Saved output.\n');
}

async function guardBaselineOutput(baselineFile, output) {
  const baselineInfo = await stat(baselineFile, {bigint: true});
  let outputInfo;
  try {
    outputInfo = await stat(output, {bigint: true});
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  if (baselineInfo.dev === outputInfo.dev && baselineInfo.ino === outputInfo.ino) {
    throw new Error('Output must not be the input baseline.');
  }
}

async function main(){
  const args=process.argv.slice(2);
  if(args.length===0||args.includes('--help')||args.includes('-h')){process.stdout.write(HELP);return 0;}
  if(args.length===1&&(args[0]==='--version'||args[0]==='-v')){process.stdout.write(VERSION+'\n');return 0;}
  const opts=parse(args);
  if(opts.command==='rules'){
    const rules = selectRules(opts);
    if (opts.format === 'json') {
      const catalog = rules.map(({id, severity, name, hint, extensions, scope}) => ({id, severity, name, hint, extensions, scope}));
      process.stdout.write(JSON.stringify(catalog, null, 2)+'\n');
    } else {
      for (const rule of rules) process.stdout.write(`${rule.id} [${rule.severity}] ${rule.name}\n  ${rule.hint}\n`);
    }
    return 0;
  }
  if (opts.force && opts.baselineFile && opts.output) await guardBaselineOutput(opts.baselineFile, opts.output);
  const baseline=opts.baselineFile?validateBaseline(JSON.parse((await readFile(opts.baselineFile,'utf8')).replace(/^\uFEFF/,''))):null;
  const report=await scanProject(opts.directory,{...opts,baseline});
  if(opts.command==='baseline'){
    const captured=makeBaseline(report);
    await writeReport(opts.output,JSON.stringify(captured,null,2)+'\n',opts.force);
    process.stdout.write(`Captured ${captured.findings.length} observed signals from ${report.stats.filesScanned} files.\n`);
    return 0;
  }
  const data=opts.format==='json'?JSON.stringify(report,null,2)+'\n':opts.format==='html'?toHTML(report):opts.format==='github'?toGitHub(report):toText(report);
  if(opts.output)await writeReport(opts.output,data,opts.force);else process.stdout.write(data);
  return exitCode(report,opts.failOn);
}

try{process.exitCode=await main();}
catch(error){const msg=String(error?.message??error).replace(/[\u0000-\u001f\u007f-\u009f]/g,' ');process.stderr.write('UnstubKit: '+msg+'\n');process.exitCode=2;}
