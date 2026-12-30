import TaskModal from '../components/TaskModal'
import { useState, useEffect, useCallback, useRef } from 'react'
import { toast } from 'react-toastify'
import { taskService } from '../services/taskService'
import {
  Plus,
  Search,
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  Flag,
} from 'lucide-react'

const TaskCard = ({ task, onEdit, onDelete, onStatusChange }) => {
  const [showMenu, setShowMenu] = useState(false)

  const getStatusIcon = () => {
    switch (task.status) {
      case 'Done':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />
      case 'InProgress':
        return <Clock className="w-5 h-5 text-blue-500" />
      default:
        return <Circle className="w-5 h-5 text-gray-400" />
    }
  }

  const getPriorityColor = () => {
    switch (task.priority) {
      case 'High':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20'
      case 'Medium':
        return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20'
      default:
        return 'text-green-600 bg-green-50 dark:bg-green-900/20'
    }
  }

  return (
    <div className="bg-white dark:bg-dark-card rounded-xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 group">
      <div className="flex items-start gap-3">
        <button
          aria-label={task.status === 'Done' ? 'Reopen ' + task.title : 'Complete ' + task.title}
          onClick={() => onStatusChange(task._id, task.status === 'Done' ? 'Todo' : 'Done')}
          className="mt-0.5 flex-shrink-0"
        >
          {getStatusIcon()}
        </button>

        <div className="flex-1 min-w-0">
          <h3
            className={`font-medium text-gray-900 dark:text-white truncate ${
              task.status === 'Done' ? 'line-through text-gray-500' : ''
            }`}
          >
            {task.title}
          </h3>

          {task.githubUrl && (
            <a
              className="text-sm text-primary-600 hover:underline"
              href={task.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {task.githubUrl.includes('/pull/') ? 'Pull request' : 'Commit'} ·{' '}
              {task.githubUrl.split('/').filter(Boolean).at(-1).slice(0, 8)} ↗
            </a>
          )}
          {task.description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
              {task.description}
            </p>
          )}

          <div className="flex items-center gap-3 mt-3 flex-wrap">
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${getPriorityColor()}`}>
              <Flag className="w-3 h-3 inline mr-1" />
              {task.priority}
            </span>

            {task.dueDate && (
              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(task.dueDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}
              </span>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            aria-label={'Options for ' + task.title}
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg opacity-80 group-hover:opacity-100 transition-opacity"
          >
            <MoreVertical className="w-4 h-4 text-gray-500" />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-full mt-1 w-32 bg-white dark:bg-dark-card rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-20 py-1">
                <button
                  onClick={() => {
                    onEdit(task)
                    setShowMenu(false)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => {
                    onDelete(task._id)
                    setShowMenu(false)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const Tasks = () => {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)

  const requestId = useRef(0)
  const fetchTasks = useCallback(async () => {
    const id = ++requestId.current
    try {
      const params = {}
      if (filterStatus) params.status = filterStatus
      if (filterPriority) params.priority = filterPriority

      const response = await taskService.getAll(params)
      if (id === requestId.current) setTasks(response.data.tasks)
    } catch (err) {
      console.error('Failed to fetch tasks:', err)
      toast.error('Failed to load tasks')
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [filterPriority, filterStatus])
  useEffect(() => {
    const timer = setTimeout(fetchTasks, 0)
    return () => clearTimeout(timer)
  }, [fetchTasks])

  const handleCreateTask = async (formData) => {
    try {
      await taskService.create(formData)
      toast.success('Task created successfully')
      setIsModalOpen(false)
      fetchTasks()
    } catch (err) {
      console.error('Failed to create task:', err)
      toast.error(err.response?.data?.error || 'Failed to create task')
    }
  }

  const handleUpdateTask = async (formData) => {
    try {
      await taskService.update(editingTask._id, formData)
      toast.success('Task updated successfully')
      setIsModalOpen(false)
      setEditingTask(null)
      fetchTasks()
    } catch (err) {
      console.error('Failed to update task:', err)
      toast.error(err.response?.data?.error || 'Failed to update task')
    }
  }

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Are you sure you want to delete this task?')) return

    try {
      await taskService.delete(taskId)
      toast.success('Task deleted successfully')
      fetchTasks()
    } catch (err) {
      console.error('Failed to delete task:', err)
      toast.error('Failed to delete task')
    }
  }

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await taskService.updateStatus(taskId, newStatus)
      fetchTasks()
    } catch (err) {
      console.error('Failed to update status:', err)
      toast.error('Failed to update status')
    }
  }

  const handleEdit = (task) => {
    setEditingTask(task)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingTask(null)
  }

  const filteredTasks = tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const tasksByStatus = {
    Todo: filteredTasks.filter((t) => t.status === 'Todo'),
    InProgress: filteredTasks.filter((t) => t.status === 'InProgress'),
    Done: filteredTasks.filter((t) => t.status === 'Done'),
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tasks</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage and track your tasks</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          New Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            className="form-input pl-10 dark:bg-dark-card dark:border-gray-700 dark:text-white"
          />
        </div>

        <div className="flex gap-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="form-input dark:bg-dark-card dark:border-gray-700 dark:text-white"
          >
            <option value="">All Status</option>
            <option value="Todo">Todo</option>
            <option value="InProgress">In Progress</option>
            <option value="Done">Done</option>
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="form-input dark:bg-dark-card dark:border-gray-700 dark:text-white"
          >
            <option value="">All Priority</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </div>

      {/* Task Columns */}
      <div className="grid md:grid-cols-3 gap-6">
        {['Todo', 'InProgress', 'Done'].map((status) => (
          <div key={status} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                {status === 'Todo' && <Circle className="w-4 h-4 text-gray-400" />}
                {status === 'InProgress' && <Clock className="w-4 h-4 text-blue-500" />}
                {status === 'Done' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                {status === 'InProgress' ? 'In Progress' : status}
              </h3>
              <span className="text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full">
                {tasksByStatus[status].length}
              </span>
            </div>

            <div className="space-y-3">
              {tasksByStatus[status].map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  onEdit={handleEdit}
                  onDelete={handleDeleteTask}
                  onStatusChange={handleStatusChange}
                />
              ))}

              {tasksByStatus[status].length === 0 && (
                <div className="text-center py-8 text-gray-400 dark:text-gray-500">No tasks</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Task Modal */}
      {isModalOpen && (
        <TaskModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onSubmit={editingTask ? handleUpdateTask : handleCreateTask}
          task={editingTask}
        />
      )}
    </div>
  )
}

export default Tasks
