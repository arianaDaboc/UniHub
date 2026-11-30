import { useCallback, useEffect, useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { api, NotificationSummary, Session } from '../api'
import { Page, Header, Loading, ErrorBanner, Empty } from '../components/Layout'
import { message } from '../utils'

export function NotificationsView({ session }: { session: Session }) {
  const [data, setData] = useState<NotificationSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await api.notifications(session.token))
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
  async function read(id: number) {
    await api.readNotification(id, session.token)
    await load()
  }
  async function readAll() {
    await api.readAllNotifications(session.token)
    await load()
  }
  return (
    <Page>
      <Header
        eyebrow={`${data?.unread ?? 0} unread`}
        title="Notifications"
        text="Updates about courses, materials and deadlines."
      />
      {error && <ErrorBanner text={error} retry={load} />}{' '}
      {loading ? (
        <Loading />
      ) : data?.items.length ? (
        <section className="notification-panel">
          <div className="notification-actions">
            <button className="secondary-button" onClick={readAll}>
              <Check size={16} />
              Mark all as read
            </button>
          </div>
          {data.items.map((n) => (
            <button
              className={n.read ? 'notification-item' : 'notification-item unread'}
              key={n.id}
              onClick={() => read(n.id)}
            >
              <span className="notification-icon">
                <Bell size={17} />
              </span>
              <span>
                <strong>{n.title}</strong>
                <small>{n.message}</small>
              </span>
              <time>
                {new Intl.DateTimeFormat('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(new Date(n.createdAt))}
              </time>
            </button>
          ))}
        </section>
      ) : (
        <Empty title="No notifications" text="Updates from your courses will appear here." />
      )}
    </Page>
  )
}
