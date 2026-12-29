// Rules are transparent heuristics, not an AST parser or runtime verifier.
const script = ['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'mts', 'cts', 'vue', 'svelte'];
const markup = ['html', 'htm', 'jsx', 'tsx', 'vue', 'svelte', 'php'];
const code = [...script, 'php'];
const all = [...new Set([...code, ...markup])];

export const RULES = [
  {
    id: 'UK001', severity: 'high', name: 'Explicit unimplemented code',
    hint: 'Implement the missing behavior or remove the unfinished entry point.',
    extensions: code,
    pattern: /\bthrow\s+new\s+(?:Error|TypeError|Exception|RuntimeException|LogicException)\s*\(\s*['"`][^'"`\r\n]{0,100}\b(?:not\s+(?:yet\s+)?implemented|unimplemented|implement\s+me|não\s+implementad[oa])\b/gi
  },
  {
    id: 'UK002', severity: 'high', name: 'Empty UI event callback',
    hint: 'Connect the event to real behavior; check if the control should be disabled until implemented.',
    extensions: script,
    pattern: /\bon(?:Click|Submit|Change|Press|Save|Delete|Confirm)\s*=\s*\{\s*(?:(?:async\s+)?(?:\([^{};]{0,100}\)|[\w$]+)\s*=>\s*|(?:async\s+)?function\s*\([^{};]{0,100}\)\s*)\{\s*\}\s*\}/g
  },
  {
    id: 'UK003', severity: 'medium', name: 'Empty error handler',
    hint: 'Check whether errors need to be surfaced, logged or recovered from.',
    extensions: code,
    pattern: /\bcatch\s*(?:\([^{};]{0,100}\))?\s*\{\s*\}/g
  },
  {
    id: 'UK004', severity: 'medium', name: 'Mock data returned',
    hint: 'Verify that the response is connected to the intended production data source.',
    extensions: script,
    pattern: /\b(?:return\s+|(?:res|response|NextResponse)\.(?:json|send)\s*\(\s*)(?:mockData|fakeData|dummyData|placeholderData|sampleData|mockResponse|fakeResponse|fixtureData)\b/g
  },
  {
    id: 'UK005', severity: 'high', name: 'Empty HTTP route callback',
    hint: 'Implement the handler or remove the exposed route until it is ready.',
    extensions: script,
    pattern: /\b(?:app|router|server)\.(?:get|post|put|patch|delete|all)\s*\(\s*['"`][^'"`\r\n]{1,160}['"`]\s*,\s*(?:(?:async\s+)?\([^{};]{0,100}\)\s*=>\s*|(?:async\s+)?function\s*\([^{};]{0,100}\)\s*)\{\s*\}\s*\)/g
  },
  {
    id: 'UK006', severity: 'low', name: 'Placeholder link',
    hint: 'Check that this anchor navigates or has a real action. An intentional hash link may be fine.',
    extensions: markup,
    pattern: /<a\b[^<>]{0,500}\s+href\s*=\s*(?:["']#?["']|\{\s*["']#?["']\s*\})/gi
  },
  {
    id: 'UK007', severity: 'low', name: 'Placeholder content',
    hint: 'Replace placeholder copy with final content or confirm it is intentional.',
    extensions: all,
    pattern: /\blorem\s+ipsum\b/gi
  },
  {
    id: 'UK008', severity: 'medium', name: 'Unfinished implementation marker',
    hint: 'Review the noted missing behavior and decide whether it belongs in the release.',
    extensions: all,
    comments: true,
    pattern: /(?:\/\/|\/\*|<!--|^\s*\*)\s*(?:TODO|FIXME|HACK)\s*[:\-]?\s*(?:implement|wire\b|connect|replace|finish|add\s+(?:real|actual)|remove\s+(?:mock|fake|dummy)|implementar|conectar|finalizar)\b[^\r\n]*/gim
  },
  {
    id: 'UK009', severity: 'medium', name: 'Hard-coded simulated response',
    hint: 'Confirm the success result reflects a completed operation, not a simulation.',
    extensions: script,
    pattern: /\b(?:return\s+|(?:res|response|NextResponse)\.json\s*\(\s*)\{\s*(?:["']?(?:simulated|mock|fake)["']?\s*:\s*true\b|["']?success["']?\s*:\s*true\s*,\s*["']?(?:simulated|mock|fake)["']?\s*:\s*true\b)/gi
  }
];

export const EXTENSIONS = new Set(all);
export const SEVERITIES = ['low', 'medium', 'high'];
