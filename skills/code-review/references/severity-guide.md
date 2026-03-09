# Severity Level Guide

## 🔴 Critical (Must Fix)
- SQL injection / XSS / command injection
- Auth bypass or privilege escalation
- Data corruption or unrecoverable state
- Null dereference or panic-prone code

## 🟡 Suggestion (Should Improve)
- Missing error handling for recoverable cases
- N+1 query problems
- Magic numbers without named constants
- Functions exceeding 50 lines

## 🟢 Nice to Have (Optional)
- Missing inline comments for complex logic
- Variable naming inconsistencies
- Redundant type assertions
- Test coverage below 80%
