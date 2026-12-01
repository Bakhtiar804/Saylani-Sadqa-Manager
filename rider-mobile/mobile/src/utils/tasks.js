export function sortTasksNewestFirst(tasks = []) {
  return [...tasks].sort((left, right) => {
    const leftTime = Date.parse(left.assignedAt || '');
    const rightTime = Date.parse(right.assignedAt || '');
    const leftHasTime = Number.isFinite(leftTime);
    const rightHasTime = Number.isFinite(rightTime);

    if (leftHasTime && rightHasTime && leftTime !== rightTime) return rightTime - leftTime;
    if (leftHasTime !== rightHasTime) return leftHasTime ? -1 : 1;

    const leftId = String(left.id || '');
    const rightId = String(right.id || '');
    return leftId === rightId ? 0 : leftId > rightId ? -1 : 1;
  });
}

export function isOpenTask(task) {
  return ['Assigned', 'In Progress', 'Skipped'].includes(task.status);
}

export function filterTasks(tasks, filter) {
  if (filter === 'Open') return tasks.filter(isOpenTask);
  if (filter === 'Completed') return tasks.filter((task) => task.status === 'Completed');
  return tasks;
}
