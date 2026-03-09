import path from "path";
import chokidar from "chokidar";
import {
  loadAllSkillsMeta,
  parseSkillMeta,
  upgradeSkillLevel,
} from "./skillLoader.js";

/**
 * SkillRegistry - 动态技能注册表
 *
 * 三级懒加载策略:
 *   init()        → 所有技能停在 meta 级别（极速启动）
 *   ensureLevel() → 按需升级到 content / full（调用时触发）
 *   watcher       → 监听 SKILL.md 和 references/ 变化，自动降级缓存
 */
export class SkillRegistry {
  #skills = new Map();
  #watcher = null;
  #onChange = null;

  constructor(skillsDir, onChange = null) {
    this.skillsDir = path.resolve(skillsDir);
    this.#onChange = onChange;
  }

  /** 初始加载（meta 级别）并启动文件监听 */
  async init() {
    this.#skills = loadAllSkillsMeta(this.skillsDir);
    console.log(
      `[SkillRegistry] 已初始化 [meta]，共 ${this.#skills.size} 个技能`
    );
    this.#startWatcher();
  }

  /** 获取所有技能（当前缓存级别，不触发升级） */
  getAll() {
    return Array.from(this.#skills.values());
  }

  /** 按 name 获取技能（不触发升级） */
  get(name) {
    return this.#skills.get(name) ?? null;
  }

  get size() {
    return this.#skills.size;
  }

  /**
   * 确保技能加载到指定级别（懒加载核心）
   *
   * 规则：
   *   - 已达到或超过目标级别 → 直接返回缓存
   *   - 未达到 → 同步升级并缓存，再返回
   *
   * @param {string} name - 技能名称
   * @param {'meta'|'content'|'full'} targetLevel
   * @returns {object|null}
   */
  ensureLevel(name, targetLevel) {
    const skill = this.#skills.get(name);
    if (!skill) return null;

    const order = ["meta", "content", "full"];
    if (order.indexOf(skill.loadLevel) >= order.indexOf(targetLevel)) {
      return skill;
    }

    try {
      const upgraded = upgradeSkillLevel(skill, targetLevel);
      this.#skills.set(name, upgraded);

      const refCount = upgraded.references?.size ?? 0;
      console.log(
        `[SkillRegistry] 技能升级 → [${upgraded.loadLevel}]: ${name}` +
          (upgraded.loadLevel === "full" ? ` (${refCount} 个参考文件)` : "")
      );
      return upgraded;
    } catch (err) {
      console.error(`[SkillRegistry] 技能升级失败 ${name}: ${err.message}`);
      return skill;
    }
  }

  /** 手动注册（用于测试或程序化添加） */
  register(skill) {
    const isUpdate = this.#skills.has(skill.name);
    this.#skills.set(skill.name, skill);
    this.#onChange?.(isUpdate ? "update" : "add", skill);
  }

  /** 手动移除 */
  remove(name) {
    const skill = this.#skills.get(name);
    if (skill) {
      this.#skills.delete(name);
      this.#onChange?.("remove", skill);
    }
  }

  async stop() {
    await this.#watcher?.close();
  }

  #startWatcher() {
    // 同时监听 SKILL.md 和 references/ 下的所有文件变化
    const patterns = [
      path.join(this.skillsDir, "**/SKILL.md"),
      path.join(this.skillsDir, "**/references/**"),
    ];

    this.#watcher = chokidar.watch(patterns, {
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 300 },
    });

    this.#watcher
      .on("add", (fp) => this.#handleChange(fp))
      .on("change", (fp) => this.#handleChange(fp))
      .on("unlink", (fp) => this.#handleUnlink(fp));

    console.log(`[SkillRegistry] 文件监听已启动: ${this.skillsDir}`);
  }

  #handleChange(filePath) {
    if (filePath.endsWith("SKILL.md")) {
      // SKILL.md 变更：重新解析 meta，清除 content/references 缓存
      const skill = parseSkillMeta(filePath);
      if (!skill) return;

      const isNew = !this.#skills.has(skill.name);
      this.#skills.set(skill.name, skill); // 重置到 meta 级别
      const eventType = isNew ? "add" : "update";
      console.log(
        `[SkillRegistry] SKILL.md ${isNew ? "新增" : "变更"}，缓存已重置 [meta]: ${skill.name}`
      );
      this.#onChange?.(eventType, skill);
    } else {
      // references/ 文件变更：找到归属技能，降级到 content，清除 references 缓存
      const skillName = this.#findSkillByPath(filePath);
      if (!skillName) return;

      const skill = this.#skills.get(skillName);
      if (skill && skill.loadLevel === "full") {
        // 降级到 content，下次调用时重新加载 references
        this.#skills.set(skillName, { ...skill, references: null, loadLevel: "content" });
        console.log(
          `[SkillRegistry] references 变更，缓存降级 [content]: ${skillName}`
        );
        this.#onChange?.("update", this.#skills.get(skillName));
      }
    }
  }

  #handleUnlink(filePath) {
    if (filePath.endsWith("SKILL.md")) {
      for (const [name, skill] of this.#skills) {
        if (skill.filePath === filePath) {
          this.#skills.delete(name);
          console.log(`[SkillRegistry] 技能已移除: ${name}`);
          this.#onChange?.("remove", skill);
          break;
        }
      }
    } else {
      // references 文件被删除，同样降级缓存
      const skillName = this.#findSkillByPath(filePath);
      if (!skillName) return;
      const skill = this.#skills.get(skillName);
      if (skill?.loadLevel === "full") {
        this.#skills.set(skillName, { ...skill, references: null, loadLevel: "content" });
        console.log(`[SkillRegistry] references 删除，缓存降级 [content]: ${skillName}`);
      }
    }
  }

  /** 根据文件路径找到所属技能 */
  #findSkillByPath(filePath) {
    for (const [name, skill] of this.#skills) {
      if (filePath.startsWith(skill.skillDir + path.sep)) {
        return name;
      }
    }
    return null;
  }
}
