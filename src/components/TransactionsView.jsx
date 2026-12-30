import { useMemo, useState } from 'react'
import { formatDate, formatRupiah } from '../utils/format'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from './Icons'

export function TransactionsView({
  wallets,
  transactions,
  onOpenNewTx,
  onEditTx,
  onDeleteTx,
}) {
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [walletFilter, setWalletFilter] = useState('all')

  const walletMap = useMemo(
    () => Object.fromEntries(wallets.map((w) => [w.id, w])),
    [wallets],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false
      if (walletFilter !== 'all' && tx.walletId !== walletFilter) return false
      if (q) {
        const hay = `${tx.description} ${tx.category} ${walletMap[tx.walletId]?.name ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [transactions, typeFilter, walletFilter, query, walletMap])

  const filteredSummary = useMemo(() => {
    let totalIn = 0
    let totalOut = 0
    for (const tx of filtered) {
      if (tx.type === 'in') totalIn += Number(tx.amount) || 0
      else totalOut += Number(tx.amount) || 0
    }
    return { totalIn, totalOut, net: totalIn - totalOut }
  }, [filtered])

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Riwayat Arus Kas</p>
          <h1 className="page-title">Transaksi</h1>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenNewTx('in')}
          >
            <IconArrowDownLeft size={16} />
            Masuk
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenNewTx('out')}
          >
            <IconPlus size={16} />
            Catat Transaksi
          </button>
        </div>
      </header>

      <div className="summary-strip">
        <div className="summary-chip">
          <div className="summary-chip-label">Total Uang Masuk (Filter)</div>
          <div className="summary-chip-val in tabular">
            {formatRupiah(filteredSummary.totalIn)}
          </div>
        </div>
        <div className="summary-chip">
          <div className="summary-chip-label">Total Uang Keluar (Filter)</div>
          <div className="summary-chip-val out tabular">
            {formatRupiah(filteredSummary.totalOut)}
          </div>
        </div>
        <div className="summary-chip">
          <div className="summary-chip-label">Selisih Bersih</div>
          <div className="summary-chip-val tabular">
            {formatRupiah(filteredSummary.net)}
          </div>
        </div>
      </div>

      <section className="card">
        <div className="filter-bar">
          <div className="search-box">
            <IconSearch size={16} />
            <input
              type="text"
              className="input search-input"
              placeholder="Cari keterangan atau kategori..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="segmented" role="tablist" aria-label="Filter tipe transaksi">
            <button
              type="button"
              className={typeFilter === 'all' ? 'active' : ''}
              onClick={() => setTypeFilter('all')}
            >
              Semua
            </button>
            <button
              type="button"
              className={typeFilter === 'in' ? 'active-in' : ''}
              onClick={() => setTypeFilter('in')}
            >
              Masuk
            </button>
            <button
              type="button"
              className={typeFilter === 'out' ? 'active-out' : ''}
              onClick={() => setTypeFilter('out')}
            >
              Keluar
            </button>
          </div>

          <select
            className="select filter-select"
            value={walletFilter}
            onChange={(e) => setWalletFilter(e.target.value)}
            aria-label="Filter dompet"
          >
            <option value="all">Semua Dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">Tidak ada transaksi ditemukan</div>
            <div className="empty-state-desc">
              Coba ubah filter pencarian atau tambahkan pencatatan baru.
            </div>
          </div>
        ) : (
          <div className="tx-list">
            {filtered.map((tx) => {
              const wallet = walletMap[tx.walletId]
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
                      <span className="pill">{wallet?.name ?? 'Dompet'}</span>
                      <span>{tx.category}</span>
                      <span>•</span>
                      <span>{formatDate(tx.date)}</span>
                    </div>
                  </div>
                  <div className={`tx-amount tabular ${tx.type}`}>
                    {isIn ? '+' : '-'} {formatRupiah(tx.amount)}
                  </div>
                  <div className="tx-actions">
                    <button
                      type="button"
                      className="btn-icon"
                      aria-label="Edit transaksi"
                      onClick={() => onEditTx(tx)}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon danger"
                      aria-label="Hapus transaksi"
                      onClick={() => onDeleteTx(tx.id)}
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
