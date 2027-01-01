// 后端入口：启动 Express 服务器。
// 它负责三件事：提供 6 个 /api 接口、检查浏览器发来的数据、把 React 打包好的页面发给浏览器。
// 数据怎么存、怎么取，交给 models/task.js。
const path = require('path');
const express = require('express');
const Task = require('./models/task');

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_DIST = path.join(__dirname, 'client', 'dist'); // React 打包后的文件在这里

// 让服务器读得懂浏览器发来的 JSON，读到的内容放在 req.body 里
app.use(express.json());

// 服务器内部出错时，统一返回 500 和出错原因
function sendServerError(res, err) {
  res.status(500).json({ error: err.message });
}

// ========== 6 个接口 ==========
// 每个接口都用 try/catch，因为 Express 4 不会自动接住 async 函数里的错误，
// 不接住的话，浏览器会一直等不到回应。

// 1. 拿到所有任务
app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await Task.find({});
    res.json(tasks);
  } catch (err) {
    sendServerError(res, err);
  }
});

// 2. 添加一个任务
app.post('/api/tasks', async (req, res) => {
  // 先检查：任务名去掉前后空格后不能是空的
  const title = String(req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: '任务名不能为空' });

  try {
    const task = await Task.create({ title: title, due: req.body.due, type: req.body.type });
    res.json(task);
  } catch (err) {
    sendServerError(res, err);
  }
});

// 3. 修改任务名
app.put('/api/tasks/:id', async (req, res) => {
  const title = String(req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: '任务名不能为空' });

  try {
    // req.params.id 就是网址里 :id 那一段
    const task = await Task.findOneAndUpdate({ _id: req.params.id }, { title: title });
    if (!task) return res.status(404).json({ error: '找不到这个任务' });
    res.json(task);
  } catch (err) {
    sendServerError(res, err);
  }
});

// 4. 打勾 / 取消打勾
app.put('/api/tasks/:id/complete', async (req, res) => {
  try {
    // 只有收到 true 才算完成，防止乱传的值被当成"已完成"
    const task = await Task.findOneAndUpdate({ _id: req.params.id }, { done: req.body.done === true });
    if (!task) return res.status(404).json({ error: '找不到这个任务' });
    res.json(task);
  } catch (err) {
    sendServerError(res, err);
  }
});

// 5. 清除所有已完成的任务
// 这一条必须写在第 6 条前面，不然 "completed" 会被当成一个任务的 id
app.delete('/api/tasks/completed', async (req, res) => {
  try {
    const result = await Task.deleteMany({ done: true });
    res.json(result);
  } catch (err) {
    sendServerError(res, err);
  }
});

// 6. 删除一个任务
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const result = await Task.deleteOne({ _id: req.params.id });
    res.json(result);
  } catch (err) {
    sendServerError(res, err);
  }
});

// ========== 页面 ==========

// 把 React 打包好的文件（client/dist）原样发给浏览器
app.use(express.static(CLIENT_DIST));

// 还没打包前端就直接启动的话，给个提示
app.get('/', (req, res) => {
  res.status(500).send('还没有打包前端：请用 npm start 启动，或者先运行 npm run build');
});

app.listen(PORT, () => {
  console.log(`TaskHub 已启动：http://localhost:${PORT}`);
});
