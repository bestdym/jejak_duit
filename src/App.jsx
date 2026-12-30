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

const PALETTE_SWATCHES = [
  '#06141B',
  '#11212D',
  '#253745',
  '#4A5C6A',
  '#9BA8AB',
  '#CCD0CF',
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
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Navigasi utama">
        <div className="brand">
          <div className="brand-mark">
            <IconWallet size={20} />
          </div>
          <div>
            <div className="brand-title">Jejak Duit</div>
            <div className="brand-sub">Pencatatan Pribadi</div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%' }}
          onClick={() => openNewTx('out')}
        >
          <IconPlus size={16} />
          Catat Transaksi
        </button>

        <nav className="nav-list">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => handleNavigate(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ width: '100%' }}
            onClick={handleReset}
          >
            <IconReset size={14} />
            Reset Data Contoh
          </button>
          <div className="palette-strip" title="Palet tema aplikasi">
            {PALETTE_SWATCHES.map((hex) => (
              <span
                key={hex}
                className="palette-dot"
                style={{ backgroundColor: hex }}
              />
            ))}
            <span className="palette-label">Midnight</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Mobile Top Bar */}
        <header className="mobile-topbar">
          <div className="brand" style={{ padding: 0 }}>
            <div className="brand-mark" style={{ width: 34, height: 34 }}>
              <IconWallet size={17} />
            </div>
            <div>
              <div className="brand-title" style={{ fontSize: '0.96rem' }}>
                Jejak Duit
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openNewTx('out')}
          >
            <IconPlus size={14} />
            Catat
          </button>
        </header>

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
              onUpdateInitialBalance={(walletId, val) => {
                store.updateWalletInitialBalance(walletId, val)
                showToast('Saldo awal diperbarui')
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
      </div>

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
