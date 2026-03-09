import fs from "fs";
import path from "path";
import yaml from "js-yaml";

/**
 * 技能加载级别:
 *   meta    - 仅 frontmatter (name/description)，启动时批量加载
 *   content - meta + SKILL.md 正文，工具首次被调用时加载
 *   full    - content + references/ 所有参考文件，需要完整上下文时加载
 */

// ─────────────────────────────────────────────
// Level 1: 解析 meta（仅 frontmatter，不读正文）
// ─────────────────────────────────────────────
export function parseSkillMeta(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);

  if (!match) {
    console.warn(`[SkillLoader] 跳过无效文件（缺少 frontmatter）: ${filePath}`);
    return null;
  }

  const meta = yaml.load(match[1]);
  if (!meta?.name || !meta?.description) {
    console.warn(`[SkillLoader] 跳过文件（缺少 name 或 description）: ${filePath}`);
    return null;
  }

  return {
    name: meta.name,
    description: meta.description,
    filePath,
    skillDir: path.dirname(filePath),
    loadLevel: "meta",
    content: null,
    references: null,
  };
}

// ─────────────────────────────────────────────
// Level 2: 在 meta 基础上加载 SKILL.md 正文
// ─────────────────────────────────────────────
export function loadSkillContent(skill) {
  const raw = fs.readFileSync(skill.filePath, "utf-8");
  const match = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/);
  const content = match ? match[1].trim() : raw.trim();

  return { ...skill, content, loadLevel: "content" };
}

// ─────────────────────────────────────────────
// Level 3: 扫描 references/ 目录，加载所有参考文件
// ─────────────────────────────────────────────
export function loadSkillReferences(skill) {
  const refsDir = path.join(skill.skillDir, "references");
  const references = new Map();

  if (fs.existsSync(refsDir)) {
    collectFiles(refsDir, refsDir, references);
  }

  return { ...skill, references, loadLevel: "full" };
}

/** 递归收集目录下所有文件 → Map<relativePath, content> */
function collectFiles(baseDir, dir, map) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(baseDir, fullPath, map);
    } else {
      try {
        const relName = path.relative(baseDir, fullPath);
        map.set(relName, fs.readFileSync(fullPath, "utf-8"));
      } catch {
        console.warn(`[SkillLoader] 无法读取参考文件: ${fullPath}`);
      }
    }
  }
}

// ─────────────────────────────────────────────
// 批量加载：扫描目录，全部停在 meta 级别（快速启动）
// ─────────────────────────────────────────────
export function loadAllSkillsMeta(skillsDir) {
  const skills = new Map();

  if (!fs.existsSync(skillsDir)) {
    console.warn(`[SkillLoader] 技能目录不存在: ${skillsDir}`);
    return skills;
  }

  const entries = fs.readdirSync(skillsDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const skillFile = path.join(skillsDir, entry.name, "SKILL.md");
    if (!fs.existsSync(skillFile)) continue;

    const skill = parseSkillMeta(skillFile);
    if (skill) {
      skills.set(skill.name, skill);
      console.log(`[SkillLoader] 已加载 [meta]: ${skill.name}`);
    }
  }

  return skills;
}

/** 升级工具：将技能从当前级别同步升级到目标级别 */
export function upgradeSkillLevel(skill, targetLevel) {
  const order = ["meta", "content", "full"];
  const currentIdx = order.indexOf(skill.loadLevel);
  const targetIdx = order.indexOf(targetLevel);

  let updated = skill;
  if (currentIdx < 1 && targetIdx >= 1) {
    updated = loadSkillContent(updated);
  }
  if (currentIdx < 2 && targetIdx >= 2) {
    updated = loadSkillReferences(updated);
  }
  return updated;
}
