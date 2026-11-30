import { useCallback, useEffect, useState } from 'react'
import { api, Session, WeeklySchedule } from '../api'
import { Page, Header, Loading, ErrorBanner, Empty } from '../components/Layout'
import { message, dayLabel } from '../utils'

export function ScheduleView({ session }: { session: Session }) {
  const [items, setItems] = useState<WeeklySchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await api.schedule(session.token))
      setError('')
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [session.token])
  useEffect(() => {
    void load()
  }, [load])
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']
  const professor = session.role === 'PROFESSOR'
  const admin = session.role === 'ADMIN'
  const headerText = professor
    ? 'The courses you teach, organised by day.'
    : admin
      ? 'All published courses, organised by day.'
      : 'The courses you are enrolled in, organised by day.'
  const emptyText = professor
    ? 'Add the day, time interval and room from the details of the courses you teach.'
    : admin
      ? 'Time slots will appear after the course schedule is published.'
      : 'Time slots will appear after your professors publish the course schedule.'
  return (
    <Page>
      <Header eyebrow="Current week" title={professor ? 'Teaching schedule' : 'Schedule'} text={headerText} />
      {error && <ErrorBanner text={error} retry={load} />}{' '}
      {loading ? (
        <Loading />
      ) : items.length ? (
        <div className="weekly-schedule">
          {days.map((day) => (
            <section key={day}>
              <h2>{dayLabel(day)}</h2>
              <div>
                {items
                  .filter((i) => i.dayOfWeek === day)
                  .map((i) => (
                    <article key={i.id}>
                      <time>
                        {i.startTime.slice(0, 5)}
                        <span>{i.endTime.slice(0, 5)}</span>
                      </time>
                      <div>
                        <strong>{i.courseName}</strong>
                        <span>{i.room}</span>
                      </div>
                    </article>
                  ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Empty
          title={professor ? 'You have not published a schedule yet' : 'The schedule is empty'}
          text={emptyText}
        />
      )}
    </Page>
  )
}
