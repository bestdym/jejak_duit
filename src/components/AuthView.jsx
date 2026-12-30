import { useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  getUserDataKey,
  loginUser,
  registerUser,
} from '../utils/auth'
import {
  INITIAL_GOALS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
} from '../data/initialData'
import { IconEye, IconEyeOff, IconWallet } from './Icons'

function createEmptyAccountData() {
  return {
    wallets: [
      {
        id: 'cash',
        type: 'cash',
        name: 'Uang Cash',
        subtitle: 'Uang tunai di dompet fisik',
        initialBalance: 0,
      },
      {
        id: 'ewallet',
        type: 'ewallet',
        name: 'Dompet Digital',
        subtitle: 'GoPay, OVO, DANA, ShopeePay',
        initialBalance: 0,
      },
      {
        id: 'bank',
        type: 'bank',
        name: 'Rekening Bank',
        subtitle: 'BCA / Mandiri / BRI / Jago',
        initialBalance: 0,
      },
    ],
    transactions: [],
    goals: [],
  }
}

export function AuthView({ onAuthenticated }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [useSampleData, setUseSampleData] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      if (mode === 'login') {
        const session = await loginUser({ username, password })
        onAuthenticated(session)
      } else {
        if (password !== confirmPassword) {
          throw new Error('Konfirmasi password tidak cocok.')
        }
        const session = await registerUser({
          username,
          displayName,
          password,
          useSampleData,
        })

        // In local fallback mode, seed localStorage directly
        if (!isSupabaseConfigured) {
          const userKey = getUserDataKey(session.username)
          const seedData = useSampleData
            ? {
                wallets: INITIAL_WALLETS,
                transactions: INITIAL_TRANSACTIONS,
                goals: INITIAL_GOALS,
              }
            : createEmptyAccountData()

          localStorage.setItem(userKey, JSON.stringify(seedData))
        }
        onAuthenticated(session)
      }
    } catch (err) {
      setError(err?.message || 'Terjadi kesalahan, silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark auth-brand-mark">
            <IconWallet size={22} />
          </div>
          <div>
            <div className="brand-wordmark" style={{ fontSize: '1.35rem' }}>
              <strong>Duit</strong>
              <span>Ku</span>
            </div>
            <p className="auth-sub">Pencatatan uang, wishlist & tabungan pribadi</p>
          </div>
        </div>

        <div className="segmented" style={{ width: '100%' }}>
          <button
            type="button"
            style={{ flex: 1 }}
            className={mode === 'login' ? 'active' : ''}
            onClick={() => switchMode('login')}
          >
            Masuk
          </button>
          <button
            type="button"
            style={{ flex: 1 }}
            className={mode === 'register' ? 'active' : ''}
            onClick={() => switchMode('register')}
          >
            Buat Akun
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="field">
              <label className="field-label" htmlFor="auth-name">
                Nama Panggilan (opsional)
              </label>
              <input
                id="auth-name"
                type="text"
                className="input"
                placeholder="Misal: Budi"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
              />
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="auth-username">
              Username
            </label>
            <input
              id="auth-username"
              type="text"
              className="input"
              placeholder="Contoh: budi123"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                setError('')
              }}
              autoComplete="username"
              autoFocus
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="auth-password">
              Password
            </label>
            <div className="password-wrap">
              <input
                id="auth-password"
                type={showPass ? 'text' : 'password'}
                className="input password-input"
                placeholder={
                  mode === 'register'
                    ? isSupabaseConfigured
                      ? 'Minimal 6 karakter'
                      : 'Minimal 4 karakter'
                    : 'Masukkan password'
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                className="btn-icon password-toggle"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPass ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div className="field">
                <label className="field-label" htmlFor="auth-confirm">
                  Konfirmasi Password
                </label>
                <input
                  id="auth-confirm"
                  type={showPass ? 'text' : 'password'}
                  className="input"
                  placeholder="Ulangi password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    setError('')
                  }}
                  autoComplete="new-password"
                />
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={useSampleData}
                  onChange={(e) => setUseSampleData(e.target.checked)}
                />
                <span>Isi dengan data contoh untuk mencoba aplikasi</span>
              </label>
            </>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px 20px', marginTop: 4 }}
            disabled={submitting}
          >
            {submitting
              ? 'Memproses...'
              : mode === 'login'
                ? 'Masuk ke DuitKu'
                : 'Buat Akun Baru'}
          </button>
        </form>

        <p className="auth-footnote">
          {isSupabaseConfigured
            ? 'Terhubung ke Supabase — data akunmu tersinkronisasi online dan terpisah untuk setiap username.'
            : 'Mode lokal: data tersimpan di browser ini. Isi .env.local dengan kunci Supabase untuk sinkronisasi online.'}
        </p>
      </div>
    </div>
  )
}
