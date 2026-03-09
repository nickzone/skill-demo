---
name: git-commit
description: Generate descriptive git commit messages following Conventional Commits format. Use when the user asks for help writing commit messages, reviewing staged changes, or wants to format a commit.
---

# Git Commit Message Generator

## Conventional Commits Format

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

## Type Reference

| Type | When to Use |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `refactor` | Code restructure without behavior change |
| `docs` | Documentation changes |
| `test` | Adding or fixing tests |
| `chore` | Build process or tooling changes |
| `perf` | Performance improvements |

## Rules

1. Subject line: imperative mood, max 72 chars, no period
2. Body: explain WHY not WHAT, wrap at 72 chars
3. Breaking changes: add `BREAKING CHANGE:` footer

## Examples

```
feat(auth): implement JWT-based authentication

Add login endpoint and token validation middleware.
Tokens expire after 24h and are refreshed automatically.
```

```
fix(reports): correct date formatting in timezone conversion

UTC timestamps now used consistently across all report generation.
Closes #142
```
