import { useEffect, useRef, useState } from 'react'
import { AuthView } from './components/AuthView'
import { DashboardView } from './components/DashboardView'
import { GoalsView } from './components/GoalsView'
import {
  IconDashboard,
  IconHeart,
  IconLogOut,
  IconPlus,
  IconReset,
  IconSwap,
  IconWallet,
} from './components/Icons'
import { TransactionModal } from './components/TransactionModal'
import { TransactionsView } from './components/TransactionsView'
import { WalletsView } from './components/WalletsView'
import { useFinanceStore } from './hooks/useFinanceStore'
import { getSession, logoutUser } from './utils/auth'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Ringkasan', Icon: IconDashboard },
  { id: 'transactions', label: 'Transaksi', Icon: IconSwap },
  { id: 'wallets', label: 'Dompet', Icon: IconWallet },
  { id: 'goals', label: 'Target', Icon: IconHeart },
]

export default function App() {
  const [session, setSession] = useState(() => getSession())

  function handleLogout() {
    logoutUser()
    setSession(null)
  }

  if (!session) {
    return <AuthView onAuthenticated={setSession} />
  }

  return (
    <FinanceApp
      key={session.username}
      user={session}
      onLogout={handleLogout}
    />
  )
}

function FinanceApp({ user, onLogout }) {
  const store = useFinanceStore(user.username)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedWalletId, setSelectedWalletId] = useState(
    () => store.wallets[0]?.id ?? 'cash',
  )
  const [txModal, setTxModal] = useState({
    open: false,
    editing: null,
    defaultType: 'out',
    defaultWalletId: null,
  })
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  useEffect(() => {
    if (!userMenuOpen) return
    function onDocClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }
    window.addEventListener('mousedown', onDocClick)
    return () => window.removeEventListener('mousedown', onDocClick)
  }, [userMenuOpen])

  function showToast(message) {
    setToast(message)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2600)
  }

  function handleNavigate(tab, walletId = null) {
    setActiveTab(tab)
    if (walletId) setSelectedWalletId(walletId)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openNewTx(defaultType = 'out', defaultWalletId = null) {
    setTxModal({
      open: true,
      editing: null,
      defaultType,
      defaultWalletId,
    })
  }

  function openEditTx(tx) {
    setTxModal({
      open: true,
      editing: tx,
      defaultType: tx.type,
      defaultWalletId: tx.walletId,
    })
  }

  function handleSaveTx(payload) {
    if (txModal.editing) {
      store.updateTransaction(txModal.editing.id, payload)
      showToast('Transaksi diperbarui')
    } else {
      store.addTransaction(payload)
      showToast(
        payload.type === 'in'
          ? 'Uang masuk berhasil dicatat'
          : 'Uang keluar berhasil dicatat',
      )
    }
  }

  function handleDeleteTx(id) {
    store.deleteTransaction(id)
    showToast('Transaksi dihapus')
  }

  function handleReset() {
    setUserMenuOpen(false)
    if (window.confirm('Ganti data akun ini dengan data contoh awal?')) {
      store.resetAllData()
      showToast('Data dikembalikan ke contoh awal')
    }
  }

  const avatarLetter = (user.displayName || user.username || 'U').charAt(0)

  return (
    <div className="app-shell">
      {/* Floating Pill Navbar */}
      <div className="navbar-wrap">
        <header className="navbar">
          <button
            type="button"
            className="brand"
            onClick={() => handleNavigate('dashboard')}
          >
            <div className="brand-mark">
              <IconWallet size={18} />
            </div>
            <span className="brand-wordmark">
              <strong>Duit</strong>
              <span>Ku</span>
            </span>
          </button>

          <nav className="navbar-nav" aria-label="Navigasi utama">
            {NAV_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`navbar-link ${activeTab === id ? 'active' : ''}`}
                onClick={() => handleNavigate(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="navbar-actions">
            <div className="user-menu-wrap" ref={userMenuRef}>
              <button
                type="button"
                className="user-pill"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-label="Menu akun"
              >
                <span className="user-avatar">{avatarLetter}</span>
                <span className="user-pill-name">
                  {user.displayName || user.username}
                </span>
              </button>

              {userMenuOpen && (
                <div className="user-dropdown" role="menu">
                  <div className="user-dropdown-head">
                    <div className="user-dropdown-name">
                      {user.displayName || user.username}
                    </div>
                    <div className="user-dropdown-handle">@{user.username}</div>
                  </div>
                  <button
                    type="button"
                    className="user-dropdown-item"
                    role="menuitem"
                    onClick={handleReset}
                  >
                    <IconReset size={15} />
                    <span>Isi Data Contoh</span>
                  </button>
                  <button
                    type="button"
                    className="user-dropdown-item danger"
                    role="menuitem"
                    onClick={onLogout}
                  >
                    <IconLogOut size={15} />
                    <span>Keluar</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary navbar-cta"
              onClick={() => openNewTx('out')}
            >
              <IconPlus size={15} />
              <span>Catat</span>
            </button>
          </div>
        </header>
      </div>

      <main className="main-content">
        {activeTab === 'dashboard' && (
          <DashboardView
            wallets={store.wallets}
            transactions={store.transactions}
            goals={store.goals}
            totalBalance={store.totalBalance}
            monthSummary={store.monthSummary}
            goalsSummary={store.goalsSummary}
            onNavigate={handleNavigate}
            onOpenNewTx={openNewTx}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            wallets={store.wallets}
            transactions={store.transactions}
            onOpenNewTx={openNewTx}
            onEditTx={openEditTx}
            onDeleteTx={handleDeleteTx}
          />
        )}

        {activeTab === 'wallets' && (
          <WalletsView
            wallets={store.wallets}
            transactions={store.transactions}
            totalBalance={store.totalBalance}
            selectedWalletId={selectedWalletId}
            onSelectWallet={setSelectedWalletId}
            onAddWallet={(data) => {
              const created = store.addWallet(data)
              showToast(`Dompet "${created.name}" ditambahkan`)
              return created
            }}
            onUpdateWallet={(walletId, data) => {
              store.updateWallet(walletId, data)
              showToast('Dompet diperbarui')
            }}
            onDeleteWallet={(walletId) => {
              store.deleteWallet(walletId)
              showToast('Dompet dihapus')
            }}
            onOpenNewTx={openNewTx}
          />
        )}

        {activeTab === 'goals' && (
          <GoalsView
            goals={store.goals}
            wallets={store.wallets}
            goalsSummary={store.goalsSummary}
            onAdd={(data) => {
              store.addGoal(data)
              showToast('Target ditambahkan')
            }}
            onUpdate={(id, data) => {
              store.updateGoal(id, data)
              showToast('Target diperbarui')
            }}
            onDelete={(id) => {
              store.deleteGoal(id)
              showToast('Target dihapus')
            }}
            onAdjust={(id, payload) => {
              store.adjustGoal(id, payload)
              showToast(
                payload.mode === 'deposit'
                  ? 'Setoran dana berhasil dicatat'
                  : 'Penarikan dana berhasil dicatat',
              )
            }}
            onToggleCompleted={(id, options) => {
              store.toggleGoalCompleted(id, options)
              showToast(
                options?.payMode === 'wallet'
                  ? 'Target selesai & dicatat ke transaksi'
                  : options?.payMode === 'saved'
                    ? 'Target selesai memakai dana terkumpul'
                    : 'Status target diperbarui',
              )
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav" aria-label="Navigasi seluler">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`mobile-nav-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => handleNavigate(id)}
          >
            <Icon size={19} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Transaction Modal */}
      <TransactionModal
        open={txModal.open}
        wallets={store.wallets}
        initialTx={txModal.editing}
        defaultType={txModal.defaultType}
        defaultWalletId={txModal.defaultWalletId}
        onClose={() => setTxModal((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveTx}
      />

      {/* Toast Feedback */}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
