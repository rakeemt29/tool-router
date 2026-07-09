import Anthropic from '@anthropic-ai/sdk'
import type { ChatClient, ToolSelection } from '../types'

const DEFAULT_MODEL = 'claude-sonnet-5'

// The actual hallucination-elimination mechanism: a synthetic "route" tool is
// built per call with an `enum` populated from whatever tool names are
// currently being offered, and the call is forced into exactly that tool.
// The model physically cannot name a tool outside the enum — there's no
// free-text tool name for it to hallucinate.
export class AnthropicChatClient implements ChatClient {
  private client: Anthropic

  constructor(apiKey: string = process.env.ANTHROPIC_API_KEY ?? '', private model = DEFAULT_MODEL) {
    if (!apiKey) {
      throw new Error('AnthropicChatClient requires an API key (ANTHROPIC_API_KEY).')
    }
    this.client = new Anthropic({ apiKey })
  }

  async routeQuery(query: string, toolNames: string[]): Promise<ToolSelection> {
    const routeTool = {
      name: 'route',
      description: "Route the user's query to exactly one of the currently available tools.",
      input_schema: {
        type: 'object' as const,
        properties: {
          tool: {
            type: 'string' as const,
            enum: toolNames,
            description: 'Name of the tool to invoke.',
          },
          input: {
            type: 'object' as const,
            description: 'Arguments to pass to the selected tool.',
          },
        },
        required: ['tool'],
      },
    }

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      tools: [routeTool],
      tool_choice: { type: 'tool', name: 'route' },
      messages: [{ role: 'user', content: query }],
    })

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
    )
    if (!toolUse) {
      throw new Error('AnthropicChatClient: forced tool_choice call returned no tool_use block.')
    }

    const input = toolUse.input as { tool: string; input?: unknown }
    return { toolName: input.tool, input: input.input }
  }
}
