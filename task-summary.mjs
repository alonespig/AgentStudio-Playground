export function summarizeTasks(tasks) {
  const total = tasks.length;
  let done = 0;

  for (const task of tasks) {
    if (task.status === 'done') {
      done += 1;
    }
  }

  const remaining = total - done;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return { total, done, remaining, percent };
}
