import { useState, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
export default function TaskModal({ isOpen, onClose, onSubmit, task = null }) {
  const [formData, setFormData] = useState(() => ({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'Todo',
    priority: task?.priority || 'Medium',
    githubUrl: task?.githubUrl || '',
    dueDate: task?.dueDate?.slice(0, 10) || '',
  }))
  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(formData)
  }

  const panel = useRef(null)
  useEffect(() => {
    const el = panel.current
    if (el && !el.open) el.showModal()
    return () => el?.close()
  }, [])
  if (!isOpen) return null

  return (
    <dialog
      ref={panel}
      onCancel={onClose}
      data-lenis-prevent
      aria-label="Task editor"
      className="editor"
    >
      <div className="bg-white dark:bg-dark-card rounded-2xl w-full max-w-lg max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {task ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            aria-label="Close task"
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="form-input dark:bg-dark-bg dark:border-gray-700 dark:text-white"
              placeholder="Enter task title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="form-input dark:bg-dark-bg dark:border-gray-700 dark:text-white"
              placeholder="Enter task description"
            />
          </div>

          <label className="block text-sm dark:text-gray-300">
            GitHub commit or pull request
            <input
              type="url"
              value={formData.githubUrl}
              maxLength={300}
              onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
              placeholder="https://github.com/owner/repo/pull/42"
              className="form-input mt-2 dark:bg-dark-bg dark:text-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="form-input dark:bg-dark-bg dark:border-gray-700 dark:text-white"
              >
                <option value="Todo">Todo</option>
                <option value="InProgress">In Progress</option>
                <option value="Done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Priority
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="form-input dark:bg-dark-bg dark:border-gray-700 dark:text-white"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Due Date
            </label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="form-input dark:bg-dark-bg dark:border-gray-700 dark:text-white"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 btn-secondary">
              Cancel
            </button>
            <button type="submit" className="flex-1 btn-primary">
              {task ? 'Update' : 'Create'} Task
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
