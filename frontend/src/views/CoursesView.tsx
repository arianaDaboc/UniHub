import { FormEvent, useCallback, useEffect, useState } from 'react'
import { Check, Clock, Download, Link, Plus, Search, Star, Upload, Users, X } from 'lucide-react'
import { api, Assignment, Course, CourseDetail, Session } from '../api'
import { TimeSelect } from '../components/TimeSelect'
import { Page, Header, Loading, ErrorBanner, Empty } from '../components/Layout'
import { message, initials, formatDeadline, dayLabel, formatBytes } from '../utils'

export function CoursesView({ session }: { session: Session }) {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [enrollingId, setEnrollingId] = useState<number | null>(null)
  const [courseMessage, setCourseMessage] = useState<{
    id: number
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [sort, setSort] = useState('name')
  const [detail, setDetail] = useState<CourseDetail | null>(null)
  const [detailMessage, setDetailMessage] = useState('')
  const query = new URLSearchParams({
    ...(search ? { search } : {}),
    ...(department ? { department } : {}),
    sort,
  }).toString()
  const visibleCourses =
    session.role === 'PROFESSOR' ? courses.filter((course) => course.professorId === session.userId) : courses
  const canManageDetail = Boolean(
      detail && (session.role === 'ADMIN' || detail.course.professorId === session.userId),
    ),
    canDownloadMaterials = canManageDetail || Boolean(detail?.course.enrolledByCurrentUser)
  const load = useCallback(async () => {
    setLoading(true)
    try {
      setCourses(await api.courses(session.token, query))
      setError('')
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [session.token, query])
  useEffect(() => {
    void load()
  }, [load])
  async function enroll(id: number) {
    setEnrollingId(id)
    setCourseMessage(null)
    setNotice('')
    setError('')
    try {
      await api.enroll(id, session.token)
      setCourseMessage({ id, type: 'success', text: 'Enrolment confirmed' })
      setNotice('You are now enrolled in the course.')
      await load()
    } catch (e) {
      const text = message(e)
      setCourseMessage({ id, type: 'error', text })
      setError(text)
    } finally {
      setEnrollingId(null)
    }
  }
  async function openCourse(id: number) {
    try {
      setDetail(await api.course(id, session.token))
    } catch (e) {
      setError(message(e))
    }
  }
  async function uploadMaterial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!detail) return
    const form = event.currentTarget
    const d = new FormData(form)
    const file = d.get('file')
    if (!(file instanceof File)) return
    try {
      await api.uploadMaterial(detail.course.id, String(d.get('title')), file, session.token)
      form.reset()
      await openCourse(detail.course.id)
    } catch (e) {
      setError(message(e))
    }
  }
  async function addPrerequisite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!detail) return
    const form = event.currentTarget
    const d = new FormData(form)
    try {
      const added = await api.addPrerequisite(
        detail.course.id,
        Number(d.get('prerequisiteId')),
        session.token,
      )
      setDetail((current) =>
        current ? { ...current, prerequisites: [...current.prerequisites, added] } : current,
      )
      setDetailMessage('The prerequisite was added.')
      form.reset()
    } catch (e) {
      setDetailMessage(message(e))
    }
  }
  async function addSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!detail) return
    const form = event.currentTarget
    const d = new FormData(form)
    const startTime = String(d.get('startTime'))
    const endTime = String(d.get('endTime'))
    const room = String(d.get('room')).trim()
    if (!startTime || !endTime || !room) {
      setDetailMessage('Complete the start time, end time and room.')
      return
    }
    try {
      const added = await api.addSchedule(
        detail.course.id,
        { dayOfWeek: String(d.get('dayOfWeek')), startTime, endTime, room },
        session.token,
      )
      setDetail((current) => (current ? { ...current, schedule: [...current.schedule, added] } : current))
      setDetailMessage('The schedule was saved.')
      form.reset()
    } catch (e) {
      setDetailMessage(message(e))
    }
  }
  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!detail) return
    const form = event.currentTarget
    const d = new FormData(form)
    try {
      await api.review(detail.course.id, Number(d.get('rating')), String(d.get('comment')), session.token)
      setDetailMessage('Review saved.')
      form.reset()
      await openCourse(detail.course.id)
    } catch (e) {
      setDetailMessage(message(e))
    }
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const d = new FormData(form)
    try {
      await api.createCourse(
        {
          name: String(d.get('name')),
          description: String(d.get('description')),
          ects: Number(d.get('ects')),
          faculty: String(d.get('faculty')),
          department: String(d.get('department')),
          capacity: Number(d.get('capacity')),
        },
        session.token,
      )
      form.reset()
      setNotice('The course was created.')
      await load()
    } catch (e) {
      setError(message(e))
    }
  }
  return (
    <Page>
      <Header
        eyebrow={session.role === 'PROFESSOR' ? 'Professor workspace' : 'Academic catalogue'}
        title={session.role === 'PROFESSOR' ? 'My courses' : 'Courses'}
        text={
          session.role === 'STUDENT'
            ? 'Explore available courses and enrol.'
            : session.role === 'PROFESSOR'
              ? 'Create courses and manage student activity.'
              : 'Manage the academic catalogue.'
        }
      />
      {error && <ErrorBanner text={error} retry={load} />}{' '}
      {notice && (
        <div className="notice">
          <Check size={17} />
          {notice}
        </div>
      )}
      {(session.role === 'PROFESSOR' || session.role === 'ADMIN') && (
        <section className="course-create">
          <div>
            <h2>New course</h2>
            <p>Complete the information shown in the catalogue.</p>
          </div>
          <form onSubmit={create}>
            <input name="name" placeholder="Course name" required maxLength={160} />
            <input name="description" placeholder="Description" maxLength={5000} />
            <input name="faculty" placeholder="Faculty" required />
            <input name="department" placeholder="Department" required />
            <input
              name="ects"
              type="number"
              min="1"
              max="30"
              defaultValue="5"
              aria-label="ECTS credits"
              required
            />
            <input
              name="capacity"
              type="number"
              min="1"
              max="1000"
              defaultValue="120"
              aria-label="Capacity"
              required
            />
            <button className="primary-button">
              <Plus size={18} />
              Add course
            </button>
          </form>
        </section>
      )}
      <section className="section">
        <div className="catalog-toolbar">
          <label>
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by course, professor or department"
            />
          </label>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            aria-label="Filter by department"
          >
            <option value="">All departments</option>
            {[...new Set(courses.map((c) => c.department))].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort courses">
            <option value="name">Name</option>
            <option value="ects">ECTS credits</option>
            <option value="available">Available places</option>
          </select>
        </div>
        <div className="section-title">
          <div>
            <h2>{session.role === 'PROFESSOR' ? 'Courses taught' : 'All courses'}</h2>
            <p>
              {visibleCourses.length} {session.role === 'PROFESSOR' ? 'active courses' : 'available'}
            </p>
          </div>
        </div>
        {loading ? (
          <Loading />
        ) : visibleCourses.length ? (
          <div className="course-list">
            {visibleCourses.map((c, i) => (
              <article className="course-row clickable" key={c.id} onClick={() => openCourse(c.id)}>
                <span className={`course-code tone-${i % 4}`}>{initials(c.name)}</span>
                <div>
                  <div className="course-heading">
                    <h3>{c.name}</h3>
                    <span>{c.ects} ECTS</span>
                  </div>
                  <p>{c.description || 'No description'}</p>
                  <span>
                    {c.department} · {c.professorName}
                  </span>
                </div>
                <div className="course-actions">
                  <span className="seats">
                    <Users size={15} />
                    {c.enrolled}/{c.capacity}
                  </span>
                  {session.role === 'STUDENT' && (
                    <button
                      className={
                        c.enrolledByCurrentUser ? 'secondary-button enrolled-button' : 'secondary-button'
                      }
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!c.enrolledByCurrentUser) void enroll(c.id)
                      }}
                      disabled={c.enrolledByCurrentUser || c.enrolled >= c.capacity}
                    >
                      {c.enrolledByCurrentUser ? (
                        <>
                          <Check size={16} />
                          Enrolled
                        </>
                      ) : c.enrolled >= c.capacity ? (
                        'Full'
                      ) : (
                        'Enrol'
                      )}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            title={session.role === 'PROFESSOR' ? 'You do not have any courses yet' : 'No published courses'}
            text={
              session.role === 'PROFESSOR'
                ? 'Use the form above to create your first course.'
                : 'Courses will appear here after a professor adds them.'
            }
          />
        )}
      </section>
      {detail && (
        <div className="modal-backdrop" onMouseDown={() => setDetail(null)}>
          <section className="course-detail" onMouseDown={(e) => e.stopPropagation()}>
            <button className="icon-button close" onClick={() => setDetail(null)} aria-label="Close">
              <X size={20} />
            </button>
            <p className="eyebrow">{detail.course.faculty}</p>
            <h2>{detail.course.name}</h2>
            <p className="course-lead">{detail.course.description}</p>
            <div className="course-facts">
              <span>
                <b>{detail.course.ects}</b> ECTS credits
              </span>
              <span>
                <b>
                  {detail.course.enrolled}/{detail.course.capacity}
                </b>{' '}
                places taken
              </span>
              <span>
                <b>{detail.averageRating?.toFixed(1) ?? '—'}</b> rating ({detail.reviewCount})
              </span>
            </div>
            <div className="detail-section">
              <h3>Professor</h3>
              <p>{detail.course.professorName}</p>
            </div>
            <div className="detail-section">
              <h3>
                <Clock size={16} />
                Schedule
              </h3>
              {detail.schedule.length ? (
                <div className="resource-list">
                  {detail.schedule.map((s) => (
                    <div key={s.id}>
                      <strong>{dayLabel(s.dayOfWeek)}</strong>
                      <span>
                        {s.startTime.slice(0, 5)}–{s.endTime.slice(0, 5)} · {s.room}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>The schedule has not been published.</p>
              )}
              {canManageDetail && (
                <form className="inline-resource-form schedule-form" onSubmit={addSchedule}>
                  <select name="dayOfWeek" required>
                    {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'].map((d) => (
                      <option key={d} value={d}>
                        {dayLabel(d)}
                      </option>
                    ))}
                  </select>
                  <TimeSelect name="startTime" label="Start time" />
                  <TimeSelect name="endTime" label="End time" />
                  <input name="room" placeholder="Room" required />
                  <button className="icon-button" title="Add schedule">
                    <Plus size={18} />
                  </button>
                </form>
              )}
            </div>
            <div className="detail-section">
              <h3>
                <Link size={16} />
                Prerequisites
              </h3>
              {detail.prerequisites.length ? (
                <div className="resource-list">
                  {detail.prerequisites.map((p) => (
                    <div key={p.prerequisiteCourseId}>
                      <strong>{p.prerequisiteCourseName}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p>This course has no prerequisites.</p>
              )}
              {canManageDetail && (
                <form className="inline-resource-form" onSubmit={addPrerequisite}>
                  <select name="prerequisiteId" required>
                    <option value="">Select course</option>
                    {courses
                      .filter((c) => c.id !== detail.course.id)
                      .map((c) => (
                        <option value={c.id} key={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                  <button className="secondary-button">
                    <Plus size={16} />
                    Add
                  </button>
                </form>
              )}
            </div>
            <div className="detail-section">
              <h3>
                <Download size={16} />
                Materials
              </h3>
              {detail.materials.length ? (
                <div className="resource-list">
                  {detail.materials.map((m) => (
                    <button
                      key={m.id}
                      disabled={!canDownloadMaterials}
                      title={
                        canDownloadMaterials ? undefined : 'Enrol in the course to download its materials'
                      }
                      onClick={() =>
                        api.downloadMaterial(m, session.token).catch((e) => setDetailMessage(message(e)))
                      }
                    >
                      <span>
                        <strong>{m.title}</strong>
                        <small>
                          {m.filename} · {formatBytes(m.fileSize)}
                        </small>
                      </span>
                      <Download size={17} />
                    </button>
                  ))}
                </div>
              ) : (
                <p>No materials have been uploaded.</p>
              )}
              {canManageDetail && (
                <form className="upload-form" onSubmit={uploadMaterial}>
                  <input name="title" placeholder="Material title" required />
                  <input name="file" type="file" accept="application/pdf,.pdf" required />
                  <button className="secondary-button">
                    <Upload size={16} />
                    Upload PDF
                  </button>
                </form>
              )}
            </div>
            <div className="detail-section">
              <h3>Assignments</h3>
              {detail.assignments.length ? (
                <div className="detail-assignments">
                  {detail.assignments.map((a) => (
                    <div key={a.id}>
                      <div>
                        <strong>{a.title}</strong>
                        <span>{a.maxPoints} points</span>
                      </div>
                      <time>{formatDeadline(a.deadline)}</time>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No assignments have been published.</p>
              )}
            </div>
            <div className="detail-section">
              <h3>
                <Star size={16} />
                Reviews
              </h3>
              {detail.reviews.length ? (
                <div className="review-list">
                  {detail.reviews.map((r) => (
                    <article key={r.id}>
                      <div>
                        <strong>{r.studentName}</strong>
                        <span>
                          {'★'.repeat(r.rating)}
                          {'☆'.repeat(5 - r.rating)}
                        </span>
                      </div>
                      <p>{r.comment || 'No comment'}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p>No reviews yet.</p>
              )}
              {session.role === 'STUDENT' &&
                (detail.course.enrolledByCurrentUser ? (
                  <form className="review-form" onSubmit={submitReview}>
                    <select name="rating" required>
                      <option value="">Rating</option>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option value={n} key={n}>
                          {n} stars
                        </option>
                      ))}
                    </select>
                    <input name="comment" placeholder="Optional comment" maxLength={2000} />
                    <button className="secondary-button">
                      <Star size={16} />
                      Save
                    </button>
                  </form>
                ) : (
                  <p>Enrol in this course to leave a review.</p>
                ))}
              {detailMessage && <p className="detail-message">{detailMessage}</p>}
            </div>
          </section>
        </div>
      )}
      {detail && canManageDetail && (
        <AssignmentCreator
          courseId={detail.course.id}
          token={session.token}
          onCreated={(assignment) => {
            setDetail((current) =>
              current
                ? {
                    ...current,
                    assignments: [...current.assignments, assignment].sort((a, b) =>
                      a.deadline.localeCompare(b.deadline),
                    ),
                  }
                : current,
            )
            setDetailMessage('The assignment was published and enrolled students were notified.')
          }}
        />
      )}
    </Page>
  )
}

export function AssignmentCreator({
  courseId,
  token,
  onCreated,
}: {
  courseId: number
  token: string
  onCreated: (assignment: Assignment) => void
}) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setSaving(true)
    setError('')
    try {
      const assignment = await api.createAssignment(
        courseId,
        {
          title: String(data.get('title')).trim(),
          description: String(data.get('description')).trim(),
          deadline: new Date(String(data.get('deadline'))).toISOString(),
          maxPoints: Number(data.get('maxPoints')),
        },
        token,
      )
      onCreated(assignment)
      form.reset()
      setOpen(false)
    } catch (e) {
      setError(message(e))
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="assignment-creator">
      <button className="primary-button assignment-trigger" onClick={() => setOpen(true)}>
        <Plus size={17} />
        New assignment
      </button>
      {open && (
        <div className="assignment-dialog-backdrop" onMouseDown={() => setOpen(false)}>
          <section className="assignment-dialog" onMouseDown={(e) => e.stopPropagation()}>
            <button className="icon-button close" onClick={() => setOpen(false)} aria-label="Close">
              <X size={19} />
            </button>
            <p className="eyebrow">Course management</p>
            <h2>New assignment</h2>
            <form onSubmit={submit}>
              <label>
                Title
                <input name="title" required maxLength={200} />
              </label>
              <label>
                Description
                <textarea name="description" rows={4} maxLength={10000} />
              </label>
              <div className="field-row">
                <label>
                  Deadline
                  <input name="deadline" type="datetime-local" required />
                </label>
                <label>
                  Maximum points
                  <input name="maxPoints" type="number" min="1" max="10000" defaultValue="100" required />
                </label>
              </div>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <div className="dialog-actions">
                <button type="button" className="secondary-button" onClick={() => setOpen(false)}>
                  Cancel
                </button>
                <button className="primary-button" disabled={saving}>
                  {saving ? 'Publishing…' : 'Publish assignment'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
