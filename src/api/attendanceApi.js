const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

/**
 * Fetch all attendance subjects for the authenticated student.
 * Sends GET /api/attendance with Authorization Bearer token.
 *
 * @param {string} token - The student's JWT token
 * @returns {Promise<Array<object>>}
 */
export async function getAllAttendance(token) {
  const headers = {}
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}/attendance`, {
    method: 'GET',
    headers
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    const error = new Error(errorData?.error || `Failed to fetch attendance (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }

  return response.json()
}

/**
 * Create a new subject for attendance tracking.
 * Sends POST /api/attendance with JSON body and Authorization Bearer token.
 *
 * @param {string} token - The student's JWT token
 * @param {{ subject: string, code?: string, targetPercentage?: number, totalClasses?: number, attendedClasses?: number }} data
 * @returns {Promise<object>}
 */
export async function createAttendance(token, data) {
  const headers = {
    'Content-Type': 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}/attendance`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data)
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    const error = new Error(errorData?.error || `Failed to create subject (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }

  return response.json()
}

/**
 * Update an existing attendance subject's details.
 * Sends PATCH /api/attendance/:id with JSON body and Authorization Bearer token.
 *
 * @param {string} token - The student's JWT token
 * @param {number} id - Subject ID
 * @param {{ subject?: string, code?: string, targetPercentage?: number }} data
 * @returns {Promise<object>}
 */
export async function updateAttendance(token, id, data) {
  const headers = {
    'Content-Type': 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}/attendance/${id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(data)
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    const error = new Error(errorData?.error || `Failed to update subject (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }

  return response.json()
}

/**
 * Record Present or Absent attendance for a subject.
 * Sends POST /api/attendance/:id/mark with JSON body and Authorization Bearer token.
 *
 * @param {string} token - The student's JWT token
 * @param {number} id - Subject ID
 * @param {{ status: 'Present' | 'Absent', date?: string, note?: string }} data
 * @returns {Promise<object>}
 */
export async function markAttendance(token, id, data) {
  const headers = {
    'Content-Type': 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}/attendance/${id}/mark`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data)
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    const error = new Error(errorData?.error || `Failed to mark attendance (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }

  return response.json()
}

/**
 * Delete an attendance subject belonging to the authenticated student.
 * Sends DELETE /api/attendance/:id with Authorization Bearer token.
 *
 * @param {string} token - The student's JWT token
 * @param {number} id - Subject ID
 * @returns {Promise<{ message: string, subject?: object }>}
 */
export async function deleteAttendance(token, id) {
  const headers = {}
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}/attendance/${id}`, {
    method: 'DELETE',
    headers
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    const error = new Error(errorData?.error || `Failed to delete subject (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }

  return response.json()
}

