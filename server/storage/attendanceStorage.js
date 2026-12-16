import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import Attendance, { VALID_ATTENDANCE_STATUSES } from '../models/Attendance.js'
import { isDbConnected } from '../db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const ATTENDANCE_FILE = path.join(__dirname, '..', 'attendance.json')

function readAttendanceFile() {
  try {
    if (!fs.existsSync(ATTENDANCE_FILE)) {
      fs.writeFileSync(ATTENDANCE_FILE, JSON.stringify([], null, 2), 'utf-8')
      return []
    }
    const data = fs.readFileSync(ATTENDANCE_FILE, 'utf-8')
    const parsed = JSON.parse(data)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.error('Error reading attendance file:', error.message)
    return []
  }
}

function writeAttendanceFile(records) {
  try {
    fs.writeFileSync(ATTENDANCE_FILE, JSON.stringify(records, null, 2), 'utf-8')
    return true
  } catch (error) {
    console.error('Error writing attendance file:', error.message)
    return false
  }
}

function formatAttendance(doc) {
  const history = Array.isArray(doc.history)
    ? doc.history.map((entry) => ({
        date: entry.date,
        status: entry.status,
        note: entry.note || ''
      }))
    : []

  return {
    id: doc.id,
    subject: doc.subject,
    code: doc.code || '',
    targetPercentage: typeof doc.targetPercentage === 'number' ? doc.targetPercentage : 75,
    totalClasses: typeof doc.totalClasses === 'number' ? doc.totalClasses : 0,
    attendedClasses: typeof doc.attendedClasses === 'number' ? doc.attendedClasses : 0,
    history,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null
  }
}

export async function getAllAttendance(userId) {
  if (!userId) return []

  if (isDbConnected()) {
    try {
      const records = await Attendance.find({ userId }, { _id: 0, __v: 0 })
        .sort({ id: 1 })
        .lean()
      return records.map(formatAttendance)
    } catch (error) {
      console.error('[MongoDB] Failed to retrieve attendance, falling back to JSON storage:', error.message)
    }
  }

  const records = readAttendanceFile()
  return records
    .filter((r) => r.userId && String(r.userId) === String(userId))
    .sort((a, b) => a.id - b.id)
    .map(formatAttendance)
}

export async function createAttendance(userId, data = {}) {
  if (!userId) {
    throw new Error('User ID is required to create an attendance subject')
  }

  const subject = String(data.subject || '').trim()
  const code = typeof data.code === 'string' ? data.code.trim() : ''
  const targetPercentage =
    typeof data.targetPercentage === 'number' && !isNaN(data.targetPercentage)
      ? Math.min(100, Math.max(1, data.targetPercentage))
      : 75
  const totalClasses =
    typeof data.totalClasses === 'number' && data.totalClasses >= 0
      ? Math.floor(data.totalClasses)
      : 0
  const attendedClasses =
    typeof data.attendedClasses === 'number' && data.attendedClasses >= 0
      ? Math.min(totalClasses, Math.floor(data.attendedClasses))
      : 0

  if (isDbConnected()) {
    try {
      const lastRecord = await Attendance.findOne({ userId }).sort({ id: -1 }).select('id').lean()
      let finalId = lastRecord && typeof lastRecord.id === 'number' ? lastRecord.id + 1 : 1

      while (await Attendance.exists({ userId, id: finalId })) {
        finalId++
      }

      const created = await Attendance.create({
        userId,
        id: finalId,
        subject,
        code,
        targetPercentage,
        totalClasses,
        attendedClasses,
        history: []
      })

      return formatAttendance(created)
    } catch (error) {
      console.error('[MongoDB] Failed to create attendance subject, falling back to JSON storage:', error.message)
    }
  }

  const records = readAttendanceFile()
  const userRecords = records.filter((r) => r.userId && String(r.userId) === String(userId))
  const maxId = userRecords.reduce((max, r) => (typeof r.id === 'number' && r.id > max ? r.id : max), 0)
  let finalId = maxId + 1

  while (userRecords.some((r) => r.id === finalId)) {
    finalId++
  }

  const nowIso = new Date().toISOString()
  const newRecord = {
    userId: String(userId),
    id: finalId,
    subject,
    code,
    targetPercentage,
    totalClasses,
    attendedClasses,
    history: [],
    createdAt: nowIso,
    updatedAt: nowIso
  }

  records.push(newRecord)
  writeAttendanceFile(records)

  return formatAttendance(newRecord)
}

export async function updateAttendance(userId, id, data = {}) {
  if (!userId) return null

  if (isDbConnected()) {
    try {
      const record = await Attendance.findOne({ id, userId })
      if (!record) return null

      if (typeof data.subject === 'string' && data.subject.trim()) {
        record.subject = data.subject.trim()
      }
      if (typeof data.code === 'string') {
        record.code = data.code.trim()
      }
      if (typeof data.targetPercentage === 'number' && !isNaN(data.targetPercentage)) {
        record.targetPercentage = Math.min(100, Math.max(1, data.targetPercentage))
      }

      await record.save()
      return formatAttendance(record)
    } catch (error) {
      console.error(`[MongoDB] Failed to update attendance ${id}, falling back to JSON storage:`, error.message)
    }
  }

  const records = readAttendanceFile()
  const idx = records.findIndex((r) => r.id === id && r.userId && String(r.userId) === String(userId))
  if (idx === -1) return null

  if (typeof data.subject === 'string' && data.subject.trim()) {
    records[idx].subject = data.subject.trim()
  }
  if (typeof data.code === 'string') {
    records[idx].code = data.code.trim()
  }
  if (typeof data.targetPercentage === 'number' && !isNaN(data.targetPercentage)) {
    records[idx].targetPercentage = Math.min(100, Math.max(1, data.targetPercentage))
  }
  records[idx].updatedAt = new Date().toISOString()

  writeAttendanceFile(records)
  return formatAttendance(records[idx])
}

export async function markAttendance(userId, id, data = {}) {
  if (!userId) return null

  const { status, date, note } = data
  if (!VALID_ATTENDANCE_STATUSES.includes(status)) {
    throw new Error('Invalid attendance status. Must be Present or Absent.')
  }

  const entryDate = date ? new Date(date) : new Date()
  const cleanNote = typeof note === 'string' ? note.trim() : ''

  if (isDbConnected()) {
    try {
      const record = await Attendance.findOne({ id, userId })
      if (!record) return null

      record.totalClasses += 1
      if (status === 'Present') {
        record.attendedClasses += 1
      }
      record.history.push({
        date: entryDate,
        status,
        note: cleanNote
      })

      await record.save()
      return formatAttendance(record)
    } catch (error) {
      console.error(`[MongoDB] Failed to mark attendance ${id}, falling back to JSON storage:`, error.message)
    }
  }

  const records = readAttendanceFile()
  const idx = records.findIndex((r) => r.id === id && r.userId && String(r.userId) === String(userId))
  if (idx === -1) return null

  records[idx].totalClasses = (records[idx].totalClasses || 0) + 1
  if (status === 'Present') {
    records[idx].attendedClasses = (records[idx].attendedClasses || 0) + 1
  }
  if (!Array.isArray(records[idx].history)) {
    records[idx].history = []
  }
  records[idx].history.push({
    date: entryDate.toISOString(),
    status,
    note: cleanNote
  })
  records[idx].updatedAt = new Date().toISOString()

  writeAttendanceFile(records)
  return formatAttendance(records[idx])
}

export async function deleteAttendance(userId, id) {
  if (!userId) return null

  if (isDbConnected()) {
    try {
      const deleted = await Attendance.findOneAndDelete({ id, userId })
      if (!deleted) return null
      return formatAttendance(deleted)
    } catch (error) {
      console.error(`[MongoDB] Failed to delete attendance ${id}, falling back to JSON storage:`, error.message)
    }
  }

  const records = readAttendanceFile()
  const idx = records.findIndex((r) => r.id === id && r.userId && String(r.userId) === String(userId))
  if (idx === -1) return null

  const [removed] = records.splice(idx, 1)
  writeAttendanceFile(records)
  return formatAttendance(removed)
}

