import { useCallback, useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { api, Role, Session, UserAccount } from '../api'
import { Page, Header, Loading, ErrorBanner } from '../components/Layout'
import { message } from '../utils'

export function AdminView({ session }: { session: Session }) {
  const [users, setUsers] = useState<UserAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      setUsers(await api.users(session.token))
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
  async function changeRole(user: UserAccount, role: Role) {
    try {
      const updated = await api.changeUserRole(user.id, role, session.token)
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setNotice(`The role for ${updated.firstName} ${updated.lastName} has been updated.`)
    } catch (e) {
      setError(message(e))
    }
  }
  return (
    <Page>
      <Header
        eyebrow="Access control"
        title="User administration"
        text="Only grant roles to users authorised by the institution."
      />
      {error && <ErrorBanner text={error} retry={load} />}{' '}
      {notice && (
        <div className="notice">
          <Check size={17} />
          {notice}
        </div>
      )}
      {loading ? (
        <Loading />
      ) : (
        <section className="user-table">
          <div className="user-table-head">
            <span>User</span>
            <span>Email</span>
            <span>Role</span>
          </div>
          {users.map((user) => (
            <div className="user-table-row" key={user.id}>
              <div>
                <strong>
                  {user.firstName} {user.lastName}
                </strong>
                <small>#{user.id}</small>
              </div>
              <span>{user.email}</span>
              <select
                value={user.role}
                disabled={user.id === session.userId}
                onChange={(event) => void changeRole(user, event.target.value as Role)}
                aria-label={`Role for ${user.firstName} ${user.lastName}`}
              >
                <option value="STUDENT">Student</option>
                <option value="PROFESSOR">Professor</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>
          ))}
        </section>
      )}
    </Page>
  )
}
