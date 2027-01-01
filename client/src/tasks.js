// 优先级、排序、截止时间文字（规则和之前的版本一样）

const HOUR = 60 * 60 * 1000; // 一小时有多少毫秒

// 下拉菜单的 value → 页面上显示的中文
export const TYPE_NAMES = {
  homework: '作业',
  exam: '考试',
  admin: '事务',
};

// 离截止还有几小时（已经过了就是负数）
function hoursLeft(task) {
  return (new Date(task.due) - Date.now()) / HOUR;
}

// 按剩余时间自动算优先级：1 最急，3 最不急
export function getPriority(task) {
  if (!task.due) return 3; // 没有截止时间
  const hours = hoursLeft(task);
  if (hours < 24) return 1; // 24 小时内，或者已经逾期
  if (hours < 72) return 2; // 3 天内
  return 3;
}

// 没完成、有截止时间、而且已经过了
export function isOverdue(task) {
  return !task.done && Boolean(task.due) && hoursLeft(task) < 0;
}

// 补零：5 → "05"
function pad(number) {
  return String(number).padStart(2, '0');
}

// 把截止时间变成好读的文字，比如 "12/31 23:59 · 还剩 5 小时"
export function formatDue(task) {
  if (!task.due) return '没有截止时间';

  const date = new Date(task.due);
  const time = `${date.getMonth() + 1}/${date.getDate()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (task.done) return time;

  // 小时去掉零头（5 小时 50 分算 5 小时），天数四舍五入
  const hours = hoursLeft(task);
  if (hours < 0) return `${time} · 已逾期`;
  if (hours < 1) return `${time} · 不到 1 小时`;
  if (hours < 24) return `${time} · 还剩 ${Math.floor(hours)} 小时`;
  return `${time} · 还剩 ${Math.round(hours / 24)} 天`;
}

// 排序：没完成的在前 → 优先级高的在前 → 截止早的在前。
// React 的 state 不能直接改，所以先复制一份再排序
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;

    const priorityDiff = getPriority(a) - getPriority(b);
    if (priorityDiff !== 0) return priorityDiff;

    if (a.due && b.due) return new Date(a.due) - new Date(b.due);
    if (a.due) return -1; // 有截止时间的排在没有的前面
    if (b.due) return 1;
    return Number(a._id) - Number(b._id); // 都没有截止时间，就按添加的先后
  });
}
