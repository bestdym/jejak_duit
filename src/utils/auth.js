const USERS_KEY = 'duit-ku-users-v1'
const SESSION_KEY = 'duit-ku-session-v1'

export function normalizeUsername(username) {
  return String(username || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
}

export function getUserDataKey(username) {
  return `duit-ku-data-${normalizeUsername(username)}`
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function generateSalt() {
  if (window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(12)
    window.crypto.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`
  if (window.crypto?.subtle && window.TextEncoder) {
    const encoded = new TextEncoder().encode(input)
    const digest = await window.crypto.subtle.digest('SHA-256', encoded)
    return Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('')
  }
  // Fallback deterministic hash for non-secure contexts
  let hash = 5381
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i)
  }
  return (hash >>> 0).toString(16)
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.username) return null
    return parsed
  } catch {
    return null
  }
}

export function setSession(session) {
  if (!session) {
    localStorage.removeItem(SESSION_KEY)
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  }
}

export async function registerUser({
  username,
  displayName,
  password,
}) {
  const cleanUser = normalizeUsername(username)
  if (cleanUser.length < 3) {
    throw new Error('Username minimal 3 karakter.')
  }
  if (!/^[a-z0-9._-]+$/.test(cleanUser)) {
    throw new Error('Username hanya boleh huruf, angka, titik, underscore, atau strip.')
  }
  if (!password || password.length < 4) {
    throw new Error('Password minimal 4 karakter.')
  }

  const users = loadUsers()
  if (users.some((u) => u.username === cleanUser)) {
    throw new Error('Username sudah terdaftar. Silakan pakai username lain atau Masuk.')
  }

  const salt = generateSalt()
  const passwordHash = await hashPassword(password, salt)
  const record = {
    username: cleanUser,
    displayName: (displayName || '').trim() || cleanUser,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  }

  saveUsers([...users, record])
  const session = { username: record.username, displayName: record.displayName }
  setSession(session)
  return session
}

export async function loginUser({ username, password }) {
  const cleanUser = normalizeUsername(username)
  if (!cleanUser || !password) {
    throw new Error('Username dan password wajib diisi.')
  }

  const users = loadUsers()
  const found = users.find((u) => u.username === cleanUser)
  if (!found) {
    throw new Error('Username tidak ditemukan. Silakan buat akun terlebih dahulu.')
  }

  const attemptHash = await hashPassword(password, found.salt)
  if (attemptHash !== found.passwordHash) {
    throw new Error('Password salah. Silakan coba lagi.')
  }

  const session = { username: found.username, displayName: found.displayName }
  setSession(session)
  return session
}

export function logoutUser() {
  setSession(null)
}
