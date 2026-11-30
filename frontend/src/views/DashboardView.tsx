import { useCallback, useEffect, useState } from 'react'
import { BookOpen, CalendarDays, Check, ChevronRight, Plus, Users } from 'lucide-react'
import { api, Course, Dashboard, Recommendation, Session, WeeklySchedule } from '../api'
import { Page, Header, Loading, ErrorBanner, Empty } from '../components/Layout'
import { message, initials, priorityLabel, formatDeadline } from '../utils'

export function DashboardView({ session, goToCourses }: { session: Session; goToCourses: () => void }) {
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const load = useCallback(async () => {
    if (session.role !== 'STUDENT') {
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [dashboard, recommended] = await Promise.all([
        api.dashboard(session.token),
        api.recommendations(session.token),
      ])
      setData(dashboard)
      setRecommendations(recommended)
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [session])
  useEffect(() => {
    void load()
  }, [load])
  async function toggle(id: number, completed: boolean) {
    try {
      await api.complete(id, !completed, session.token)
      await load()
    } catch (e) {
      setError(message(e))
    }
  }
  if (session.role === 'PROFESSOR') return <ProfessorDashboard session={session} goToCourses={goToCourses} />
  if (session.role === 'ADMIN')
    return (
      <Page>
        <Header
          eyebrow="Platform administration"
          title={`Hello, ${session.firstName}`}
          text="Manage users, roles and the academic catalogue."
        />
        <Empty
          title="Administrator dashboard"
          text="Use Administration for access control or Courses for the catalogue."
          action="View courses"
          onAction={goToCourses}
        />
      </Page>
    )
  return (
    <Page>
      <Header
        eyebrow={new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(
          new Date(),
        )}
        title={`Hello, ${session.firstName}`}
        text="Here is what matters over the next few days."
      />
      {error && <ErrorBanner text={error} retry={load} />}{' '}
      {loading ? (
        <Loading />
      ) : (
        <>
          <section className="section">
            <div className="section-title">
              <div>
                <h2>Semester progress</h2>
                <p>Completed assignments for each course</p>
              </div>
            </div>
            {data?.courses.length ? (
              <div className="progress-grid">
                {data.courses.map((c) => (
                  <div className="progress-item" key={c.courseId}>
                    <div>
                      <strong>{c.courseName}</strong>
                      <span>
                        {c.completed} of {c.total}
                      </span>
                    </div>
                    <div className="progress-track">
                      <span
                        style={{ width: `${c.total ? Math.round((c.completed / c.total) * 100) : 0}%` }}
                      />
                    </div>
                    <b>{c.total ? Math.round((c.completed / c.total) * 100) : 0}%</b>
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="No enrolled courses"
                text="Enrol in a course to view progress and deadlines."
                action="Discover courses"
                onAction={goToCourses}
              />
            )}
          </section>
          {Boolean(data?.courses.length) && (
            <section className="section">
              <div className="section-title">
                <div>
                  <h2>Upcoming deadlines</h2>
                  <p>Your next 10 activities</p>
                </div>
                <button className="secondary-button" onClick={() => api.exportCalendar(session.token)}>
                  <CalendarDays size={16} />
                  Export calendar
                </button>
              </div>
              {data?.upcomingDeadlines.length ? (
                <div className="deadline-list">
                  {data.upcomingDeadlines.map((a) => (
                    <article className={a.completed ? 'deadline done' : 'deadline'} key={a.id}>
                      <button
                        className="check-button"
                        onClick={() => toggle(a.id, a.completed)}
                        aria-label={a.completed ? 'Mark as incomplete' : 'Mark as complete'}
                      >
                        {a.completed && <Check size={16} />}
                      </button>
                      <div className="deadline-main">
                        <span>{a.courseName}</span>
                        <strong>{a.title}</strong>
                      </div>
                      <time>{formatDeadline(a.deadline)}</time>
                      <span className={`priority ${a.priority.toLowerCase()}`}>
                        {priorityLabel(a.priority)}
                      </span>
                    </article>
                  ))}
                </div>
              ) : (
                <Empty
                  title="You are all caught up"
                  text="You have no upcoming deadlines for your enrolled courses."
                />
              )}
            </section>
          )}
          {recommendations.length > 0 && (
            <section className="section">
              <div className="section-title">
                <div>
                  <h2>Recommended courses</h2>
                  <p>Based on enrolments from students with similar interests</p>
                </div>
              </div>
              <div className="recommendation-grid">
                {recommendations.map((r) => (
                  <button key={r.course.id} onClick={goToCourses}>
                    <span className="course-code">{initials(r.course.name)}</span>
                    <span>
                      <strong>{r.course.name}</strong>
                      <small>
                        {r.course.department} · {r.course.ects} ECTS
                      </small>
                      {r.sharedStudents > 0 && <em>{r.sharedStudents} shared students</em>}
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </Page>
  )
}

export function ProfessorDashboard({ session, goToCourses }: { session: Session; goToCourses: () => void }) {
  const [courses, setCourses] = useState<Course[]>([])
  const [schedule, setSchedule] = useState<WeeklySchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [all, entries] = await Promise.all([
        api.courses(session.token, 'sort=name'),
        api.schedule(session.token),
      ])
      setCourses(all.filter((course) => course.professorId === session.userId))
      setSchedule(entries)
      setError('')
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [session.token, session.userId])
  useEffect(() => {
    void load()
  }, [load])
  const enrolled = courses.reduce((total, course) => total + course.enrolled, 0)
  return (
    <Page>
      <Header
        eyebrow="Professor workspace"
        title={`Welcome, ${session.firstName}`}
        text="View your courses, enrolled students and published schedule."
      />
      {error && <ErrorBanner text={error} retry={load} />}{' '}
      {loading ? (
        <Loading />
      ) : (
        <>
          <section className="professor-summary">
            <div>
              <BookOpen size={20} />
              <span>
                <strong>{courses.length}</strong>
                <small>courses taught</small>
              </span>
            </div>
            <div>
              <Users size={20} />
              <span>
                <strong>{enrolled}</strong>
                <small>total enrolments</small>
              </span>
            </div>
            <div>
              <CalendarDays size={20} />
              <span>
                <strong>{schedule.length}</strong>
                <small>published time slots</small>
              </span>
            </div>
          </section>
          <section className="section">
            <div className="section-title">
              <div>
                <h2>Your courses</h2>
                <p>Current enrolment</p>
              </div>
              <button className="primary-button" onClick={goToCourses}>
                <Plus size={17} />
                Manage courses
              </button>
            </div>
            {courses.length ? (
              <div className="professor-course-list">
                {courses.map((course) => (
                  <div key={course.id}>
                    <span className="course-code">{initials(course.name)}</span>
                    <div>
                      <strong>{course.name}</strong>
                      <small>
                        {course.department} · {course.ects} ECTS
                      </small>
                    </div>
                    <b>
                      {course.enrolled}/{course.capacity} students
                    </b>
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="You do not have any courses yet"
                text="Create your first course in My courses."
                action="Create course"
                onAction={goToCourses}
              />
            )}
          </section>
        </>
      )}
    </Page>
  )
}
