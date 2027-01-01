// 模型：负责任务数据怎么存、怎么取。
//
// 老师用的是 MongoDB（通过 Mongoose），要先在电脑上装数据库。
// 这里换成一个 JSON 文件（data/tasks.json），装好 Node 就能跑。
// 方法名故意和 Mongoose 一样（find、create、findOneAndUpdate、deleteOne、deleteMany），
// 而且都返回 Promise，所以 server.js 里的写法和用 Mongoose 时一样。
// 以后想换成 MongoDB，只改这一个文件，server.js 不用动。

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'tasks.json');
const TYPES = ['homework', 'exam', 'admin'];

// 启动时把文件读进内存，之后每次修改都写回文件
let tasks = load();

function load() {
  if (!fs.existsSync(DATA_FILE)) return []; // 第一次运行，还没有文件
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function save() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// 用当前时间做 id；万一同一毫秒加了两个，就往后加 1，保证不重复
function newId() {
  let id = Date.now();
  while (tasks.some((task) => task._id === String(id))) id++;
  return String(id);
}

// 判断任务是否符合条件，比如 { _id: '123' } 或 { done: true }
function matches(task, conditions) {
  return Object.keys(conditions).every((key) => task[key] === conditions[key]);
}

module.exports = {
  // 找出所有符合条件的任务；find({}) 就是全部
  async find(conditions) {
    return tasks.filter((task) => matches(task, conditions));
  },

  // 新建一个任务。这里相当于 Mongoose 的 Schema：规定每个字段长什么样
  async create(data) {
    const task = {
      _id: newId(), // 和 MongoDB 一样叫 _id
      title: String(data.title).trim(),
      // 截止时间必须是 "2026-12-31T23:59" 这种格式，不对就当没有
      due: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(data.due) ? data.due : '',
      type: TYPES.includes(data.type) ? data.type : 'homework',
      done: false,
    };
    tasks.push(task);
    save();
    return task;
  },

  // 找到第一个符合条件的任务，把 changes 里的字段改掉
  async findOneAndUpdate(conditions, changes) {
    const task = tasks.find((t) => matches(t, conditions));
    if (!task) return null; // 没找到
    Object.assign(task, changes);
    save();
    return task;
  },

  // 删除第一个符合条件的任务
  async deleteOne(conditions) {
    const index = tasks.findIndex((task) => matches(task, conditions));
    if (index === -1) return { deletedCount: 0 };
    tasks.splice(index, 1);
    save();
    return { deletedCount: 1 };
  },

  // 删除所有符合条件的任务
  async deleteMany(conditions) {
    const before = tasks.length;
    tasks = tasks.filter((task) => !matches(task, conditions));
    save();
    return { deletedCount: before - tasks.length };
  },
};
