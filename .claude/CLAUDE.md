# Conventions

- All code, comments, docs and commit messages are in English. User-facing UI copy is Spanish (Chile).
- Commit directly to `main`; there are no pull requests. CI deploys every push to `main`.
- Never run `terraform apply` locally. Only `terraform plan -var auth0_cli_login=true` and read-only commands.
- Contracts between repositories live in `comolechuga/platform` at `docs/contracts.md`. Change it there before changing an interface.
- Svelte 5 (runes) and SvelteKit 3 in SPA mode. Follow the current docs: configuration in `vite.config.ts`, the `#lib/*` alias with file extensions, environment variables declared in `src/env.ts` and read from `$app/env/public`, `$app/state` for the page.
- Run `npm run check`, `npm test` and `npm run build` before pushing; run `terraform fmt -recursive` in `infra/`.
- Commit messages end with a blank line and `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
