import { useEffect, useState } from 'react'

export function calendarDate(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function useToday() {
  const [today, setToday] = useState(calendarDate)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function update() {
      clearTimeout(timer)
      const now = new Date()
      setToday(calendarDate(now))
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timer = setTimeout(update, midnight.getTime() - now.getTime())
    }
    update()
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return today
}

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const dayWithoutYear = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const longDayFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' })
const timeFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })
const shortTimeFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function formatDate(date: string) {
  return dayFormat.format(new Date(date + 'T00:00:00'))
}

export function formatLongDate(date: string) {
  return longDayFormat.format(new Date(date + 'T00:00:00'))
}

export function formatShortDate(date: string, today: string) {
  const format = date.slice(0, 4) === today.slice(0, 4) ? dayWithoutYear : dayFormat
  return format.format(new Date(date + 'T00:00:00'))
}

export function formatTime(value: string) {
  return timeFormat.format(new Date(value))
}

export function formatShortTime(value: string, today: string) {
  const date = new Date(value)
  const format = String(date.getFullYear()) === today.slice(0, 4) ? shortTimeFormat : timeFormat
  return format.format(date)
}

export function isoLocalTime(value = new Date()) {
  const hours = String(value.getHours()).padStart(2, '0')
  const minutes = String(value.getMinutes()).padStart(2, '0')
  const seconds = String(value.getSeconds()).padStart(2, '0')
  return `${calendarDate(value)}T${hours}:${minutes}:${seconds}`
}
