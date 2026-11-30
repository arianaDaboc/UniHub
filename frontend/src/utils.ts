import { ApiError, Session } from './api'

export const message = (e: unknown) => (e instanceof ApiError ? e.message : 'Could not contact the server.')
export const roleLabel = (r: Session['role']) =>
  ({ STUDENT: 'Student', PROFESSOR: 'Professor', ADMIN: 'Administrator' })[r]
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase()
export const priorityLabel = (p: string) => ({ URGENT: 'Urgent', SOON: 'Soon', OK: 'Planned' })[p] ?? p
export const formatDeadline = (date: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
export const dayLabel = (day: string) =>
  ({
    MONDAY: 'Monday',
    TUESDAY: 'Tuesday',
    WEDNESDAY: 'Wednesday',
    THURSDAY: 'Thursday',
    FRIDAY: 'Friday',
    SATURDAY: 'Saturday',
    SUNDAY: 'Sunday',
  })[day] ?? day
export const formatBytes = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1048576
      ? `${Math.round(bytes / 1024)} KB`
      : `${(bytes / 1048576).toFixed(1)} MB`
