// Rules are transparent heuristics, not an AST parser or runtime verifier.
const javascript = ['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'mts', 'cts'];
const script = [...javascript, 'vue', 'svelte'];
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
  },
  {
    id: 'UK010', severity: 'high', name: 'HTTP 501 response',
    hint: 'Verify that this endpoint intentionally reports unsupported functionality or implement the response.',
    extensions: script,
    pattern: /\b(?:res|response)\s*\.\s*(?:status|sendStatus)\s*\(\s*501\s*\)/g
  },
  {
    id: 'UK011', severity: 'high', name: 'Empty DOM event listener',
    hint: 'Implement the listener or remove its registration until the event has a purpose.',
    extensions: script,
    pattern: /\.\s*addEventListener\s*\(\s*(['"])[\w:-]{1,64}\1\s*,\s*(?:async\s+)?(?:\([^{};]{0,100}\)\s*=>|[\w$]+\s*=>|function\s*[\w$]*\([^{};]{0,100}\))\s*\{\s*\}\s*(?=[,)])/g
  },
  {
    id: 'UK012', severity: 'medium', name: 'Empty React effect',
    hint: 'Implement the effect and any cleanup, or remove the unused hook.',
    extensions: javascript,
    pattern: /\b(?:useEffect|useLayoutEffect)\s*\(\s*\(\s*\)\s*=>\s*\{\s*\}\s*(?=[,)])/g
  },
  {
    id: 'UK013', severity: 'high', name: 'Empty Vue event directive',
    hint: 'Connect the directive to a Vue handler or remove the binding.',
    extensions: ['vue'],
    pattern: /<[a-zA-Z][\w.:-]{0,79}(?=\s)(?:[^<>"']|"[^"<>]*"|'[^'<>]*'){0,500}?\s(?:@|v-on:)[\w:-]+(?:\.[\w-]+)*\s*=\s*(['"])\s*\1/g
  },
  {
    id: 'UK014', severity: 'high', name: 'Empty Svelte event callback',
    hint: 'Connect the Svelte event to real behavior or remove the binding.',
    extensions: ['svelte'],
    pattern: /<[a-zA-Z][\w.:-]{0,79}(?=\s)(?:[^<>"']|"[^"<>]*"|'[^'<>]*'){0,500}?\s(?:on:[\w:-]+(?:\|[\w-]+)*|on[a-z][a-z0-9]*)\s*=\s*\{\s*(?:async\s+)?(?:\([^{};]{0,100}\)|[\w$]+)\s*=>\s*\{\s*\}\s*\}/g
  },
  {
    id: 'UK015', severity: 'low', name: 'No-op anchor destination',
    hint: 'Give the link a destination or use a button for an action.',
    extensions: markup,
    pattern: /<a(?=\s)(?:[^<>"']|"[^"<>]*"|'[^'<>]*'){0,500}?\shref\s*=\s*(?:(['"])\s*javascript:\s*void\s*(?:\(\s*0\s*\)|\s+0)\s*;?\s*\1|\{\s*(['"])\s*javascript:\s*void\s*(?:\(\s*0\s*\)|\s+0)\s*;?\s*\2\s*\})/gi
  },
  {
    id: 'UK016', severity: 'medium', name: 'Placeholder alert',
    hint: 'Replace the alert with working behavior or explicitly disable the unavailable action.',
    extensions: script,
    pattern: /(?<![\w$.])(?:window\s*\.\s*)?alert\s*\(\s*(['"`])\s*(?:coming soon|not (?:yet )?implemented|feature not available yet|em breve|ainda não implementad[oa])\s*[.!…]*\s*\1\s*\)/gi
  },
  {
    id: 'UK017', severity: 'low', name: 'Coming-soon UI copy',
    hint: 'Confirm this visible placeholder reflects the intended release scope.',
    extensions: markup,
    pattern: /<(button|a|p|span|h[1-6])(?=[\s>])(?:[^<>"']|"[^"<>]*"|'[^'<>]*'){0,500}>\s*(?:coming soon|em breve)\s*[.!…]*\s*<\/\1\s*>/gi
  },
  {
    id: 'UK018', severity: 'medium', name: 'Example domain in HTTP request',
    hint: 'Check that this request uses the intended service URL before shipping.',
    extensions: script,
    pattern: /\b(?:fetch|axios(?:\.(?:get|post|put|patch|delete|head|options))?)\s*\(\s*(['"`])https?:\/\/(?:[a-z\d-]+\.)*(?:example\.(?:com|org|net)|[a-z\d-]+\.invalid)(?=(?::\d{1,5})?(?:[\/?#]|\1))/gi
  },
  {
    id: 'UK019', severity: 'medium', name: 'Ignored promise rejection',
    hint: 'Handle or surface the rejected promise, or verify that ignoring it is intentional.',
    extensions: script,
    pattern: /\.\s*catch\s*\(\s*(?:async\s+)?(?:\([^{};]{0,100}\)\s*=>|[\w$]+\s*=>|function\s*[\w$]*\([^{};]{0,100}\))\s*\{\s*\}\s*\)/g
  },
  {
    id: 'UK020', severity: 'low', name: 'Placeholder image service',
    hint: 'Replace the temporary image with the intended asset or confirm it is part of the design.',
    extensions: markup,
    pattern: /<(?:img|Image)(?=\s)(?:[^<>"']|"[^"<>]*"|'[^'<>]*'){0,500}?\ssrc\s*=\s*(?:\{\s*)?(['"`])(?:https?:)?\/\/(?:placehold\.co|via\.placeholder\.com|picsum\.photos)(?=(?::\d{1,5})?(?:[\/?#]|\1))/gi
  },
  {
    id: 'UK021', severity: 'high', name: 'Empty Next.js App Router handler',
    hint: 'Return a real response from the route handler or remove the export until it is ready.',
    extensions: ['js', 'ts'],
    scope: 'Next.js app/**/route.js or app/**/route.ts',
    pathPattern: /(?:^|\/)app\/(?:[^/]+\/)*route\.(?:js|ts)$/,
    pattern: /\bexport\s+(?:(?:async\s+)?function\s+(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s*\([^{};]{0,180}\)(?:\s*:\s*(?:Promise\s*<\s*(?:Response|NextResponse|void)\s*>|Response|NextResponse|void))?|const\s+(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s*=\s*(?:async\s+)?(?:\([^{};]{0,180}\)|[\w$]+)\s*=>)\s*\{\s*\}/g
  }
];

export const EXTENSIONS = new Set(all);
export const SEVERITIES = ['low', 'medium', 'high'];

export function selectRules({rules = [], ignoreRules = []} = {}) {
  const known = new Set(RULES.map(rule => rule.id));
  for (const ids of [rules, ignoreRules]) {
    if (!Array.isArray(ids)) throw new Error('Rule selections must be arrays of IDs.');
    for (const id of ids) {
      if (typeof id !== 'string' || !known.has(id)) throw new Error(`Unknown rule ID: ${String(id)}`);
    }
  }
  const included = new Set(rules);
  const ignored = new Set(ignoreRules);
  const active = RULES.filter(rule => (!included.size || included.has(rule.id)) && !ignored.has(rule.id));
  if (!active.length) throw new Error('No rules selected.');
  return active;
}
