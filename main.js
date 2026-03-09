import "dotenv/config";
import readline from "readline";
import { SkillRegistry } from "./src/skillRegistry.js";
import { createSkillAgent } from "./src/agent.js";

const SKILLS_DIR = process.env.SKILLS_DIR ?? "./skills";

async function main() {
  let agent = null;

  // 技能变更时自动重建 Agent 工具（热加载核心）
  const onSkillChange = (type, skill) => {
    const labels = { add: "新增", update: "更新", remove: "移除" };
    console.log(`\n[热加载] 技能${labels[type]}: ${skill.name}`);
    if (agent) {
      agent.rebuildTools();
      console.log("[热加载] Agent 工具已重建，继续对话...\n");
    }
  };

  const registry = new SkillRegistry(SKILLS_DIR, onSkillChange);
  await registry.init();

  if (registry.size === 0) {
    console.warn("警告: 未找到任何技能，Agent 将以纯 LLM 模式运行");
  }

  agent = createSkillAgent(registry);

  printBanner(registry);

  // 交互式对话循环
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const prompt = (text) => new Promise((resolve) => rl.question(text, resolve));

  while (true) {
    const input = (await prompt("你: ")).trim();

    if (!input) continue;

    if (input === "/exit" || input === "/quit") {
      console.log("再见！");
      break;
    }

    if (input === "/skills") {
      listSkills(registry);
      continue;
    }

    try {
      process.stdout.write("\nAssistant: ");
      await agent.stream(input, (chunk) => process.stdout.write(chunk));
      process.stdout.write("\n\n");
    } catch (err) {
      process.stdout.write("\n");
      console.error(`[错误] ${err.message}\n`);
    }
  }

  await registry.stop();
  rl.close();
}

function listSkills(registry) {
  const skills = registry.getAll();
  if (skills.length === 0) {
    console.log("暂无已加载技能\n");
    return;
  }
  console.log("\n当前已加载技能:");
  skills.forEach((s, i) => {
    const shortDesc = s.description.length > 80
      ? s.description.slice(0, 80) + "..."
      : s.description;
    console.log(`  ${i + 1}. [${s.name}] ${shortDesc}`);
  });
  console.log();
}

function printBanner(registry) {
  console.log("\n" + "=".repeat(60));
  console.log("  LangChain + DeepSeek 动态技能 Agent");
  console.log("=".repeat(60));
  console.log(`  技能目录 : ${SKILLS_DIR}`);
  console.log(`  已加载  : ${registry.size} 个技能`);
  console.log(`  命令    : /skills 列出 | /exit 退出`);
  console.log(`  热加载  : 向 ${SKILLS_DIR}/<name>/SKILL.md 添加文件即可`);
  console.log("=".repeat(60) + "\n");
}

main().catch(console.error);
