// Base URL — in Docker the proxy handles /api; locally set VITE_API_URL
const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? ''

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token')
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE}${path}`, { ...init, headers })

  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }))
    throw new ApiError(res.status, body.detail ?? 'Ошибка запроса')
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: number
  full_name: string
  email: string
  school_id: number
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: AuthUser
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const body = new URLSearchParams({ username: email, password })
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Ошибка входа' }))
    throw new ApiError(res.status, err.detail)
  }
  return res.json() as Promise<LoginResponse>
}

// ── Domain types ──────────────────────────────────────────────────────────────

export interface School {
  id: number
  name: string
  city: string | null
  address: string | null
  created_at: string
}

export interface Teacher {
  id: number
  first_name: string
  last_name: string
  school_id: number
  telegram_chat_id: number | null
  telegram_username: string | null
  created_at: string
}

export interface SchoolClass {
  id: number
  name: string
  grade: number
  school_id: number
}

export interface Subject {
  id: number
  name: string
  school_id: number
}

export interface Room {
  id: number
  number: string
  school_id: number
  capacity: number | null
}

export interface TimeSlot {
  id: number
  day_of_week: number
  lesson_number: number
  start_time: string
  end_time: string
}

export interface ScheduleEntry {
  id: number
  class_id: number
  subject_id: number
  teacher_id: number
  room_id: number
  timeslot_id: number
}

export type SubstitutionStatus = 'pending' | 'confirmed' | 'cancelled'

export interface Substitution {
  id: number
  schedule_entry_id: number
  original_teacher_id: number
  substitute_teacher_id: number | null
  date: string
  status: SubstitutionStatus
  reason: string | null
  created_at: string
}
