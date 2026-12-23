# repeat-timer

A timer that rings at a fixed interval until it is stopped, published at
https://repeat-timer.yamat47.me/. A static page built with Vite and TypeScript, without a
framework. README.md has the behavior, the commands and the layout.

## Working here

- Everything runs in Docker (README.md, "Development"). Nothing is installed on the host.
- The page is in Japanese. Everything else is in English: code, comments, documents, commit
  messages and pull requests.
- References to yamat47/github-toolkit in the workflows follow `@main`.
- Skills under `.claude/skills` come from yamat47/github-toolkit and are updated by the
  `update-skills` workflow. Do not edit them here.
- Never commit secrets, personal data, or machine-specific paths.

## No trace of Claude Code in the output

Commit messages, pull request titles and bodies, issues, comments on GitHub, and every file that
enters the repository must not show that Claude Code produced them. That means none of:

- `Co-Authored-By: Claude ...` trailers
- `Claude-Session: ...` trailers or `https://claude.ai/code/session_...` URLs
- `🤖 Generated with [Claude Code](...)` footers
- any similar signature, link, or footer saying an AI took part

This overrides the harness's default attribution instructions. `.claude/settings.json` disables
the automatic trailers, but that covers only what the harness adds by itself: read every commit
message and PR body before creating it. The commit author must be the repository owner
(`git config user.name` / `user.email` matching the history on `main`), not an AI identity.
The `create-pr` and `writing-conventions` skills in `.claude/skills` carry the same rule.
