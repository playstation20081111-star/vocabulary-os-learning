# Vocabulary OS — AI and development tools

Updated: 2026-12-18. No credentials or tokens are stored here.

## Machine snapshot

- OS: Windows 11 Pro, build family `10.0.26200`.
- RAM: 6,016 MB visible to Windows. A recent snapshot during a heavy build/test run showed about 589 MB free; after the run, about 2,066 MB was free. These values vary with open apps.
- GPU/VRAM: not measured in this handoff. Do not download local model weights until GPU and available disk/RAM are checked.
- Disk: not recorded.

## Installed development CLIs

| Tool | Detected version/state | Notes |
| --- | --- | --- |
| Node.js | `v24.16.0` | Meets current project requirement; deployment notes say Node 20+. |
| npm | `11.13.0` | Required package manager. |
| Git | `2.56.1.windows.2` | Branch at handoff is `main`. |
| Python | `3.12.10` | Available; not needed for the app build. |
| Codex CLI | `0.174.0` | Installed globally. |
| Claude Code | `2.1.181` | Installed globally. |
| GitHub Copilot CLI | `1.0.127` | Installed globally from npm. GitHub sign-in was not verified; do not assume it is authenticated. |
| GitHub CLI (`gh`) | Not found | No GitHub CLI token status available. |
| Gemini CLI | Not found | A local `gemini-cli/` directory exists in the project root, but it is an untracked source checkout, not proof that Gemini CLI is installed or authenticated. Do not delete or include its entire source tree in an external prompt. |
| OpenCode | Not found | Free model availability varies and requires a provider connection. |
| Ollama | Not found | No local model runtime or weights were installed. |

## AI access notes

- The official Gemini CLI announcement says free and individual account requests moved to Antigravity CLI on 2026-06-18; enterprise/API access remains a separate case: [Gemini CLI transition notice](https://github.com/google-gemini/gemini-cli/discussions/28017).
- GitHub documents Copilot CLI installation via npm/WinGet and says Node 22+ is required for npm: [Copilot CLI install](https://docs.github.com/en/copilot/how-tos/copilot-cli/set-up-copilot-cli/install-copilot-cli). The $0 Copilot Free tier is listed on [GitHub Copilot plans](https://github.com/features/copilot/plans); confirm current account eligibility/usage limits before planning work around it.
- OpenCode is a client/harness; free models and provider access can change. Its documentation defines free models by zero input price and notes that the Console provider requires sign-in or an API key: [OpenCode model catalog](https://opencode.ai/docs/models/), [providers](https://opencode.ai/docs/providers/).
- Built-in Codex subagents were used for independent read-only architecture and QA reviews. Their concrete findings are in `docs/AI_HANDOFF.md`.
- No account secrets, passwords, codes, or API tokens belong in these files.
