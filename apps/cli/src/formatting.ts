export function beat(number: number, title: string): void {
  console.log(`\n[${number}] ${title}`)
}

export function printToolList(tools: { name: string; description: string }[]): void {
  for (const tool of tools) {
    console.log(`  - ${tool.name}: ${tool.description}`)
  }
}

// Prints only what changed between two tool-name lists, in the style of a
// diff: removed names prefixed with "-", added names prefixed with "+".
export function printDiff(before: string[], after: string[]): void {
  const removed = before.filter((name) => !after.includes(name))
  const added = after.filter((name) => !before.includes(name))
  for (const name of removed) console.log(`  - ${name}`)
  for (const name of added) console.log(`  + ${name}`)
  if (removed.length === 0 && added.length === 0) console.log('  (no change)')
}
