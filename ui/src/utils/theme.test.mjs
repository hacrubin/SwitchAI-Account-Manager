import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeTheme, resolveTheme } from './theme.ts'

test('normalizeTheme accepts light, dark, system and falls back to dark', () => {
  assert.equal(normalizeTheme('light'), 'light')
  assert.equal(normalizeTheme(' LIGHT '), 'light')
  assert.equal(normalizeTheme('dark'), 'dark')
  assert.equal(normalizeTheme('System'), 'system')
  assert.equal(normalizeTheme('neon'), 'dark')
  assert.equal(normalizeTheme(undefined), 'dark')
  assert.equal(normalizeTheme(null), 'dark')
})

test('resolveTheme maps explicit and system preferences accurately', () => {
  assert.equal(resolveTheme('light', 'dark'), 'light')
  assert.equal(resolveTheme('dark', 'light'), 'dark')
  assert.equal(resolveTheme('system', 'light'), 'light')
  assert.equal(resolveTheme('system', 'dark'), 'dark')
})
