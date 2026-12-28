import test from 'node:test';
import assert from 'node:assert/strict';

import { summarizeTasks } from './task-summary.mjs';

test('returns zeroed summary for an empty list', () => {
  assert.deepEqual(summarizeTasks([]), {
    total: 0,
    done: 0,
    remaining: 0,
    percent: 0,
  });
});

test('calculates one third completion percentage', () => {
  const result = summarizeTasks([
    { status: 'done' },
    { status: 'todo' },
    { status: 'in-progress' },
  ]);

  assert.equal(result.total, 3);
  assert.equal(result.done, 1);
  assert.equal(result.remaining, 2);
  assert.equal(result.percent, 33);
});

test('reports full completion', () => {
  const result = summarizeTasks([
    { status: 'done' },
    { status: 'done' },
  ]);

  assert.deepEqual(result, {
    total: 2,
    done: 2,
    remaining: 0,
    percent: 100,
  });
});

test('counts unknown and missing statuses as incomplete', () => {
  const result = summarizeTasks([
    { status: 'done' },
    { status: 'blocked' },
    { status: 'mystery' },
    { status: undefined },
  ]);

  assert.deepEqual(result, {
    total: 4,
    done: 1,
    remaining: 3,
    percent: 25,
  });
});

test('does not modify the input array', () => {
  const first = { status: 'done', id: 1 };
  const second = { status: 'todo', id: 2 };
  const tasks = Object.freeze([Object.freeze(first), Object.freeze(second)]);
  const before = structuredClone(tasks);

  summarizeTasks(tasks);

  assert.deepEqual(tasks, before);
});
