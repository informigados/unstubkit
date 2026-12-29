# 🤝 Contributing to UnstubKit

[![Node.js 22 or newer](https://img.shields.io/badge/Node.js-22%2B-43853d?logo=node.js&logoColor=white)](README.md#-quick-start)

Contributions are welcome, especially focused rule improvements with sample matches and tests for false positives.

1. Fork the repository and create a branch.
2. Run `npm ci` and `npm test`.
3. Add a focused test in `test/` for changed behavior.
4. Keep rules deterministic, local, extension-scoped and documented.
5. Update both READMEs if the public interface changes.
6. Open a pull request describing the rule, an example that should match, an example that should not match, and any known limitations.

Do not add code execution, telemetry, network access, anonymous "readiness scores" or required paid services to the scanner. Keep the core dependency-free unless a compelling proposal is discussed first.

Please do not submit private source code or real secrets in issues or test cases.
