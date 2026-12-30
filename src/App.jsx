import { useRef, useState } from 'react'
import { DashboardView } from './components/DashboardView'
import {
  IconDashboard,
  IconHeart,
  IconPiggy,
  IconPlus,
  IconReset,
  IconSwap,
  IconWallet,
} from './components/Icons'
import { SavingsView } from './components/SavingsView'
import { TransactionModal } from './components/TransactionModal'
import { TransactionsView } from './components/TransactionsView'
import { WalletsView } from './components/WalletsView'
import { WishlistView } from './components/WishlistView'
import { useFinanceStore } from './hooks/useFinanceStore'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Ringkasan', Icon: IconDashboard },
  { id: 'transactions', label: 'Transaksi', Icon: IconSwap },
  { id: 'wallets', label: 'Dompet', Icon: IconWallet },
  { id: 'wishlist', label: 'Wishlist', Icon: IconHeart },
  { id: 'savings', label: 'Tabungan', Icon: IconPiggy },
]

export default function App() {
  const store = useFinanceStore()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedWalletId, setSelectedWalletId] = useState('cash')
  const [txModal, setTxModal] = useState({
    open: false,
    editing: null,
    defaultType: 'out',
    defaultWalletId: null,
  })
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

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
    if (window.confirm('Kembalikan semua data ke contoh awal?')) {
      store.resetAllData()
      showToast('Data dikembalikan ke contoh awal')
    }
  }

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
            <button
              type="button"
              className="btn-icon"
              onClick={handleReset}
              title="Reset data contoh"
              aria-label="Reset data contoh"
            >
              <IconReset size={16} />
            </button>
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
              wishlists={store.wishlists}
              savings={store.savings}
              totalBalance={store.totalBalance}
              monthSummary={store.monthSummary}
              savingsSummary={store.savingsSummary}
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

          {activeTab === 'wishlist' && (
            <WishlistView
              wishlists={store.wishlists}
              wallets={store.wallets}
              totalBalance={store.totalBalance}
              onAdd={(data) => {
                store.addWishlist(data)
                showToast('Wishlist ditambahkan')
              }}
              onUpdate={(id, data) => {
                store.updateWishlist(id, data)
                showToast('Wishlist diperbarui')
              }}
              onDelete={(id) => {
                store.deleteWishlist(id)
                showToast('Wishlist dihapus')
              }}
              onTogglePurchased={(id, walletId) => {
                store.toggleWishlistPurchased(id, walletId)
                showToast(
                  walletId
                    ? 'Wishlist ditandai dibeli & dicatat ke transaksi'
                    : 'Status wishlist diperbarui',
                )
              }}
            />
          )}

          {activeTab === 'savings' && (
            <SavingsView
              savings={store.savings}
              wallets={store.wallets}
              savingsSummary={store.savingsSummary}
              onAdd={(data) => {
                store.addSaving(data)
                showToast('Target tabungan dibuat')
              }}
              onUpdate={(id, data) => {
                store.updateSaving(id, data)
                showToast('Target tabungan diperbarui')
              }}
              onDelete={(id) => {
                store.deleteSaving(id)
                showToast('Target tabungan dihapus')
              }}
              onAdjust={(id, payload) => {
                store.adjustSaving(id, payload)
                showToast(
                  payload.mode === 'deposit'
                    ? 'Setoran tabungan berhasil dicatat'
                    : 'Penarikan tabungan berhasil dicatat',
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
