import { BarChart3, CheckCircle2, Clock, AlertTriangle, TrendingUp } from 'lucide-react'
import './DashboardInsights.css'

/**
 * Formats a Date object as a local YYYY-MM-DD calendar date string.
 */
function getLocalIsoDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Extracts a validated YYYY-MM-DD string from a dueDate value, or '' if missing/invalid.
 */
function extractDueIsoDate(dueDate) {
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
 * Presentational Dashboard Insights component.
 * Computes overall statistics, completion progress, priority distribution,
 * and a 7-day task creation overview from the existing tasks prop.
 */
export function DashboardInsights({ tasks = [] }) {
  const totalTasks = tasks.length
  const completedTasks = tasks.filter((t) => Boolean(t.done)).length
  const pendingTasks = totalTasks - completedTasks
  const completionPercentage =
    totalTasks > 0 ? Math.min(100, Math.round((completedTasks / totalTasks) * 100)) : 0

  const today = new Date()
  const todayIso = getLocalIsoDate(today)

  const overdueTasks = tasks.filter((task) => {
    if (task.done) return false
    const dueIso = extractDueIsoDate(task.dueDate)
    return Boolean(dueIso) && dueIso < todayIso
  }).length

  // Priority distribution (treat missing priority as Medium for legacy tasks)
  const highCount = tasks.filter((t) => (t.priority || 'Medium') === 'High').length
  const mediumCount = tasks.filter((t) => (t.priority || 'Medium') === 'Medium').length
  const lowCount = tasks.filter((t) => (t.priority || 'Medium') === 'Low').length

  const highPct = totalTasks > 0 ? Math.round((highCount / totalTasks) * 100) : 0
  const mediumPct = totalTasks > 0 ? Math.round((mediumCount / totalTasks) * 100) : 0
  const lowPct = totalTasks > 0 ? Math.round((lowCount / totalTasks) * 100) : 0

  // Build rolling 7-day calendar window ending today using createdAt ONLY
  const last7Days = Array.from({ length: 7 }, (_, index) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - index))
    return {
      iso: getLocalIsoDate(d),
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      createdCount: 0,
      currentlyCompletedCount: 0
    }
  })

  const dayMap = new Map(last7Days.map((day) => [day.iso, day]))

  tasks.forEach((task) => {
    if (!task.createdAt) return
    const createdDate = new Date(task.createdAt)
    if (isNaN(createdDate.getTime())) return
    const createdIso = getLocalIsoDate(createdDate)
    const bucket = dayMap.get(createdIso)
    if (bucket) {
      bucket.createdCount += 1
      if (task.done) {
        bucket.currentlyCompletedCount += 1
      }
    }
  })

  const weeklyCreatedTotal = last7Days.reduce((sum, d) => sum + d.createdCount, 0)
  const weeklyCompletedTotal = last7Days.reduce((sum, d) => sum + d.currentlyCompletedCount, 0)
  const maxDailyCreated = Math.max(1, ...last7Days.map((d) => d.createdCount))

  return (
    <section className="panel insights-panel" aria-label="Dashboard Insights">
      <div className="panel-heading insights-heading">
        <div>
          <h2>Task Insights</h2>
          <p>Live overview of your task progress, priorities, and weekly activity.</p>
        </div>
        <span className="insights-badge">
          <BarChart3 size={14} />
          <span>{completionPercentage}% Done</span>
        </span>
      </div>

      {/* Overall Task Statistics */}
      <div className="insights-summary-grid">
        <div className="insights-metric-card">
          <span className="insights-metric-label">Total Tasks</span>
          <strong className="insights-metric-value">{totalTasks}</strong>
        </div>
        <div className="insights-metric-card">
          <span className="insights-metric-label">
            <CheckCircle2 size={13} className="insights-icon-green" /> Completed
          </span>
          <strong className="insights-metric-value">{completedTasks}</strong>
        </div>
        <div className="insights-metric-card">
          <span className="insights-metric-label">
            <Clock size={13} className="insights-icon-purple" /> Pending
          </span>
          <strong className="insights-metric-value">{pendingTasks}</strong>
        </div>
        <div className="insights-metric-card">
          <span className="insights-metric-label">
            <AlertTriangle size={13} className="insights-icon-red" /> Overdue
          </span>
          <strong className={`insights-metric-value ${overdueTasks > 0 ? 'insights-value-overdue' : ''}`}>
            {overdueTasks}
          </strong>
        </div>
      </div>

      {/* Completion Progress + Priority Distribution + Weekly Overview */}
      <div className="insights-details-grid">
        <div className="insights-subcard">
          <div className="insights-subcard-header">
            <h3>Completion Progress</h3>
            <span className="insights-subcard-meta">
              {completedTasks} / {totalTasks} completed ({completionPercentage}%)
            </span>
          </div>
          <div className="progress-track insights-progress-track">
            <div
              className="progress-fill green-fill"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>

          <h3 className="insights-priority-title">Priority Distribution</h3>
          <div className="insights-priority-list">
            <div className="insights-priority-row">
              <div className="insights-priority-label">
                <span className="priority-badge priority-high">High</span>
                <span>{highCount}</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill insights-fill-high" style={{ width: `${highPct}%` }} />
              </div>
            </div>

            <div className="insights-priority-row">
              <div className="insights-priority-label">
                <span className="priority-badge priority-medium">Medium</span>
                <span>{mediumCount}</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill insights-fill-medium" style={{ width: `${mediumPct}%` }} />
              </div>
            </div>

            <div className="insights-priority-row">
              <div className="insights-priority-label">
                <span className="priority-badge priority-low">Low</span>
                <span>{lowCount}</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill insights-fill-low" style={{ width: `${lowPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="insights-subcard">
          <div className="insights-subcard-header">
            <h3>Weekly Activity (Last 7 Days)</h3>
            <span className="insights-subcard-meta">
              <TrendingUp size={12} /> {weeklyCreatedTotal} created · {weeklyCompletedTotal} currently done
            </span>
          </div>

          {weeklyCreatedTotal === 0 ? (
            <div className="insights-weekly-empty">
              <p>No tasks with creation dates in the last 7 days.</p>
            </div>
          ) : (
            <>
              <div className="insights-weekly-chart" role="img" aria-label="Tasks created in the last 7 days">
                {last7Days.map((day) => {
                  const totalHeightPct = Math.round((day.createdCount / maxDailyCreated) * 100)
                  const doneRatioPct =
                    day.createdCount > 0
                      ? Math.round((day.currentlyCompletedCount / day.createdCount) * 100)
                      : 0

                  return (
                    <div className="insights-bar-col" key={day.iso}>
                      <span className="insights-bar-count">{day.createdCount}</span>
                      <div className="insights-bar-track" title={`${day.label}: ${day.createdCount} created, ${day.currentlyCompletedCount} currently completed`}>
                        <div
                          className="insights-bar-fill"
                          style={{ height: `${totalHeightPct}%` }}
                        >
                          {day.currentlyCompletedCount > 0 && (
                            <div
                              className="insights-bar-done-fill"
                              style={{ height: `${doneRatioPct}%` }}
                            />
                          )}
                        </div>
                      </div>
                      <span className="insights-bar-label">{day.label}</span>
                    </div>
                  )
                })}
              </div>
              <div className="insights-chart-legend">
                <span><i className="legend-dot created" /> Created</span>
                <span><i className="legend-dot completed" /> Currently completed</span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

export default DashboardInsights

