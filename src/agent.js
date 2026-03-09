import { ChatOpenAI } from "@langchain/openai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { HumanMessage, AIMessageChunk } from "@langchain/core/messages";
import { buildToolsFromRegistry, buildSkillListText } from "./skillTool.js";

/**
 * 动态构建 system prompt（含 Level 1 技能列表）
 *
 * 每次技能变更后重建，确保 LLM 始终看到最新的技能目录。
 * Level 1 信息（name + description）在此全量注入，无需工具调用。
 */
function buildSystemPrompt(registry) {
  return `你是一个专业的 AI 助手，可以借助技能库完成复杂任务。

## 可用技能（Level 1）

${buildSkillListText(registry)}

## 工作流程

1. **识别技能**：根据上方列表判断用户请求是否匹配某个技能。
2. **加载指引**：匹配到技能后，调用 load_skill_content 获取详细操作指引（Level 2）。
3. **加载参考**（按需）：若指引不够用或需要具体示例，再调用 load_skill_references（Level 3）。
4. **给出回答**：基于获取的内容给出完整、专业的回答。

若没有匹配的技能，直接用你的知识回答，无需调用任何工具。`;
}

/**
 * 创建基于 DeepSeek + LangGraph 的 ReAct Agent（支持流式输出）
 * @param {import('./skillRegistry.js').SkillRegistry} registry
 * @returns {{ stream: function, rebuildTools: function }}
 */
export function createSkillAgent(registry) {
  const llm = new ChatOpenAI({
    model: "deepseek-chat",
    apiKey: process.env.DEEPSEEK_API_KEY,
    configuration: {
      baseURL: "https://api.deepseek.com/v1",
    },
    temperature: 0.3,
    streaming: true,
  });

  let tools = buildToolsFromRegistry(registry);
  let graph = buildGraph(llm, tools, registry);

  /** 技能变更后同时重建工具列表和 system prompt（Level 1 同步更新） */
  function rebuildTools() {
    tools = buildToolsFromRegistry(registry);
    graph = buildGraph(llm, tools, registry);
    console.log(`[Agent] 已重建（技能数: ${registry.size}）`);
  }

  /**
   * 流式执行查询，onChunk 每收到一个 token 时回调
   * @param {string} input
   * @param {(chunk: string) => void} onChunk
   */
  async function stream(input, onChunk) {
    const streamIter = await graph.stream(
      { messages: [new HumanMessage(input)] },
      { streamMode: "messages" }
    );

    for await (const [chunk] of streamIter) {
      if (
        chunk instanceof AIMessageChunk &&
        typeof chunk.content === "string" &&
        chunk.content.length > 0 &&
        !chunk.tool_call_chunks?.length
      ) {
        onChunk(chunk.content);
      }
    }
  }

  return { stream, rebuildTools };
}

function buildGraph(llm, tools, registry) {
  return createReactAgent({
    llm,
    tools,
    prompt: buildSystemPrompt(registry),
  });
}
