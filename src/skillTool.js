import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * 将单个技能对象包装为 LangChain Tool
 * Agent 会根据 description 自动判断何时调用该工具
 *
 * @param {object} skill - { name, description, content }
 * @returns {DynamicStructuredTool}
 */
export function createSkillTool(skill) {
  return tool(
    async ({ query }) => {
      return [
        `=== 技能: ${skill.name} ===`,
        "",
        skill.content,
        "",
        `=== 请根据以上技能指引处理以下任务 ===`,
        query,
      ].join("\n");
    },
    {
      name: skill.name.replace(/-/g, "_"),
      description: skill.description,
      schema: z.object({
        query: z.string().describe("需要用该技能处理的具体任务或问题"),
      }),
    }
  );
}

/**
 * 从 SkillRegistry 批量生成工具列表
 * @param {import('./skillRegistry.js').SkillRegistry} registry
 * @returns {DynamicStructuredTool[]}
 */
export function buildToolsFromRegistry(registry) {
  return registry.getAll().map(createSkillTool);
}
