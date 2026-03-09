---
name: code-review
description: Review code for quality, security, and maintainability. Use when reviewing pull requests, examining code changes, or when the user asks for a code review or wants feedback on code.
---

# Code Review

## Review Checklist

- [ ] Logic correctness and edge case handling
- [ ] Security vulnerabilities (SQL injection, XSS, auth bypass)
- [ ] Code readability and naming conventions
- [ ] Error handling completeness
- [ ] Performance implications
- [ ] Test coverage for changes

## Feedback Format

Rate each issue with severity:
- 🔴 **Critical** - Must fix before merge
- 🟡 **Suggestion** - Consider improving
- 🟢 **Nice to have** - Optional enhancement

## Output Template

```
## Code Review Summary

**Overall**: [Pass / Needs Changes / Reject]

### Issues Found
[List issues with severity labels]

### Positive Highlights
[What the code does well]

### Recommended Next Steps
[Actionable items ranked by priority]
```
