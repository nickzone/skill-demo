# Common Review Patterns

## Security Patterns to Check

### Input Validation
```js
// ❌ Bad - direct user input in query
db.query(`SELECT * FROM users WHERE id = ${req.params.id}`);

// ✅ Good - parameterized query
db.query("SELECT * FROM users WHERE id = ?", [req.params.id]);
```

### Auth Checks
```js
// ❌ Bad - missing ownership check
app.delete("/posts/:id", async (req, res) => {
  await Post.delete(req.params.id);
});

// ✅ Good - verify ownership before mutation
app.delete("/posts/:id", async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (post.authorId !== req.user.id) return res.status(403).end();
  await post.delete();
});
```

## Performance Patterns

### Avoid N+1
```js
// ❌ Bad
const users = await User.findAll();
for (const u of users) {
  u.posts = await Post.findByUserId(u.id); // N queries
}

// ✅ Good
const users = await User.findAll({ include: Post }); // 1 query with JOIN
```
