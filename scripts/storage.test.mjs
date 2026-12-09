import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/utils/storage.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});

const moduleObj = { exports: {} };
const sandbox = {
  module: moduleObj,
  exports: moduleObj.exports,
  require: () => ({}),
  localStorage: {
    getItem: () => null,
    setItem: () => {},
  },
};
vm.runInNewContext(outputText, sandbox);

const { parseAchievementsState, parseGlobalCount } = sandbox.module.exports;

const normalize = (value) => ({
  ...value,
  unlocked: [...value.unlocked],
  personas: [...value.personas],
});

test('parseAchievementsState handles malformed or adversarial JSON safely', () => {
  const expectedEmpty = {
    unlocked: [],
    personas: [],
    sessionCount: 0,
    dramaCount: 0,
    totalCount: 0,
  };
  assert.deepEqual(normalize(parseAchievementsState(null)), expectedEmpty);
  assert.deepEqual(normalize(parseAchievementsState('{not-json')), expectedEmpty);
  assert.deepEqual(normalize(parseAchievementsState('[1,2,3]')), expectedEmpty);

  const sanitized = parseAchievementsState(
    JSON.stringify({
      unlocked: ['first', 42, '', 'first'],
      personas: ['therapist', 'hacker', 'drama', 'therapist'],
      sessionCount: -5,
      dramaCount: 'nan',
      totalCount: 12.9,
    })
  );
  assert.deepEqual(normalize(sanitized), {
    unlocked: ['first'],
    personas: ['therapist', 'drama'],
    sessionCount: 0,
    dramaCount: 0,
    totalCount: 12,
  });
});

test('parseGlobalCount rejects non-numeric and negative values', () => {
  assert.equal(parseGlobalCount(null), 0);
  assert.equal(parseGlobalCount('abc'), 0);
  assert.equal(parseGlobalCount('-12'), 0);
  assert.equal(parseGlobalCount('42'), 42);
});
