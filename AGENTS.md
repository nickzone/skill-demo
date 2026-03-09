# AGENTS.md

## Cursor Cloud specific instructions

This is a Node.js CLI chat agent (LangChain.js + DeepSeek LLM) with dynamic skill loading from `skills/` directory.

### Services

| Service | How to run | Notes |
|---|---|---|
| CLI Agent | `npm start` or `node main.js` | Interactive REPL; requires `DEEPSEEK_API_KEY` env var |

### Key caveats

- **No lint/test/build scripts**: `package.json` only defines `start` and `dev`. There are no automated tests, no linter config, and no build step.
- **API key required**: The app needs `DEEPSEEK_API_KEY` set in the environment (or in a `.env` file) to call the DeepSeek API. Without it, LLM calls will fail.
- **Interactive stdin**: The app uses `readline` and blocks on stdin. When testing via piped input, the process will throw `ERR_USE_AFTER_CLOSE` after stdin closes — this is expected behavior, not a bug.
- **Hot reload**: Skills in `skills/<name>/SKILL.md` are watched by chokidar and hot-reloaded at runtime. No restart needed when adding/removing skills.
- Refer to `README.md` for architecture overview, SKILL.md format, and built-in commands (`/skills`, `/exit`).
