const USERS_KEY = "ssevp_users"
const SESSION_KEY = "ssevp_session"

export type User = {
  id: string
  name: string
  email: string
  password: string
  role: "admin"
  createdAt: string
  deviceId?: string
}

export function getUsers(): User[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function saveUsers(users: User[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function getSession(): User | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setSession(user: User) {
  if (typeof window === "undefined") return
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
}

export function clearSession() {
  if (typeof window === "undefined") return
  localStorage.removeItem(SESSION_KEY)
}

export function authenticate(email: string, password: string): User | null {
  const users = getUsers()
  const user = users.find((u) => u.email === email && u.password === password)
  return user || null
}

export function registerUser(userData: Omit<User, "id" | "createdAt">): User | null {
  const users = getUsers()
  if (users.find((u) => u.email === userData.email)) return null
  const newUser: User = {
    ...userData,
    id: crypto.randomUUID(),
    deviceId: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  }
  saveUsers([...users, newUser])
  return newUser
}

export function updateUserCredentials(
  userId: string,
  updates: Partial<Pick<User, "name" | "email" | "password">>
): User | null {
  const users = getUsers()
  const idx = users.findIndex((u) => u.id === userId)
  if (idx === -1) return null
  users[idx] = { ...users[idx], ...updates }
  saveUsers(users)
  return users[idx]
}

export function getOtherAdmins(currentUserId: string): User[] {
  return getUsers().filter((u) => u.id !== currentUserId)
}

export function seedDefaultUsers() {
  const existing = getUsers()
  if (existing.length > 0) return existing
  const defaults: User[] = [
    {
      id: crypto.randomUUID(),
      name: "Nsumbo António Ngombo",
      email: "nsumbo@kimpa vita.ao",
      password: "ssevp2026",
      role: "admin",
      deviceId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      name: "Clemente Manuel Dinis José",
      email: "clemente@kimpa vita.ao",
      password: "ssevp2026",
      role: "admin",
      deviceId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    },
  ]
  saveUsers(defaults)
  return defaults
}
