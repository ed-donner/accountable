/// <reference types="node" />
// Read from disk: Vitest turns CSS imports into empty strings, even with `?raw`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const SRC = join(import.meta.dirname, '..')

/** Every CSS and TypeScript file under `src/`, by path relative to it, with its text. */
export const sourceFiles: Record<string, string> = Object.fromEntries(
  readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((path) => /\.(css|tsx?)$/.test(path))
    .map((path) => [path, readFileSync(join(SRC, path), 'utf8')]),
)

/** The custom properties declared in one top-level block of tokens.css, by its exact selector. */
export function tokenBlock(selector: string): Record<string, string> {
  const css = sourceFiles['styles/tokens.css']
  const start = css.indexOf(`${selector} {`)
  if (start < 0) return {}
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start))
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
}

/** A token's value in a mode, following `var(--…)` references; dark mode falls back to light. */
export function tokenValue(name: string, mode: 'light' | 'dark'): string {
  const light = tokenBlock(':root')
  const values = mode === 'dark' ? { ...light, ...tokenBlock(":root[data-theme='dark']") } : light
  const value = values[name]
  if (value === undefined) throw new Error(`No token ${name}`)
  const reference = value.match(/^var\((--[\w-]+)\)$/)?.[1]
  return reference ? tokenValue(reference, mode) : value
}
