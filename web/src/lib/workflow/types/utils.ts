export function assertNever(x: never, message = 'Unhandled case'): never {
  throw new Error(`${message}: ${String(x)}`)
}
