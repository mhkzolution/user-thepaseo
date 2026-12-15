const EXTENDED = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"])

export async function resolve(specifier, context, nextResolve) {
  const relative = specifier.startsWith("./") || specifier.startsWith("../")
  const extension = specifier.slice(specifier.lastIndexOf("."))
  if (relative && !EXTENDED.has(extension)) {
    return nextResolve(`${specifier}.ts`, context)
  }
  return nextResolve(specifier, context)
}
