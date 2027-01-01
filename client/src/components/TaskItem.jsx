import { useRef, useState } from 'react';
import { TYPE_NAMES, formatDue, getPriority, isOverdue } from '../tasks.js';

// 一条任务（子组件）。双击任务名可以修改：回车或点别处保存，按 Esc 取消。
// props 里：task 是这条任务的数据；onToggle、onDelete、onRename 是父组件 App 传进来的函数，
// 子组件不直接改数据，而是调用这些函数，让 App 去改。
export default function TaskItem({ task, onToggle, onDelete, onRename }) {
  const [editing, setEditing] = useState(false); // 是否正在修改
  const [draft, setDraft] = useState(''); // 编辑框里的文字
  // useRef 存的值改了不会让页面重画，适合用来记"这次修改已经处理过了"
  const finished = useRef(false);

  const priority = getPriority(task);

  function startEdit() {
    finished.current = false;
    setDraft(task.title);
    setEditing(true);
  }

  function finishEdit(save) {
    if (finished.current) return; // 回车和失去焦点可能先后触发，只处理第一次
    finished.current = true;
    setEditing(false);

    const newTitle = draft.trim();
    if (save && newTitle && newTitle !== task.title) onRename(task._id, newTitle); // 改成空的就当没改
  }

  function handleKeyDown(event) {
    // 中文输入法还在选字，这时的回车不算
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter') finishEdit(true);
    if (event.key === 'Escape') finishEdit(false);
  }

  return (
    <li className={task.done ? 'task done' : `task p${priority}`}>
      <input
        type="checkbox"
        className="toggle"
        checked={task.done}
        onChange={(event) => onToggle(task._id, event.target.checked)}
      />

      <div className="task-body">
        {editing ? (
          <input
            className="edit"
            value={draft}
            autoFocus
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => finishEdit(true)}
          />
        ) : (
          <span className="title" onDoubleClick={startEdit}>
            {task.title}
          </span>
        )}

        <div className="meta">
          <span className="badge">{task.done ? '已完成' : `P${priority}`}</span>
          <span className={`tag ${task.type}`}>{TYPE_NAMES[task.type] || '其他'}</span>
          <span className={isOverdue(task) ? 'due overdue' : 'due'}>{formatDue(task)}</span>
        </div>
      </div>

      <button className="delete" onClick={() => onDelete(task._id)}>
        删除
      </button>
    </li>
  );
}
