export type HubTool = {
  name: string
  description: string
}

export interface HubClient {
  listTools(): Promise<HubTool[]>
}

export type ToolSelection = {
  toolName: string
  input?: unknown
}

export interface ChatClient {
  routeQuery(query: string, toolNames: string[]): Promise<ToolSelection>
}
