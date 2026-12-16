import express from 'express'
import authMiddleware from '../middleware/auth.js'
import { VALID_PRIORITIES } from '../models/Task.js'
import {
  getAllTasks,
  createTask,
  updateTask,
  deleteTask
} from '../storage/taskStorage.js'

const router = express.Router()

// Require JWT authentication for all task operations
router.use(authMiddleware)

/**
 * Validate an optional dueDate input.
 * Accepts null, empty string, valid Date, or valid ISO/YYYY-MM-DD date string.
 * @param {*} value
 * @returns {{ valid: boolean, value: Date|null }}
 */
function validateDueDate(value) {
  if (value === null || (typeof value === 'string' && value.trim() === '')) {
    return { valid: true, value: null }
  }

  if (typeof value !== 'string' && !(value instanceof Date)) {
    return { valid: false, value: null }
  }

  const parsed = new Date(value)
  if (isNaN(parsed.getTime())) {
    return { valid: false, value: null }
  }

  // Strictly reject invalid calendar dates like 2026-02-30 that JS Date rolls over
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    if (parsed.toISOString().slice(0, 10) !== value.trim()) {
      return { valid: false, value: null }
    }
  }

  return { valid: true, value: parsed }
}

// GET /api/tasks - Retrieve all tasks belonging to the authenticated student
router.get('/', async (req, res) => {
  try {
    const tasks = await getAllTasks(req.userId)
    res.json(tasks)
  } catch (error) {
    console.error('GET /api/tasks error:', error.message)
    res.status(500).json({ error: 'Failed to retrieve tasks' })
  }
})

// POST /api/tasks - Create a new task for the authenticated student
router.post('/', async (req, res) => {
  try {
    const { title, subject, time, done, dueDate, priority } = req.body || {}

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Task title is required' })
    }

    if (priority !== undefined && (typeof priority !== 'string' || !VALID_PRIORITIES.includes(priority))) {
      return res.status(400).json({ error: 'Invalid priority. Must be High, Medium, or Low.' })
    }

    let validatedDueDate
    if (dueDate !== undefined) {
      const dateCheck = validateDueDate(dueDate)
      if (!dateCheck.valid) {
        return res.status(400).json({ error: 'Invalid dueDate. Please provide a valid date.' })
      }
      validatedDueDate = dateCheck.value
    }

    // Pass only allowable fields; client cannot provide id, userId, or createdAt
    const newTask = await createTask(
      {
        title,
        subject,
        time,
        done,
        dueDate: validatedDueDate,
        priority
      },
      req.userId
    )
    res.status(201).json(newTask)
  } catch (error) {
    console.error('POST /api/tasks error:', error.message)
    res.status(500).json({ error: 'Failed to create task' })
  }
})

// PATCH /api/tasks/:id - Update an existing task belonging to the authenticated student
router.patch('/:id', async (req, res) => {
  try {
    const taskId = Number(req.params.id)
    if (isNaN(taskId) || !Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: 'Invalid task ID. Must be a positive integer.' })
    }

    const { title, subject, time, done, dueDate, priority } = req.body || {}

    if (priority !== undefined && (typeof priority !== 'string' || !VALID_PRIORITIES.includes(priority))) {
      return res.status(400).json({ error: 'Invalid priority. Must be High, Medium, or Low.' })
    }

    const updates = {}
    if (title !== undefined) updates.title = title
    if (subject !== undefined) updates.subject = subject
    if (time !== undefined) updates.time = time
    if (done !== undefined) updates.done = done
    if (priority !== undefined) updates.priority = priority

    if (dueDate !== undefined) {
      const dateCheck = validateDueDate(dueDate)
      if (!dateCheck.valid) {
        return res.status(400).json({ error: 'Invalid dueDate. Please provide a valid date.' })
      }
      updates.dueDate = dateCheck.value
    }

    const updatedTask = await updateTask(taskId, updates, req.userId)
    if (!updatedTask) {
      return res.status(404).json({ error: 'Task not found' })
    }

    res.json(updatedTask)
  } catch (error) {
    console.error(`PATCH /api/tasks/${req.params.id} error:`, error.message)
    res.status(500).json({ error: 'Failed to update task' })
  }
})

// DELETE /api/tasks/:id - Delete a task belonging to the authenticated student
router.delete('/:id', async (req, res) => {
  try {
    const taskId = Number(req.params.id)
    if (isNaN(taskId) || !Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: 'Invalid task ID. Must be a positive integer.' })
    }

    const deletedTask = await deleteTask(taskId, req.userId)
    if (!deletedTask) {
      return res.status(404).json({ error: 'Task not found' })
    }

    res.json({ message: 'Task deleted successfully', task: deletedTask })
  } catch (error) {
    console.error(`DELETE /api/tasks/${req.params.id} error:`, error.message)
    res.status(500).json({ error: 'Failed to delete task' })
  }
})

export default router
