import { useState } from 'react';

// 添加任务的表单（子组件）。
// onAdd 是父组件 App 通过 props 传进来的函数：表单只负责收集输入，真正的添加交给 App。
// 每个输入框的值都存在 state 里，输入时用 onChange 更新，这样提交时直接读 state 就行。
export default function TaskForm({ onAdd }) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [type, setType] = useState('homework');

  async function handleSubmit(event) {
    event.preventDefault(); // 表单默认会刷新页面，先拦住

    const trimmed = title.trim();
    if (!trimmed) return; // 只输入了空格就不加

    const ok = await onAdd({ title: trimmed, due: due, type: type });
    if (ok) {
      // 添加成功才清空；失败的话保留输入，方便再试
      setTitle('');
      setDue('');
      setType('homework');
    }
  }

  return (
    <form id="task-form" onSubmit={handleSubmit}>
      <input
        id="task-title"
        type="text"
        placeholder="要做什么？"
        required
        autoFocus
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />

      <div className="form-row">
        <label htmlFor="task-due">截止</label>
        <input
          id="task-due"
          type="datetime-local"
          value={due}
          onChange={(event) => setDue(event.target.value)}
        />

        <label htmlFor="task-type">类型</label>
        <select id="task-type" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="homework">作业</option>
          <option value="exam">考试</option>
          <option value="admin">事务</option>
        </select>

        <button type="submit">添加</button>
      </div>
    </form>
  );
}
