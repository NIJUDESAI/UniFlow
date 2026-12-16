import express from 'express'
import authMiddleware from '../middleware/auth.js'
import { VALID_ATTENDANCE_STATUSES } from '../models/Attendance.js'
import {
  getAllAttendance,
  createAttendance,
  updateAttendance,
  markAttendance,
  deleteAttendance
} from '../storage/attendanceStorage.js'

const router = express.Router()

// Require JWT authentication for all attendance operations
router.use(authMiddleware)

// GET /api/attendance - Retrieve all subjects for the authenticated student
router.get('/', async (req, res) => {
  try {
    const records = await getAllAttendance(req.userId)
    res.json(records)
  } catch (error) {
    console.error('GET /api/attendance error:', error.message)
    res.status(500).json({ error: 'Failed to retrieve attendance records' })
  }
})

// POST /api/attendance - Create a new subject for attendance tracking
router.post('/', async (req, res) => {
  try {
    const { subject, code, targetPercentage, totalClasses, attendedClasses } = req.body || {}

    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ error: 'Subject name is required' })
    }

    if (targetPercentage !== undefined) {
      const target = Number(targetPercentage)
      if (isNaN(target) || target < 1 || target > 100) {
        return res.status(400).json({ error: 'Target percentage must be between 1 and 100' })
      }
    }

    if (totalClasses !== undefined && (isNaN(Number(totalClasses)) || Number(totalClasses) < 0)) {
      return res.status(400).json({ error: 'Total classes must be a non-negative number' })
    }

    if (attendedClasses !== undefined && (isNaN(Number(attendedClasses)) || Number(attendedClasses) < 0)) {
      return res.status(400).json({ error: 'Attended classes must be a non-negative number' })
    }

    const total = totalClasses !== undefined ? Number(totalClasses) : 0
    const attended = attendedClasses !== undefined ? Number(attendedClasses) : 0
    if (attended > total) {
      return res.status(400).json({ error: 'Attended classes cannot exceed total classes' })
    }

    const created = await createAttendance(req.userId, {
      subject,
      code,
      targetPercentage: targetPercentage !== undefined ? Number(targetPercentage) : 75,
      totalClasses: total,
      attendedClasses: attended
    })

    res.status(201).json(created)
  } catch (error) {
    console.error('POST /api/attendance error:', error.message)
    res.status(500).json({ error: 'Failed to create attendance subject' })
  }
})

// POST /api/attendance/:id/mark - Record Present or Absent for a subject
router.post('/:id/mark', async (req, res) => {
  try {
    const attendanceId = Number(req.params.id)
    if (isNaN(attendanceId) || !Number.isInteger(attendanceId) || attendanceId <= 0) {
      return res.status(400).json({ error: 'Invalid subject ID. Must be a positive integer.' })
    }

    const { status, date, note } = req.body || {}
    if (!status || !VALID_ATTENDANCE_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Status must be either Present or Absent' })
    }

    if (date !== undefined && date !== null && date !== '') {
      if (typeof date !== 'string' && !(date instanceof Date)) {
        return res.status(400).json({ error: 'Invalid attendance date' })
      }
      const parsedDate = new Date(date)
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({ error: 'Invalid attendance date' })
      }
      if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
        if (parsedDate.toISOString().slice(0, 10) !== date.trim()) {
          return res.status(400).json({ error: 'Invalid calendar date' })
        }
      }
    }

    const updated = await markAttendance(req.userId, attendanceId, { status, date, note })
    if (!updated) {
      return res.status(404).json({ error: 'Subject not found' })
    }

    res.json(updated)
  } catch (error) {
    console.error(`POST /api/attendance/${req.params.id}/mark error:`, error.message)
    res.status(500).json({ error: 'Failed to mark attendance' })
  }
})

// PATCH /api/attendance/:id - Update subject name, code, or targetPercentage
router.patch('/:id', async (req, res) => {
  try {
    const attendanceId = Number(req.params.id)
    if (isNaN(attendanceId) || !Number.isInteger(attendanceId) || attendanceId <= 0) {
      return res.status(400).json({ error: 'Invalid subject ID. Must be a positive integer.' })
    }

    const { subject, code, targetPercentage } = req.body || {}

    if (subject !== undefined && (typeof subject !== 'string' || !subject.trim())) {
      return res.status(400).json({ error: 'Subject name cannot be empty' })
    }

    if (targetPercentage !== undefined) {
      const target = Number(targetPercentage)
      if (isNaN(target) || target < 1 || target > 100) {
        return res.status(400).json({ error: 'Target percentage must be between 1 and 100' })
      }
    }

    const updates = {}
    if (subject !== undefined) updates.subject = subject
    if (code !== undefined) updates.code = code
    if (targetPercentage !== undefined) updates.targetPercentage = Number(targetPercentage)

    const updated = await updateAttendance(req.userId, attendanceId, updates)
    if (!updated) {
      return res.status(404).json({ error: 'Subject not found' })
    }

    res.json(updated)
  } catch (error) {
    console.error(`PATCH /api/attendance/${req.params.id} error:`, error.message)
    res.status(500).json({ error: 'Failed to update subject' })
  }
})

// DELETE /api/attendance/:id - Delete a subject belonging to the authenticated student
router.delete('/:id', async (req, res) => {
  try {
    const attendanceId = Number(req.params.id)
    if (isNaN(attendanceId) || !Number.isInteger(attendanceId) || attendanceId <= 0) {
      return res.status(400).json({ error: 'Invalid subject ID. Must be a positive integer.' })
    }

    const deleted = await deleteAttendance(req.userId, attendanceId)
    if (!deleted) {
      return res.status(404).json({ error: 'Subject not found' })
    }

    res.json({ message: 'Subject deleted successfully', subject: deleted })
  } catch (error) {
    console.error(`DELETE /api/attendance/${req.params.id} error:`, error.message)
    res.status(500).json({ error: 'Failed to delete subject' })
  }
})

export default router

