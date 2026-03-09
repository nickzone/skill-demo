import path from "path";
import chokidar from "chokidar";
import { loadAllSkills, parseSkillFile } from "./skillLoader.js";

/**
 * SkillRegistry - 动态技能注册表
 * 支持运行时热加载/卸载技能，无需重启
 */
export class SkillRegistry {
  #skills = new Map();
  #watcher = null;
  #onChange = null;

  /**
   * @param {string} skillsDir - 技能根目录
   * @param {function} onChange - 技能变更回调 (type: 'add'|'update'|'remove', skill)
   */
  constructor(skillsDir, onChange = null) {
    this.skillsDir = path.resolve(skillsDir);
    this.#onChange = onChange;
  }

  /** 初始加载所有技能并启动文件监听 */
  async init() {
    this.#skills = loadAllSkills(this.skillsDir);
    console.log(`[SkillRegistry] 已初始化，共加载 ${this.#skills.size} 个技能`);
    this.#startWatcher();
  }

  /** 获取所有技能列表 */
  getAll() {
    return Array.from(this.#skills.values());
  }

  /** 按 name 获取单个技能 */
  get(name) {
    return this.#skills.get(name) ?? null;
  }

  /** 返回技能数量 */
  get size() {
    return this.#skills.size;
  }

  /** 手动注册一个技能（用于测试或程序化添加） */
  register(skill) {
    const isUpdate = this.#skills.has(skill.name);
    this.#skills.set(skill.name, skill);
    this.#onChange?.(isUpdate ? "update" : "add", skill);
  }

  /** 手动移除一个技能 */
  remove(name) {
    const skill = this.#skills.get(name);
    if (skill) {
      this.#skills.delete(name);
      this.#onChange?.("remove", skill);
    }
  }

  /** 停止文件监听 */
  async stop() {
    await this.#watcher?.close();
  }

  #startWatcher() {
    const pattern = path.join(this.skillsDir, "**/SKILL.md");

    this.#watcher = chokidar.watch(pattern, {
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 300 },
    });

    this.#watcher
      .on("add", (filePath) => this.#handleFileChange("add", filePath))
      .on("change", (filePath) => this.#handleFileChange("update", filePath))
      .on("unlink", (filePath) => this.#handleFileRemove(filePath));

    console.log(`[SkillRegistry] 文件监听已启动: ${this.skillsDir}`);
  }

  #handleFileChange(type, filePath) {
    const skill = parseSkillFile(filePath);
    if (!skill) return;

    const isNew = !this.#skills.has(skill.name);
    this.#skills.set(skill.name, skill);

    const eventType = isNew ? "add" : "update";
    console.log(`[SkillRegistry] 技能${eventType === "add" ? "新增" : "更新"}: ${skill.name}`);
    this.#onChange?.(eventType, skill);
  }

  #handleFileRemove(filePath) {
    for (const [name, skill] of this.#skills) {
      if (skill.filePath === filePath) {
        this.#skills.delete(name);
        console.log(`[SkillRegistry] 技能已移除: ${name}`);
        this.#onChange?.("remove", skill);
        break;
      }
    }
  }
}
