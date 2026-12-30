import { isSupabaseConfigured, supabase } from '../lib/supabase'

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

// Synthetic internal email so user only interacts with username + password
function toAuthEmail(username) {
  return `${normalizeUsername(username)}@duitku.app`
}

function mapSupabaseUser(supaUser) {
  if (!supaUser) return null
  const meta = supaUser.user_metadata || {}
  const fallbackUsername = (supaUser.email || '').split('@')[0] || 'user'
  const username = meta.username || fallbackUsername
  return {
    id: supaUser.id,
    username,
    displayName: meta.display_name || username,
  }
}

function translateAuthError(message) {
  const m = String(message || '').toLowerCase()
  if (m.includes('invalid login credentials')) {
    return 'Username atau password salah. Silakan coba lagi.'
  }
  if (m.includes('already registered') || m.includes('already exists')) {
    return 'Username sudah terdaftar. Silakan pakai username lain atau Masuk.'
  }
  if (m.includes('email not confirmed')) {
    return 'Matikan opsi "Confirm email" di Supabase → Authentication → Providers → Email agar akun username bisa langsung masuk.'
  }
  if (m.includes('password should be at least')) {
    return 'Password minimal 6 karakter.'
  }
  return message || 'Terjadi kesalahan saat autentikasi.'
}

// --- Local fallback helpers (when .env.local Supabase belum diisi) ---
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
  let hash = 5381
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i)
  }
  return (hash >>> 0).toString(16)
}

export function getSession() {
  if (isSupabaseConfigured) return null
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
  if (isSupabaseConfigured) return
  if (!session) {
    localStorage.removeItem(SESSION_KEY)
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  }
}

export async function restoreSession() {
  if (!isSupabaseConfigured || !supabase) {
    return getSession()
  }
  const { data, error } = await supabase.auth.getSession()
  if (error || !data?.session?.user) return null
  return mapSupabaseUser(data.session.user)
}

export async function registerUser({
  username,
  displayName,
  password,
  useSampleData = false,
}) {
  const cleanUser = normalizeUsername(username)
  if (cleanUser.length < 3) {
    throw new Error('Username minimal 3 karakter.')
  }
  if (!/^[a-z0-9._-]+$/.test(cleanUser)) {
    throw new Error('Username hanya boleh huruf, angka, titik, underscore, atau strip.')
  }

  const minLen = isSupabaseConfigured ? 6 : 4
  if (!password || password.length < minLen) {
    throw new Error(`Password minimal ${minLen} karakter.`)
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: toAuthEmail(cleanUser),
      password,
      options: {
        data: {
          username: cleanUser,
          display_name: (displayName || '').trim() || cleanUser,
          use_sample_data: Boolean(useSampleData),
        },
      },
    })
    if (error) {
      throw new Error(translateAuthError(error.message))
    }
    if (!data?.session?.user) {
      throw new Error(
        'Akun dibuat, namun butuh konfirmasi email. Matikan "Confirm email" di Supabase → Authentication → Providers → Email.',
      )
    }
    return mapSupabaseUser(data.session.user)
  }

  // Local fallback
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

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: toAuthEmail(cleanUser),
      password,
    })
    if (error) {
      throw new Error(translateAuthError(error.message))
    }
    return mapSupabaseUser(data.user)
  }

  // Local fallback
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

export async function logoutUser() {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut()
    return
  }
  setSession(null)
}
