# 🔎 UnstubKit

[![Version 1.0.0](https://img.shields.io/badge/version-1.0.0-2563eb)](https://github.com/informigados/unstubkit/releases/tag/v1.0.0)
[![CI](https://github.com/informigados/unstubkit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/informigados/unstubkit/actions/workflows/ci.yml)
[![Node.js 22 or newer](https://img.shields.io/badge/Node.js-22%2B-43853d?logo=node.js&logoColor=white)](#-quick-start)
[![MIT license](https://img.shields.io/badge/license-MIT-64748b)](LICENSE)

**Find unfinished work before you ship.**

UnstubKit is a small, local static analyzer that flags suspicious implementation gaps in web projects: empty event handlers, mock responses, placeholder links, unfinished routes, and similar signals. It is built for AI-assisted development, but works without AI, API keys, external services, or runtime npm dependencies.

[🇧🇷 Português do Brasil](README.pt-BR.md) · [Rules](#-rules) · [Demo output](docs/demo-output.txt) · [Contributing](CONTRIBUTING.md)

## 🧭 Why UnstubKit?

UnstubKit flags unfinished features that can survive a visual review, such as a polished button with an empty click handler.

- **Read-only scanning:** no project code is executed or edited.
- **Actionable findings:** a rule, severity, relative file, line, column, and next step.
- **Baseline-based adoption:** record existing signals and gate only new ones in CI.
- **Portable reports:** text, JSON, standalone HTML with search and filters, and GitHub workflow annotations.
- **Zero runtime dependencies:** Node.js alone; no account or external processing.

These are review leads, not a security audit, a test suite, or proof of completeness.

## 🚀 Quick start

Requires Node.js 22 or newer. Clone this repository using GitHub's **Code** menu or download its ZIP. From the repository root, run the demo or scan your own project.

```sh
node bin/unstubkit.js scan examples/demo
node bin/unstubkit.js scan /path/to/your/project
```

To install the command globally from the local checkout:

```sh
npm install -g .
unstubkit scan .
unstubkit rules
```

These commands install the CLI directly from the checkout.

### 📋 Example output

This excerpt comes from the intentionally unfinished project included in `examples/demo`.

```text
UnstubKit | unfinished-work scan

Scanned 3 files. 10 signals: 10 new, 0 known.
New by severity: 3 high / 4 medium / 3 low.
Skipped: 0 oversized, 0 non-text, 0 symlinks, 0 excluded paths.

[LOW / new] UK007 Placeholder content
  App.jsx:5:10
  Replace placeholder copy with final content or confirm it is intentional.
[HIGH / new] UK002 Empty UI event callback
  App.jsx:6:15
  Connect the event to real behavior; check if the control should be disabled until implemented.
```

### 📊 HTML report

```sh
unstubkit scan . --format html --output unstubkit-report.html
```

Open the file in a browser. The standalone report includes severity and status filters, search, location and remediation suggestions, light/dark styling, and no external dependencies. To see the bundled demonstration, download and open [docs/demo-report.html](docs/demo-report.html), or regenerate it from the repository with `npm run demo:html`.

### 🚦 Stop new unfinished work in CI

Capture the currently observed signals once and review the result before committing the baseline:

```sh
unstubkit baseline . --output .unstubkit-baseline.json
unstubkit scan . --baseline .unstubkit-baseline.json --fail-on high
```

A threshold of `high` fails only if a **new** high-severity signal appears. Use `medium` to gate medium and high; use `low` to gate all new signals. Known findings remain visible.

The baseline stores hashed identifiers, not source excerpts. IDs are based on the rule, relative path, matched code, starting line content and duplicate occurrence number. Inserting unrelated lines usually preserves the ID; editing the matching line, moving files or changing duplicates may create a new ID. A baseline ID not observed in a scan is not proof of resolution (the file or scope may have changed). Keep scan options consistent across runs and review baseline changes, rather than regenerating automatically in CI.

## ⌨️ Commands

| Command or option | Purpose |
| --- | --- |
| `unstubkit scan [directory]` | Scan a directory; defaults to the current directory. |
| `unstubkit baseline [directory] --output FILE` | Capture IDs from a complete, nonempty scan. |
| `unstubkit rules` | List available rules. |
| `--format text\|json\|html\|github` | Select scan output (default: text). |
| `--output FILE` | Save to a file instead of printing output. Parent directory must exist. |
| `--baseline FILE` | Mark previously observed IDs as known. |
| `--fail-on none\|low\|medium\|high` | Gate new findings (default: none). |
| `--include-tests` | Include test, demo, example, fixture and documentation paths. |
| `--exclude PATH` | Exclude a relative path or any entry with a given name; repeat as needed. No glob expansion. |
| `--max-kb N` | Input file size limit in KiB (default: 512, maximum: 10240). |
| `--force` | Explicitly permit overwriting an output file. |
| `--help` / `--version` | Display usage / version. |

Exit codes: **0** complete scan and gate passed, **1** configured gate failed, **2** tool error, incomplete scan or no supported files scanned. Output is generated before the gate's exit status; an empty scan does not silently pass.

## 📏 Rules

| ID | Severity | Signal |
| --- | --- | --- |
| UK001 | High | Explicit throw of an unimplemented-code error |
| UK002 | High | Empty JSX-style UI event callback |
| UK003 | Medium | Empty catch block |
| UK004 | Medium | Return/response using a recognized mock-data variable |
| UK005 | High | Empty Express-style HTTP route callback |
| UK006 | Low | Empty or hash-only anchor destination |
| UK007 | Low | Lorem ipsum placeholder content |
| UK008 | Medium | Comment marker explicitly indicating unfinished implementation |
| UK009 | Medium | Response object explicitly marked mock, fake or simulated |

Severity reflects review priority, not a confirmed defect. There is no synthetic "quality score."

## 🔍 Scope and limitations

- Supported file extensions: JS, JSX, TS, TSX, MJS, CJS, MTS, CTS, HTML, HTM, Vue, Svelte and PHP. Individual rules have narrower language/syntax support; there is no full framework-aware parser.
- Uses conservative regular-expression heuristics. It may miss unfinished code or flag intentional mocks, anchors, examples, inline comments and strings. It does not perform runtime/browser testing, dependency analysis, data-flow analysis or security scanning.
- Hidden paths, dependencies, common build folders, minimized JS files and common test/example/documentation paths are excluded by default. Input symlinks inside the scanned directory are not followed. Non-UTF-8, binary and oversized input files are skipped.
- It does not interpret `.gitignore`. Use explicit exclusions for additional directories or generated source. Inspect **Scan scope** in the report.
- Scan a trusted, stable local directory; avoid concurrently changing scanned files. The scanner does not execute the target's scripts or contact a network. Reports include relative paths, rule IDs, locations, and hashes; review them before sharing.
- A clean scan does not establish that an application works. Run unit, integration and end-to-end tests and review real behavior.

## 🛠️ Integration and development

```sh
npm ci
npm test
npm run demo
npm run demo:html
npm pack --dry-run
```

The repository runs CI on Linux, macOS, and Windows with Node.js 22 and 24. To use the [workflow example](examples/unstubkit-workflow.yml) in another project, copy it to `.github/workflows/unstubkit.yml` and commit the baseline you generated for that project. The workflow installs UnstubKit from the `v1.0.0` tag.

The JavaScript API is available as well:

```js
import { scanProject, toText, exitCode } from 'unstubkit';

const report = await scanProject('.', {exclude: ['generated']});
console.log(toText(report));
process.exitCode = exitCode(report, 'high');
```

## 📝 Changelog

See [CHANGELOG.md](CHANGELOG.md) for the 1.0.0 release notes.

## 👥 Authors

- [Alex Brito](https://github.com/alexbritodev)
- [INformigados](https://github.com/informigados)

## 📄 License

[MIT](LICENSE) © 2026 INformigados.
