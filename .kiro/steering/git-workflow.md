---
inclusion: always
description: "Git workflow: every change is developed on a feature branch and reaches main through a pull request"
---

# Git Workflow — Feature Branches

Every change to this repository (code, config, migrations, docs, steering) is developed on its
own branch. `main` only receives work through a merged pull request: a push to `main` deploys
to **production** (`.github/workflows/main.yml`). A pull request deploys only to **preview**.

Read-only work (answering questions, investigating, reviewing) needs no branch.

## Before the first edit of a task

1. Check where you are:
   ```bash
   git branch --show-current
   git status --short
   ```
2. If the current branch is `main`, create the task's branch from an up-to-date `main`:
   ```bash
   git fetch origin
   git switch -c <type>/<short-description> origin/main
   ```
3. If `main` has uncommitted changes you did not make, stop and ask the user before switching.
   Never stash, discard or move someone else's changes on your own.
4. If you are already on a branch for **this** task, keep working on it. If the branch belongs
   to another task, ask whether to continue there or open a new branch.

## Branch names

`<type>/<short-description>`, lowercase, words separated by hyphens, no accents:

| Type | Use for | Example |
|---|---|---|
| `feat/` | New feature or visible behavior | `feat/video-show-theme` |
| `fix/` | Bug or data fix | `fix/artist-names` |
| `refactor/` | Code change with no behavior change | `refactor/graph-loading` |
| `chore/` | Tooling, dependencies, cleanup | `chore/remove-fastapi` |
| `docs/` | Documentation only | `docs/deploy-guide` |
| `ci/` | GitHub Actions, deploy pipeline | `ci/amplify-oidc` |

## While working

- Commit on the branch, in small steps, using Conventional Commits with the same type as the
  branch (`feat(ui): ...`, `fix(data): ...`, `ci: ...`).
- Never commit or push directly to `main`, never force-push, and never rewrite history that
  was already pushed, unless the user asks.
- Tests and build must pass before each commit that touches code:
  `cd frontend && npm run test && npm run build`.
- A new database migration goes on the branch like any other change. Deploying the branch to
  `preview` (`aws amplifygen3 deploy`, or opening/updating its pull request) applies it to the
  preview database, which every PR and CLI preview shares.

## Finishing

1. Push the branch and open a pull request to `main` only after the user agrees:
   ```bash
   git push -u origin <branch>
   gh pr create --base main --fill
   ```
2. Merging the pull request is the user's decision: it deploys to production.
3. Production deploys come from `main` through CI. A manual
   `aws amplifygen3 deploy -e production` still needs the user's explicit yes.
