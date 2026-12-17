export default function UserSeatIndicator({ users, moduleCount }) {
  return <span>{users} {users === 1 ? 'user' : 'users'}{moduleCount != null && ` · ${moduleCount} modules`}</span>
}
