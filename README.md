# skill-demo

LangChain.js + DeepSeek 动态 Skill 加载 Agent。

实现了 Anthropic 风格的 SKILL.md 技能文件格式，支持运行时热加载，无需重启。

## 架构

```
skills/<name>/SKILL.md         ← Anthropic 风格技能文件
       │
       ▼
SkillLoader     解析 YAML frontmatter + markdown body
       │
       ▼
SkillRegistry   管理技能注册表 + chokidar 文件监听（热加载）
       │
       ▼
SkillTool       包装为 LangChain DynamicStructuredTool
       │
       ▼
Agent (DeepSeek)  createReactAgent，自动根据 description 选择技能
```

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 配置 API Key
cp .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY

# 3. 启动对话
npm start
```

## SKILL.md 格式

```markdown
---
name: your-skill-name          # 唯一标识（小写+连字符）
description: 技能描述，说明做什么、何时使用  # Agent 据此决定是否调用
---

# 技能内容（Markdown）

具体指引、模板、示例...
```

## 动态热加载

运行期间，向 `skills/` 目录添加、修改或删除 `SKILL.md` 文件，Agent 工具会自动重建，无需重启进程。

```bash
# 示例：运行时新增一个技能
mkdir -p skills/sql-query
cat > skills/sql-query/SKILL.md << 'EOF'
---
name: sql-query
description: Generate optimized SQL queries. Use when the user asks to write or optimize SQL.
---
# SQL Query
Write clean, indexed, parameterized SQL...
EOF
# Agent 将立即感知并加载新技能
```

## 内置命令

| 命令 | 说明 |
|------|------|
| `/skills` | 列出当前已加载的所有技能 |
| `/exit` | 退出程序 |

## 目录结构

```
skill-demo/
├── main.js                 # 交互式对话入口
├── src/
│   ├── skillLoader.js      # 解析 SKILL.md 文件
│   ├── skillRegistry.js    # 动态注册 + 文件热监听
│   ├── skillTool.js        # 转换为 LangChain Tool
│   └── agent.js            # DeepSeek ReAct Agent
└── skills/
    ├── code-review/SKILL.md
    ├── git-commit/SKILL.md
    └── data-analysis/SKILL.md
```
