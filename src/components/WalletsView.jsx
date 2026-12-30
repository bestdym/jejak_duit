import { useState } from 'react'
import { formatDate, formatRupiah } from '../utils/format'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconEdit,
  IconPlus,
  WalletIcon,
} from './Icons'
import { Modal } from './Modal'

export function WalletsView({
  wallets,
  transactions,
  totalBalance,
  selectedWalletId,
  onSelectWallet,
  onUpdateInitialBalance,
  onOpenNewTx,
}) {
  const [editingWallet, setEditingWallet] = useState(null)
  const [initialInput, setInitialInput] = useState('')

  const activeWallet =
    wallets.find((w) => w.id === selectedWalletId) ?? wallets[0]
  const walletTx = transactions.filter((tx) => tx.walletId === activeWallet?.id)

  function openEditBalance(wallet) {
    setEditingWallet(wallet)
    setInitialInput(String(wallet.initialBalance ?? 0))
  }

  function handleSaveBalance(e) {
    e.preventDefault()
    if (!editingWallet) return
    onUpdateInitialBalance(editingWallet.id, Number(initialInput) || 0)
    setEditingWallet(null)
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
            onClick={() => onOpenNewTx('out', activeWallet?.id)}
          >
            <IconPlus size={16} />
            Catat di {activeWallet?.name}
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
                <div className={`wallet-icon ${w.id}`}>
                  <WalletIcon walletId={w.id} size={20} />
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    openEditBalance(w)
                  }}
                >
                  <IconEdit size={13} />
                  Saldo Awal
                </button>
              </div>
              <div>
                <div className="wallet-name">{w.name}</div>
                <div className="wallet-desc">{w.subtitle}</div>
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
        open={Boolean(editingWallet)}
        title={`Atur Saldo Awal — ${editingWallet?.name ?? ''}`}
        onClose={() => setEditingWallet(null)}
      >
        <form className="form-grid" onSubmit={handleSaveBalance}>
          <div className="field">
            <label className="field-label" htmlFor="init-bal">
              Saldo Awal (Rp)
            </label>
            <input
              id="init-bal"
              type="number"
              step="any"
              className="input tabular"
              value={initialInput}
              onChange={(e) => setInitialInput(e.target.value)}
              autoFocus
            />
            <span className="field-hint">
              Saldo akhir dihitung otomatis dari Saldo Awal + Uang Masuk − Uang Keluar.
            </span>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setEditingWallet(null)}
            >
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
