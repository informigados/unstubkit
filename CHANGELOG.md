# 📝 Changelog

[![Version 1.1.0](https://img.shields.io/badge/version-1.1.0-2563eb)](README.md)

## 1.1.0 — Expanded rule catalog

- Expanded from 9 to 21 rules, covering empty DOM, React, Vue, Svelte, and Next.js callbacks, HTTP 501 responses, ignored promise rejections, and placeholder links, messages, endpoints, and images.
- Added repeatable `--rule` and `--ignore-rule` options for scans, baselines, and rule listings. The JavaScript API supports the same selection.
- Added `rules --format json` with supported extensions and path scope. Scan reports include the active rule IDs.
- Kept the baseline format and original rule fingerprints compatible with 1.0.0. Findings from the new rules are new to existing baselines.
- Updated the bilingual documentation, GitHub Actions example, and demonstration reports.

## 1.0.0 — Initial release

- Nine documented static review rules covering unfinished implementation signals.
- CLI and JavaScript API.
- Severity thresholds and baseline-based new-signal gating.
- Plain-text, JSON, standalone HTML and GitHub annotation output.
- Configurable scan exclusions, file limits and test/example scope.
- Automated tests, demo project, English and Brazilian Portuguese documentation, and CI workflow.
