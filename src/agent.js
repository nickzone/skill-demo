import { ChatOpenAI } from "@langchain/openai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { HumanMessage, AIMessageChunk } from "@langchain/core/messages";
import { buildToolsFromRegistry } from "./skillTool.js";

const SYSTEM_PROMPT = `你是一个专业的 AI 助手，拥有一组可动态加载的技能工具。

当用户的请求匹配某个技能时，优先调用对应的技能工具获取详细指引，再基于指引给出完整回答。
若没有匹配的技能，直接用你的知识回答。`;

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
  let graph = buildGraph(llm, tools);

  /** 技能变更后重建 Agent Graph */
  function rebuildTools() {
    tools = buildToolsFromRegistry(registry);
    graph = buildGraph(llm, tools);
    console.log(`[Agent] 工具已重建，当前技能数: ${tools.length}`);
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
      // 只处理 AI 回复的文本 token，跳过工具调用消息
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

function buildGraph(llm, tools) {
  return createReactAgent({
    llm,
    tools,
    prompt: SYSTEM_PROMPT,
  });
}
