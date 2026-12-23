# repeat-timer

A timer that rings at a fixed interval until you stop it. It is a static page in Japanese that runs entirely in the browser.

https://repeat-timer.yamat47.me/

## What it does

- Rings every 1 to 180 minutes, at round clock times (10:00, 10:05) if you ask for that.
- Pauses and resumes with the time that was left. With round clock times it resumes at the next one.
- Shows the remaining time in the tab title, and keeps the screen on while it runs in browsers that have the [Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API).
- Remembers the interval, sound, number of strokes and volume in the browser.

The page has to stay open. Nothing rings while the device sleeps, and the rings missed meanwhile are skipped.

## Development

Everything runs in Docker; nothing else needs to be installed on your machine.

```sh
docker compose up
```

Open http://localhost:5173/. Edits under `src/` reload in the browser.

### Checks

```sh
docker compose run --rm app pnpm test          # unit tests (Vitest)
docker compose run --rm app pnpm lint          # Oxlint, including type-aware rules
docker compose run --rm app pnpm typecheck     # tsc
docker compose run --rm app pnpm format        # Oxfmt (format:check only reports)
docker compose run --rm app pnpm build         # production build into dist/
```

To add or update a package, run pnpm the same way, for example `docker compose run --rm app pnpm add -D <package>`. The Node.js version is set in two places that must stay equal: `Dockerfile` for development and `.node-version` for CI. After changing it, or the pnpm version in `package.json`, rebuild with `docker compose build`.

## Deployment

Every push to `main` builds the site and publishes it to GitHub Pages through `.github/workflows/deploy.yml`. The Pages site and its domain are declared in yamat47/infra-github, and the DNS record in yamat47/infra-yamat47.

## Project structure

```
src/
  schedule.ts    # when the next ring is, no DOM
  chime.ts       # the sounds, booked ahead on the Web Audio clock
  dial.ts        # the dial and its wedge
  settings.ts    # what is remembered between visits
  wake-lock.ts   # keeps the screen on
  app.ts         # connects the page to the timer
  ticker.ts      # worker that drives the timer in a background tab
  main.ts        # entry point
index.html
Dockerfile, compose.yaml, docker/   # development container
.github/workflows/                  # CI, deployment, monthly update of the skills
.claude/skills/                     # agent skills from yamat47/github-toolkit
```

Installed skills: `create-pr`, `review-pr`, `writing-conventions`, `github-actions-workflows`, `review-dependency-bump`, `review-skill-update`, `test-audit`, `typescript-idioms`.
