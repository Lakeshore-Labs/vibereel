// A tiny product UI for the example video: a task list. Stand-in for your product's own React components, which a video
// imports from their source and films with Live (see videos/example/video.tsx).
import { useState, type CSSProperties } from 'react'

type Task = { title: string; done: boolean }

const card: CSSProperties = {
  width: '100%', height: '100%', boxSizing: 'border-box', padding: 48, borderRadius: 24, background: '#ffffff',
  boxShadow: '0 30px 80px rgba(15, 23, 42, 0.18)', fontFamily: 'Inter, system-ui, sans-serif', color: '#0f172a',
}
const row: CSSProperties = { display: 'flex', alignItems: 'center', gap: 18, padding: '18px 4px', borderTop: '1px solid #e2e8f0', fontSize: 30 }

export function TaskList({ initial }: { initial: Task[] }) {
  const [tasks, setTasks] = useState(initial)
  const [draft, setDraft] = useState('')
  const add = () => {
    if (!draft.trim()) return
    setTasks([...tasks, { title: draft.trim(), done: false }])
    setDraft('')
  }
  return (
    <div style={card}>
      <h1 style={{ margin: '0 0 28px', fontSize: 44, letterSpacing: '-0.03em' }}>Launch checklist</h1>
      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <input
          aria-label="New task" placeholder="Add a task" value={draft}
          onChange={(e) => { setDraft(e.target.value) }}
          style={{ flex: 1, fontSize: 28, padding: '14px 20px', borderRadius: 12, border: '2px solid #cbd5e1', outline: 'none' }}
        />
        <button type="button" onClick={add} style={{ fontSize: 28, padding: '14px 28px', borderRadius: 12, border: 0, background: '#2764ca', color: '#fff', fontWeight: 600 }}>
          Add
        </button>
      </div>
      {tasks.map((task, i) => (
        <label key={task.title} style={row}>
          <input
            type="checkbox" checked={task.done} style={{ width: 28, height: 28 }}
            onChange={() => { setTasks(tasks.map((t, j) => (j === i ? { ...t, done: !t.done } : t))) }}
          />
          <span style={{ textDecoration: task.done ? 'line-through' : 'none', color: task.done ? '#94a3b8' : undefined }}>{task.title}</span>
        </label>
      ))}
    </div>
  )
}
