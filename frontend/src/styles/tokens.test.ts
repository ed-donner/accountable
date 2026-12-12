import { describe, expect, test } from 'vitest'
import { sourceFiles, tokenBlock } from '../test/tokens'

const LITERAL_COLOR = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i

const isTest = (path: string) => /\.test\.tsx?$/.test(path) || path.startsWith('test/')

describe('color tokens', () => {
  test('no source file outside tokens.css writes a literal color', () => {
    const offenders = Object.entries(sourceFiles)
      .filter(([path]) => path !== 'styles/tokens.css' && !isTest(path))
      .filter(([, text]) => LITERAL_COLOR.test(text))
      .map(([path]) => path)
    expect(offenders).toEqual([])
  })

  test('dark mode only sets tokens that light mode defines', () => {
    const light = Object.keys(tokenBlock(':root'))
    const dark = Object.keys(tokenBlock(":root[data-theme='dark']"))
    expect(dark.filter((name) => !light.includes(name))).toEqual([])
  })
})
