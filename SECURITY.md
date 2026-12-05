# Security Policy / Güvenlik Politikası

## Privacy & Local-First Guarantees

All plugins in this repository are designed with a **local-first, zero-telemetry** architecture:

- **No telemetry or analytics**: None of the plugins collect usage metrics, crash reports, or tracking data.
- **No hardcoded credentials**: API keys (e.g., for optional LLM endpoints in `ai-cockpit` or `obsidian-ai`) are stored locally in Obsidian's plugin `data.json` (which is gitignored) and never committed to source control.
- **Automatic secret redaction**: `ai-cockpit` includes built-in `redactSecrets()` sanitization before sending session digests to any configured LLM endpoint.
- **Local LLM support**: `obsidian-ai` defaults to local `localhost` LLM servers (Ollama / LM Studio / OpenAI-compatible).

## Supported Versions

| Version | Supported |
| ------- | --------- |
| Latest (`main` branch) | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security issue (such as unintended secret exposure, XSS/HTML injection in markdown/UI rendering, or unsafe filesystem access):

1. **Do not** open a public issue with exploit details.
2. Report privately via [GitHub Security Advisories](https://github.com/halilogia/obsidian-plugins/security/advisories/new).
3. Include the affected plugin name, reproduction steps, and impact assessment. You will receive a response as soon as possible.
