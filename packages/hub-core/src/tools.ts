export type HubTool = {
  name: string
  description: string
}

// Fixture tool set the demo hub is seeded with. Names are deliberately mundane
// (weather/search/email/summarize) so the interesting part stays the routing
// mechanism, not the tools.
export const defaultTools: HubTool[] = [
  { name: 'get_weather', description: 'Look up the current weather forecast for a city.' },
  { name: 'search_docs', description: 'Search internal documentation for a query.' },
  { name: 'send_email', description: 'Send an email to a recipient.' },
  { name: 'summarize_text', description: 'Summarize a block of text.' },
]

// A tool introduced mid-demo to show the hub can grow without a router redeploy.
export const lookupOrderTool: HubTool = {
  name: 'lookup_order',
  description: 'Look up the status of a customer order by order ID.',
}
