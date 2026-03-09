import fs from "fs";
import path from "path";
import yaml from "js-yaml";

/**
 * 解析单个 SKILL.md 文件
 * @param {string} filePath - SKILL.md 文件路径
 * @returns {{ name, description, content, filePath } | null}
 */
export function parseSkillFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");

  // 解析 YAML frontmatter（--- ... --- 块）
  const frontmatterMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!frontmatterMatch) {
    console.warn(`[SkillLoader] 跳过无效文件（缺少 frontmatter）: ${filePath}`);
    return null;
  }

  const meta = yaml.load(frontmatterMatch[1]);
  const body = frontmatterMatch[2].trim();

  if (!meta?.name || !meta?.description) {
    console.warn(`[SkillLoader] 跳过文件（缺少 name 或 description）: ${filePath}`);
    return null;
  }

  return {
    name: meta.name,
    description: meta.description,
    content: body,
    filePath,
  };
}

/**
 * 扫描目录，加载所有 SKILL.md 文件
 * @param {string} skillsDir - 技能根目录
 * @returns {Map<string, Skill>} - name -> skill 对象
 */
export function loadAllSkills(skillsDir) {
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

    const skill = parseSkillFile(skillFile);
    if (skill) {
      skills.set(skill.name, skill);
      console.log(`[SkillLoader] 已加载技能: ${skill.name}`);
    }
  }

  return skills;
}
