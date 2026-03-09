import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * 三级递进加载中的 Level 2 工具
 *
 * LLM 在 system prompt 中已知所有技能名称（Level 1），
 * 当它判断需要某个技能时，主动调用此工具加载正文。
 */
export function createContentTool(registry) {
  return tool(
    async ({ skill_name }) => {
      const s = registry.ensureLevel(skill_name, "content");
      if (!s) {
        const available = registry.getAll().map((x) => x.name).join(", ");
        return `[错误] 技能 "${skill_name}" 不存在。可用技能: ${available}`;
      }
      return [`=== ${s.name} 技能指引 ===`, "", s.content].join("\n");
    },
    {
      name: "load_skill_content",
      description:
        "加载指定技能的详细操作指引（SKILL.md 正文）。当你判断用户请求匹配某个技能时，调用此工具获取完整指引，再给出回答。",
      schema: z.object({
        skill_name: z.string().describe("技能名称，必须是系统提示中列出的可用技能之一"),
      }),
    }
  );
}

/**
 * 三级递进加载中的 Level 3 工具
 *
 * 当技能指引不够充分，需要具体示例、模板或参考资料时，
 * LLM 主动调用此工具加载 references/ 目录下的所有文件。
 */
export function createReferencesTool(registry) {
  return tool(
    async ({ skill_name }) => {
      const s = registry.ensureLevel(skill_name, "full");
      if (!s) return `[错误] 技能 "${skill_name}" 不存在`;
      if (!s.references?.size) return `技能 "${skill_name}" 没有参考资料`;

      const parts = [`=== ${s.name} 参考资料 (${s.references.size} 个文件) ===`];
      for (const [filename, content] of s.references) {
        parts.push(`\n--- ${filename} ---`, content);
      }
      return parts.join("\n");
    },
    {
      name: "load_skill_references",
      description:
        "加载指定技能的参考资料、示例代码和模板（references/ 目录）。当技能指引不够用、需要具体示例或模板时调用。",
      schema: z.object({
        skill_name: z.string().describe("技能名称"),
      }),
    }
  );
}

/**
 * 生成 Level 1 技能列表文本，注入 system prompt
 * LLM 通过此列表感知所有可用技能，无需任何工具调用
 */
export function buildSkillListText(registry) {
  const skills = registry.getAll();
  if (skills.length === 0) return "（暂无可用技能）";
  return skills.map((s) => `- **${s.name}**: ${s.description}`).join("\n");
}

/**
 * 构建两个共享工具（对应 Level 2 和 Level 3）
 * 工具数量固定为 2，与技能数量无关
 */
export function buildToolsFromRegistry(registry) {
  return [createContentTool(registry), createReferencesTool(registry)];
}
