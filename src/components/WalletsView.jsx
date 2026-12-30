import { useState } from 'react'
import { WALLET_TYPES } from '../data/initialData'
import { formatDate, formatRupiah } from '../utils/format'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconEdit,
  IconPlus,
  IconTrash,
  WalletIcon,
} from './Icons'
import { Modal } from './Modal'

const TYPE_LABELS = Object.fromEntries(WALLET_TYPES.map((t) => [t.id, t.label]))

export function WalletsView({
  wallets,
  transactions,
  totalBalance,
  selectedWalletId,
  onSelectWallet,
  onAddWallet,
  onUpdateWallet,
  onDeleteWallet,
  onOpenNewTx,
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingWallet, setEditingWallet] = useState(null)

  const activeWallet =
    wallets.find((w) => w.id === selectedWalletId) ?? wallets[0]
  const walletTx = transactions.filter((tx) => tx.walletId === activeWallet?.id)

  function openNewWallet() {
    setEditingWallet(null)
    setModalOpen(true)
  }

  function openEditWallet(wallet) {
    setEditingWallet(wallet)
    setModalOpen(true)
  }

  function handleDelete(wallet) {
    if (wallets.length <= 1) return
    const msg =
      wallet.count > 0
        ? `Hapus "${wallet.name}" beserta ${wallet.count} transaksi di dalamnya?`
        : `Hapus dompet "${wallet.name}"?`
    if (window.confirm(msg)) {
      onDeleteWallet(wallet.id)
      if (activeWallet?.id === wallet.id) {
        const next = wallets.find((w) => w.id !== wallet.id)
        if (next) onSelectWallet(next.id)
      }
    }
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Sumber Penyimpanan Uang</p>
          <h1 className="page-title">Dompet & Rekening</h1>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={openNewWallet}
          >
            <IconPlus size={16} />
            Tambah Dompet
          </button>
        </div>
      </header>

      <div className="grid-3">
        {wallets.map((w) => {
          const isSelected = w.id === activeWallet?.id
          const share =
            totalBalance > 0
              ? Math.max(0, Math.min(100, Math.round((w.balance / totalBalance) * 100)))
              : 0
          return (
            <div
              key={w.id}
              className={`wallet-card ${isSelected ? 'selected' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => onSelectWallet(w.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectWallet(w.id)
              }}
            >
              <div className="wallet-top">
                <div className={`wallet-icon ${w.type || w.id}`}>
                  <WalletIcon type={w.type} walletId={w.id} size={20} />
                </div>
                <div className="tx-actions">
                  <button
                    type="button"
                    className="btn-icon"
                    title="Edit dompet"
                    aria-label={`Edit ${w.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      openEditWallet(w)
                    }}
                  >
                    <IconEdit size={15} />
                  </button>
                  {wallets.length > 1 && (
                    <button
                      type="button"
                      className="btn-icon danger"
                      title="Hapus dompet"
                      aria-label={`Hapus ${w.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(w)
                      }}
                    >
                      <IconTrash size={15} />
                    </button>
                  )}
                </div>
              </div>
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 2,
                    flexWrap: 'wrap',
                  }}
                >
                  <div className="wallet-name">{w.name}</div>
                  <span className="pill" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                    {TYPE_LABELS[w.type] ?? 'Rekening Bank'}
                  </span>
                </div>
                {w.subtitle && <div className="wallet-desc">{w.subtitle}</div>}
              </div>
              <div className="wallet-balance tabular">{formatRupiah(w.balance)}</div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${share}%` }} />
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.75rem',
                  color: 'var(--c-300)',
                }}
              >
                <span className="tabular">Awal: {formatRupiah(w.initialBalance)}</span>
                <span className="tabular">{share}%</span>
              </div>
            </div>
          )
        })}
      </div>

      {activeWallet && (
        <section className="card">
          <div className="section-header">
            <div>
              <h2 className="section-title">Mutasi {activeWallet.name}</h2>
              <p className="section-subtitle">
                Masuk: {formatRupiah(activeWallet.totalIn)} • Keluar:{' '}
                {formatRupiah(activeWallet.totalOut)}
              </p>
            </div>
            <div className="header-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenNewTx('in', activeWallet.id)}
              >
                <IconArrowDownLeft size={14} />
                Masuk
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onOpenNewTx('out', activeWallet.id)}
              >
                <IconArrowUpRight size={14} />
                Keluar
              </button>
            </div>
          </div>

          {walletTx.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">
                Belum ada transaksi di {activeWallet.name}
              </div>
              <div className="empty-state-desc">
                Catat pemasukan atau pengeluaran yang memakai dompet ini.
              </div>
            </div>
          ) : (
            <div className="tx-list">
              {walletTx.map((tx) => {
                const isIn = tx.type === 'in'
                return (
                  <div key={tx.id} className="tx-row">
                    <div className={`tx-badge ${tx.type}`}>
                      {isIn ? (
                        <IconArrowDownLeft size={18} />
                      ) : (
                        <IconArrowUpRight size={18} />
                      )}
                    </div>
                    <div className="tx-info">
                      <div className="tx-desc">{tx.description}</div>
                      <div className="tx-meta">
                        <span>{tx.category}</span>
                        <span>•</span>
                        <span>{formatDate(tx.date)}</span>
                      </div>
                    </div>
                    <div className={`tx-amount tabular ${tx.type}`}>
                      {isIn ? '+' : '-'} {formatRupiah(tx.amount)}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      <Modal
        open={modalOpen}
        title={editingWallet ? `Edit Dompet — ${editingWallet.name}` : 'Tambah Dompet / Rekening'}
        onClose={() => setModalOpen(false)}
      >
        {modalOpen && (
          <WalletForm
            key={editingWallet?.id ?? 'new-wallet'}
            initialWallet={editingWallet}
            onClose={() => setModalOpen(false)}
            onSave={(data) => {
              if (editingWallet) {
                onUpdateWallet(editingWallet.id, data)
              } else {
                const created = onAddWallet(data)
                if (created?.id) onSelectWallet(created.id)
              }
              setModalOpen(false)
            }}
          />
        )}
      </Modal>
    </div>
  )
}

function WalletForm({ initialWallet, onClose, onSave }) {
  const [type, setType] = useState(initialWallet?.type ?? 'bank')
  const [name, setName] = useState(initialWallet?.name ?? '')
  const [subtitle, setSubtitle] = useState(initialWallet?.subtitle ?? '')
  const [initialBalance, setInitialBalance] = useState(
    initialWallet ? String(initialWallet.initialBalance ?? 0) : '0',
  )
  const [error, setError] = useState('')

  const selectedMeta = WALLET_TYPES.find((t) => t.id === type)

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nama dompet atau rekening wajib diisi.')
      return
    }
    onSave({
      type,
      name: name.trim(),
      subtitle: subtitle.trim(),
      initialBalance: Number(initialBalance) || 0,
    })
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="field">
        <span className="field-label">Jenis Penyimpanan</span>
        <div className="segmented" style={{ width: '100%' }}>
          {WALLET_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              style={{ flex: 1, padding: '7px 8px', fontSize: '0.78rem' }}
              className={type === t.id ? 'active' : ''}
              onClick={() => setType(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {selectedMeta && <span className="field-hint">{selectedMeta.hint}</span>}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="wallet-name">
          Nama Dompet / Rekening
        </label>
        <input
          id="wallet-name"
          type="text"
          className="input"
          placeholder={
            type === 'cash'
              ? 'Misal: Dompet Harian, Celengan Tunai...'
              : type === 'ewallet'
                ? 'Misal: GoPay, OVO, DANA, ShopeePay...'
                : 'Misal: BCA Utama, Mandiri, BRI, Jago...'
          }
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          autoFocus
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="wallet-sub">
          Keterangan (opsional)
        </label>
        <input
          id="wallet-sub"
          type="text"
          className="input"
          placeholder="Misal: Tabungan gaji, nomor rekening, atau catatan singkat"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="wallet-init">
          Saldo Awal (Rp)
        </label>
        <input
          id="wallet-init"
          type="number"
          step="any"
          className="input tabular"
          value={initialBalance}
          onChange={(e) => setInitialBalance(e.target.value)}
        />
        <span className="field-hint">
          Saldo akhir dihitung otomatis dari Saldo Awal + Uang Masuk − Uang Keluar.
        </span>
      </div>

      {error && (
        <p style={{ color: 'var(--expense)', fontSize: '0.82rem' }}>{error}</p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Batal
        </button>
        <button type="submit" className="btn btn-primary">
          {initialWallet ? 'Simpan Perubahan' : 'Tambah Dompet'}
        </button>
      </div>
    </form>
  )
}
