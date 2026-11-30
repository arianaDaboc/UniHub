import { useEffect, useState } from 'react'
import {
  Bell,
  BookOpen,
  CalendarDays,
  CircleUserRound,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { Session } from './api'
import { AdminView } from './views/AdminView'
import { NotificationsView } from './views/NotificationsView'
import { ScheduleView } from './views/ScheduleView'
import { AuthScreen } from './views/AuthScreen'
import { DashboardView } from './views/DashboardView'
import { CoursesView } from './views/CoursesView'
import { roleLabel } from './utils'

type View = 'dashboard' | 'courses' | 'schedule' | 'notifications' | 'admin'
const SESSION_KEY = 'unihub.session'

export default function App() {
  const [session, setSession] = useState<Session | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')
    } catch {
      return null
    }
  })
  const [view, setView] = useState<View>('dashboard')

  const signIn = (next: Session) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(next))
    setSession(next)
  }
  const signOut = () => {
    localStorage.removeItem(SESSION_KEY)
    setSession(null)
  }
  useEffect(() => {
    const expireSession = () => {
      localStorage.removeItem(SESSION_KEY)
      setSession(null)
    }
    window.addEventListener('unihub:session-expired', expireSession)
    return () => window.removeEventListener('unihub:session-expired', expireSession)
  }, [])
  if (!session) return <AuthScreen onAuthenticated={signIn} />

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <GraduationCap size={22} />
          </span>
          <strong>UniHub</strong>
        </div>
        <nav aria-label="Main navigation">
          <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}>
            <LayoutDashboard size={18} />
            {session.role === 'PROFESSOR' ? 'Professor dashboard' : 'Dashboard'}
          </button>
          <button className={view === 'courses' ? 'active' : ''} onClick={() => setView('courses')}>
            <BookOpen size={18} />
            {session.role === 'PROFESSOR' ? 'My courses' : 'Courses'}
          </button>
          {session.role === 'ADMIN' && (
            <button className={view === 'admin' ? 'active' : ''} onClick={() => setView('admin')}>
              <ShieldCheck size={18} />
              Administration
            </button>
          )}
          <button className={view === 'schedule' ? 'active' : ''} onClick={() => setView('schedule')}>
            <CalendarDays size={18} />
            {session.role === 'PROFESSOR' ? 'Teaching schedule' : 'Schedule'}
          </button>
          <button
            className={view === 'notifications' ? 'active' : ''}
            onClick={() => setView('notifications')}
          >
            <Bell size={18} />
            Notifications
          </button>
        </nav>
        <div className="account">
          <CircleUserRound size={32} />
          <div>
            <strong>
              {session.firstName} {session.lastName}
            </strong>
            <span>{roleLabel(session.role)}</span>
          </div>
          <button className="icon-button" onClick={signOut} title="Sign out" aria-label="Sign out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main>
        {view === 'dashboard' ? (
          <DashboardView session={session} goToCourses={() => setView('courses')} />
        ) : view === 'courses' ? (
          <CoursesView session={session} />
        ) : view === 'schedule' ? (
          <ScheduleView session={session} />
        ) : view === 'notifications' ? (
          <NotificationsView session={session} />
        ) : (
          <AdminView session={session} />
        )}
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}>
          <LayoutDashboard size={20} />
          <span>{session.role === 'PROFESSOR' ? 'Dashboard' : 'Dashboard'}</span>
        </button>
        <button className={view === 'courses' ? 'active' : ''} onClick={() => setView('courses')}>
          <BookOpen size={20} />
          <span>{session.role === 'PROFESSOR' ? 'My courses' : 'Courses'}</span>
        </button>
        {session.role === 'ADMIN' && (
          <button className={view === 'admin' ? 'active' : ''} onClick={() => setView('admin')}>
            <ShieldCheck size={20} />
            <span>Admin</span>
          </button>
        )}
        <button className={view === 'schedule' ? 'active' : ''} onClick={() => setView('schedule')}>
          <CalendarDays size={20} />
          <span>{session.role === 'PROFESSOR' ? 'Teaching' : 'Schedule'}</span>
        </button>
        <button className={view === 'notifications' ? 'active' : ''} onClick={() => setView('notifications')}>
          <Bell size={20} />
          <span>Notifications</span>
        </button>
        <button onClick={signOut}>
          <LogOut size={20} />
          <span>Sign out</span>
        </button>
      </nav>
    </div>
  )
}
