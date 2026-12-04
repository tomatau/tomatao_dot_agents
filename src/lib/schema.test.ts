import { expect, test } from 'bun:test'
import * as v from 'valibot'
import { parseWith } from './schema'

const WHERE = 'config/example.yml'
const Server = v.strictObject({ port: v.number(), host: v.string() })

test('returns the value the schema reads', () => {
  const declared = { port: 8742, host: 'localhost' }

  expect(parseWith(WHERE, Server, declared)).toEqual(declared)
})

test('names the source, then every problem by its path', () => {
  const wrong = { port: 'high', host: 7 }

  expect(() => parseWith(WHERE, Server, wrong)).toThrow(
    `${WHERE}: port: Invalid type: Expected number but received "high"; ` +
      'host: Invalid type: Expected string but received 7',
  )
})
