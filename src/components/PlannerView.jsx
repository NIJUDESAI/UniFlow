import { useState } from 'react'
import {
  Search,
  Plus,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
  ClipboardCheck,
  X,
  Filter
} from 'lucide-react'
import './PlannerView.css'

/**
 * Extracts a validated YYYY-MM-DD string from a dueDate value, or '' if missing/invalid.
 */
function extractIsoDate(dueDate) {
  if (!dueDate) return ''
  if (typeof dueDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dueDate)) {
    const iso = dueDate.slice(0, 10)
    const check = new Date(`${iso}T00:00:00Z`)
    if (!isNaN(check.getTime()) && check.toISOString().slice(0, 10) === iso) {
      return iso
    }
    return ''
  }
  const parsed = new Date(dueDate)
  if (isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

/**
 * Returns today's local calendar date as YYYY-MM-DD.
 */
function getTodayLocalIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Formats a stored dueDate safely without timezone off-by-one-day shifts.
 * Returns "No due date" when missing.
 */
function formatDueDate(dueDate) {
  const isoDate = extractIsoDate(dueDate)
  if (!isoDate) return 'No due date'
  const [year, month, day] = isoDate.split('-').map(Number)
  const utcDate = new Date(Date.UTC(year, month - 1, day))
  return utcDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  })
}

/**
 * Formats the backend-generated createdAt timestamp into a readable date.
 * Returns "Not available" for legacy tasks missing createdAt.
 */
function formatCreatedDate(createdAt) {
  if (!createdAt) return 'Not available'
  const parsed = new Date(createdAt)
  if (isNaN(parsed.getTime())) return 'Not available'
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

/**
 * Dedicated Planner page displaying all tasks for the authenticated student
 * with search, status filtering, and full task CRUD actions.
 */
export function PlannerView({
  tasks,
  tasksLoading,
  tasksError,
  deletingTaskId,
  onRetry,
  onToggleTask,
  onAddTask,
  onEditTask,
  onDeleteTask
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'pending' | 'completed'
  const [priorityFilter, setPriorityFilter] = useState('all') // 'all' | 'High' | 'Medium' | 'Low'
  const [sortOrder, setSortOrder] = useState('default') // 'default' | 'earliest' | 'latest'

  const totalCount = tasks.length
  const completedCount = tasks.filter((task) => task.done).length
  const pendingCount = totalCount - completedCount
  const completionPercentage =
    totalCount > 0 ? Math.min(100, Math.round((completedCount / totalCount) * 100)) : 0

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const todayIsoDate = getTodayLocalIsoDate()

  const filteredTasks = tasks.filter((task) => {
    if (statusFilter === 'pending' && task.done) return false
    if (statusFilter === 'completed' && !task.done) return false

    const effectivePriority = task.priority || 'Medium'
    if (priorityFilter !== 'all' && effectivePriority !== priorityFilter) return false

    if (normalizedQuery) {
      const titleMatch = (task.title || '').toLowerCase().includes(normalizedQuery)
      const subjectMatch = (task.subject || '').toLowerCase().includes(normalizedQuery)
      if (!titleMatch && !subjectMatch) return false
    }

    return true
  })

  const displayedTasks =
    sortOrder === 'default'
      ? filteredTasks
      : [...filteredTasks].sort((a, b) => {
          const aIso = extractIsoDate(a.dueDate)
          const bIso = extractIsoDate(b.dueDate)
          if (!aIso && !bIso) return 0
          if (!aIso) return 1
          if (!bIso) return -1
          return sortOrder === 'earliest'
            ? aIso.localeCompare(bIso)
            : bIso.localeCompare(aIso)
        })

  const hasActiveFilters =
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    sortOrder !== 'default' ||
    normalizedQuery.length > 0

  const handleClearFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setPriorityFilter('all')
    setSortOrder('default')
  }

  return (
    <div className="planner-page">
      {/* Header Row */}
      <section className="welcome-row planner-header-row">
        <div>
          <p className="eyebrow">TASK PLANNER</p>
          <h1>My Planner</h1>
          <p className="welcome-subtitle">
            {totalCount === 0
              ? 'Organize your study tasks and track your daily progress.'
              : `${completedCount} of ${totalCount} ${totalCount === 1 ? 'task' : 'tasks'} completed (${completionPercentage}%)`}
          </p>
        </div>

        <div className="planner-header-actions">
          <button
            type="button"
            className="planner-add-btn"
            onClick={onAddTask}
          >
            <Plus size={16} />
            <span>Add Task</span>
          </button>
        </div>
      </section>

      {/* Main Planner Panel */}
      <section className="panel planner-panel">
        {/* Toolbar: Search + Status Filters */}
        <div className="planner-toolbar">
          <div className="planner-search-wrapper">
            <Search size={16} className="planner-search-icon" />
            <input
              type="search"
              className="planner-search-input"
              placeholder="Search by task title or subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search tasks by title or subject"
            />
            {searchQuery && (
              <button
                type="button"
                className="planner-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="planner-controls-group">
            <select
              className="planner-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter tasks by priority"
            >
              <option value="all">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              className="planner-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort tasks by due date"
            >
              <option value="default">Default Order</option>
              <option value="earliest">Due Date: Earliest First</option>
              <option value="latest">Due Date: Latest First</option>
            </select>
          </div>

          <div className="planner-filter-tabs" role="tablist" aria-label="Filter tasks by status">
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'all'}
              className={`planner-filter-tab ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              <span>All</span>
              <span className="planner-filter-count">{totalCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'pending'}
              className={`planner-filter-tab ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              <span>Pending</span>
              <span className="planner-filter-count">{pendingCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'completed'}
              className={`planner-filter-tab ${statusFilter === 'completed' ? 'active' : ''}`}
              onClick={() => setStatusFilter('completed')}
            >
              <span>Completed</span>
              <span className="planner-filter-count">{completedCount}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {totalCount > 0 && (
          <div className="planner-progress-strip">
            <div className="progress-track">
              <div
                className="progress-fill green-fill"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>
        )}

        {/* API Error Alert */}
        {tasksError && (
          <div className="tasks-error-banner" role="alert">
            <div className="tasks-error-text">
              <AlertCircle size={15} />
              <span>{tasksError}</span>
            </div>
            <button type="button" className="retry-tasks-btn" onClick={onRetry}>
              <RefreshCw size={11} /> Retry
            </button>
          </div>
        )}

        {/* Task List & Empty/Loading States */}
        {tasksLoading ? (
          <div className="tasks-status-message">
            <Loader2 size={18} className="spin-icon" />
            <span>Loading tasks...</span>
          </div>
        ) : totalCount === 0 ? (
          <div className="tasks-empty-message planner-empty-state">
            <ClipboardCheck size={28} />
            <p className="planner-empty-title">No tasks in your planner yet</p>
            <p className="planner-empty-subtitle">
              Create your first study task to start organizing your schedule.
            </p>
            <button
              type="button"
              className="planner-empty-action-btn"
              onClick={onAddTask}
            >
              <Plus size={14} /> Add your first task
            </button>
          </div>
        ) : displayedTasks.length === 0 ? (
          <div className="tasks-empty-message planner-empty-state">
            <Filter size={26} />
            <p className="planner-empty-title">No tasks match your filters</p>
            <p className="planner-empty-subtitle">
              Try adjusting your search query or switching to a different filter.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="planner-clear-filters-btn"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="task-list planner-task-list">
            {displayedTasks.map((task) => {
              const dueIso = extractIsoDate(task.dueDate)
              const isOverdue = !task.done && Boolean(dueIso) && dueIso < todayIsoDate

              return (
                <div
                  className={`task-row planner-task-row ${task.done ? 'planner-task-completed' : ''} ${isOverdue ? 'planner-task-overdue' : ''}`}
                  key={task.id}
                >
                <button
                  type="button"
                  className={`task-check ${task.done ? 'task-done' : ''}`}
                  onClick={() => onToggleTask(task.id)}
                  disabled={deletingTaskId === task.id}
                  aria-label={`Mark "${task.title}" as ${task.done ? 'incomplete' : 'complete'}`}
                  role="checkbox"
                  aria-checked={task.done}
                >
                  {task.done && <CheckCircle2 size={17} />}
                </button>

                <div className="task-details">
                  <strong className={task.done ? 'planner-title-done' : ''}>
                    {task.title}
                  </strong>
                  <div className="planner-task-meta">
                    <span className="planner-subject-badge">{task.subject || 'General'}</span>
                    <span className={`planner-status-pill ${task.done ? 'done' : 'pending'}`}>
                      {task.done ? 'Completed' : 'Pending'}
                    </span>
                    <span className={`priority-badge priority-${(task.priority || 'Medium').toLowerCase()}`}>
                      {task.priority || 'Medium'}
                    </span>
                    <span className="planner-date-text">
                      Due: {formatDueDate(task.dueDate)}
                    </span>
                    {isOverdue && (
                      <span className="planner-overdue-badge">Overdue</span>
                    )}
                    <span className="planner-date-text">
                      Created: {formatCreatedDate(task.createdAt)}
                    </span>
                  </div>
                </div>

                <span className="task-time">
                  <Clock size={14} /> {task.time || 'Today'}
                </span>

                <div className="task-actions">
                  <button
                    type="button"
                    className="task-action-btn edit-btn"
                    onClick={() => onEditTask(task)}
                    disabled={deletingTaskId === task.id}
                    title="Edit task"
                    aria-label={`Edit "${task.title}"`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="task-action-btn delete-btn"
                    onClick={() => onDeleteTask(task)}
                    disabled={deletingTaskId !== null}
                    title="Delete task"
                    aria-label={`Delete "${task.title}"`}
                  >
                    {deletingTaskId === task.id ? (
                      <Loader2 size={14} className="spin-icon" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default PlannerView

