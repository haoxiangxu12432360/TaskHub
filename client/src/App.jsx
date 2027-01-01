import { useEffect, useState } from 'react';
import TaskForm from './components/TaskForm.jsx';
import TaskItem from './components/TaskItem.jsx';
import { getPriority, sortTasks } from './tasks.js';

// 给后端发请求的通用函数，所有增删改查都用它。
// method 是请求方法（GET / POST / PUT / DELETE），url 是接口地址，data 是要发过去的数据。
async function request(method, url, data) {
  let response;
  try {
    response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined, // 有数据才发，先转成 JSON 文字
    });
  } catch {
    // fetch 自己报错，说明根本连不上服务器
    throw new Error('连不上服务器，看看终端里的 npm start 是不是关掉了');
  }

  const result = await response.json().catch(() => ({}));
  // 服务器返回了错误（比如 400、404），把服务器给的原因交给调用的地方处理
  if (!response.ok) throw new Error(result.error || '出错了，再试一次');
  return result;
}

// 整个应用（父组件）。所有任务都存在 tasks 这个 state 里：
// 用 setTasks 改了数据，React 会自动重画页面，不用自己操作页面元素。
export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loaded, setLoaded] = useState(false); // 是否已经从服务器拿到数据
  const [error, setError] = useState(''); // 出错时显示的文字

  // 从服务器拿所有任务
  async function loadTasks() {
    const data = await request('GET', '/api/tasks');
    setTasks(data);
    setLoaded(true);
  }

  // 打开页面时拿一次。后面的 [] 表示只在第一次显示时运行
  useEffect(() => {
    loadTasks().catch((err) => setError(err.message));
  }, []);

  // 出错时：显示原因，再从服务器重新拿一次，让页面和服务器保持一致
  function handleError(err) {
    setError(err.message);
    loadTasks().catch(() => {}); // 重新拿也失败的话，就先保持现状
  }

  // 添加：要等服务器返回新任务（里面有 _id），再加进列表
  async function addTask(task) {
    setError('');
    try {
      const created = await request('POST', '/api/tasks', task);
      // 用 current 拿到最新的任务列表，再在后面加上新任务
      setTasks((current) => [...current, created]);
      return true; // 告诉 TaskForm 添加成功，可以清空表单了
    } catch (err) {
      handleError(err);
      return false;
    }
  }

  // 下面四个先改页面上的数据（点了马上有反应），再告诉服务器；服务器报错就恢复原样

  async function toggleTask(id, done) {
    setError('');
    setTasks((current) => current.map((task) => (task._id === id ? { ...task, done: done } : task)));
    try {
      await request('PUT', `/api/tasks/${id}/complete`, { done: done });
    } catch (err) {
      handleError(err);
    }
  }

  async function renameTask(id, title) {
    setError('');
    setTasks((current) => current.map((task) => (task._id === id ? { ...task, title: title } : task)));
    try {
      await request('PUT', `/api/tasks/${id}`, { title: title });
    } catch (err) {
      handleError(err);
    }
  }

  async function deleteTask(id) {
    setError('');
    setTasks((current) => current.filter((task) => task._id !== id));
    try {
      await request('DELETE', `/api/tasks/${id}`);
    } catch (err) {
      handleError(err);
    }
  }

  async function clearDone() {
    setError('');
    setTasks((current) => current.filter((task) => !task.done));
    try {
      await request('DELETE', '/api/tasks/completed');
    } catch (err) {
      handleError(err);
    }
  }

  // 顶部那行统计
  const left = tasks.filter((task) => !task.done);
  const urgent = left.filter((task) => getPriority(task) === 1);
  let summary = `还有 ${left.length} 项没完成，其中 ${urgent.length} 项紧急`;
  if (tasks.length === 0) summary = '按截止时间自动排优先级';
  else if (left.length === 0) summary = '全部完成了，休息一下吧';

  return (
    <main className="app">
      <header>
        <h1>TaskHub</h1>
        <p id="summary">{summary}</p>
      </header>

      {/* 把 addTask 通过 props 传给子组件 TaskForm，表单提交时由它来调用 */}
      <TaskForm onAdd={addTask} />

      {error && <p className="error">{error}</p>}

      <ul id="task-list">
        {sortTasks(tasks).map((task) => (
          // 每条任务交给一个 TaskItem 显示：数据和处理函数都通过 props 传下去。
          // key 帮 React 分清哪条是哪条，用任务自己的 _id
          <TaskItem
            key={task._id}
            task={task}
            onToggle={toggleTask}
            onDelete={deleteTask}
            onRename={renameTask}
          />
        ))}
      </ul>

      {loaded && tasks.length === 0 && (
        <p id="empty-message">还没有任务，在上面写下第一件要做的事吧。</p>
      )}

      <footer>
        <div className="hint">
          <p>双击任务名可以修改。</p>
          <p>P1：24 小时内截止或已逾期 · P2：3 天内截止 · P3：更晚或没有截止时间</p>
        </div>
        {tasks.some((task) => task.done) && (
          <button id="clear-done" type="button" onClick={clearDone}>
            清除已完成
          </button>
        )}
      </footer>
    </main>
  );
}
