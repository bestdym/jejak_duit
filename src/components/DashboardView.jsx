import {
  formatDate,
  formatRupiah,
  getCurrentMonthLabel,
} from '../utils/format'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconHeart,
  IconPiggy,
  IconPlus,
  WalletIcon,
} from './Icons'

export function DashboardView({
  wallets,
  transactions,
  wishlists,
  savings,
  totalBalance,
  monthSummary,
  savingsSummary,
  onNavigate,
  onOpenNewTx,
}) {
  const recentTx = transactions.slice(0, 5)
  const pendingWishlists = wishlists.filter((w) => !w.purchased)
  const totalWishlistCost = pendingWishlists.reduce(
    (sum, w) => sum + (Number(w.price) || 0),
    0,
  )
  const maxWalletFlow = Math.max(
    1,
    ...wallets.map((w) => Math.max(w.totalIn, w.totalOut)),
  )

  const walletMap = Object.fromEntries(wallets.map((w) => [w.id, w]))

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">{getCurrentMonthLabel()}</p>
          <h1 className="page-title">Ringkasan Keuangan</h1>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onOpenNewTx('in')}
          >
            <IconArrowDownLeft size={16} />
            Uang Masuk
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

      {/* Hero Total Balance */}
      <section className="hero-card">
        <div className="hero-grid">
          <div>
            <p className="hero-label">Total Saldo Keseluruhan</p>
            <p className="hero-balance tabular">{formatRupiah(totalBalance)}</p>
            <p className="hero-sub">
              Gabungan dari Uang Cash, Dompet Digital, dan Rekening Bank
            </p>
          </div>
          <div className="hero-stats">
            <div className="stat-tile">
              <div className="stat-tile-label">
                <IconArrowDownLeft size={14} />
                Masuk bulan ini
              </div>
              <div className="stat-tile-val income tabular">
                {formatRupiah(monthSummary.totalIn)}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">
                <IconArrowUpRight size={14} />
                Keluar bulan ini
              </div>
              <div className="stat-tile-val expense tabular">
                {formatRupiah(monthSummary.totalOut)}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">
                <IconPiggy size={14} />
                Tabungan terkumpul
              </div>
              <div className="stat-tile-val tabular">
                {formatRupiah(savingsSummary.totalSaved)}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">
                <IconHeart size={14} />
                Wishlist aktif
              </div>
              <div className="stat-tile-val tabular">
                {pendingWishlists.length} item
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Dompet Utama */}
      <section>
        <div className="section-header">
          <div>
            <h2 className="section-title">Dompet & Rekening</h2>
            <p className="section-subtitle">
              Posisi saldo saat ini di masing-masing penyimpanan
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('wallets')}
          >
            Kelola Dompet
          </button>
        </div>
        <div className="grid-3">
          {wallets.map((w) => {
            const share =
              totalBalance > 0
                ? Math.max(0, Math.min(100, Math.round((w.balance / totalBalance) * 100)))
                : 0
            return (
              <button
                key={w.id}
                type="button"
                className="wallet-card"
                onClick={() => onNavigate('wallets', w.id)}
              >
                <div className="wallet-top">
                  <div className={`wallet-icon ${w.id}`}>
                    <WalletIcon walletId={w.id} size={20} />
                  </div>
                  <span className="pill tabular">{share}%</span>
                </div>
                <div>
                  <div className="wallet-name">{w.name}</div>
                  <div className="wallet-desc">{w.subtitle}</div>
                </div>
                <div className="wallet-balance tabular">
                  {formatRupiah(w.balance)}
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${share}%` }} />
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Recent Transactions + Arus Kas per Dompet */}
      <div className="grid-2-uneven">
        <section className="card">
          <div className="section-header">
            <div>
              <h2 className="section-title">Transaksi Terbaru</h2>
              <p className="section-subtitle">5 pencatatan terakhir</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('transactions')}
            >
              Lihat Semua
            </button>
          </div>

          {recentTx.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">Belum ada transaksi</div>
              <div className="empty-state-desc">
                Mulai catat uang masuk atau keluar agar saldo terpantau otomatis.
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenNewTx('out')}
              >
                <IconPlus size={15} />
                Catat Pertama
              </button>
            </div>
          ) : (
            <div className="tx-list">
              {recentTx.map((tx) => {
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
                        <span>{wallet?.name ?? 'Dompet'}</span>
                        <span>•</span>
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

        <section className="card">
          <div className="section-header">
            <div>
              <h2 className="section-title">Arus Kas per Dompet</h2>
              <p className="section-subtitle">Perbandingan masuk & keluar</p>
            </div>
          </div>
          <div className="chart-row">
            {wallets.map((w) => {
              const inPct = Math.round((w.totalIn / maxWalletFlow) * 100)
              const outPct = Math.round((w.totalOut / maxWalletFlow) * 100)
              return (
                <div key={w.id} className="chart-item">
                  <div className="chart-item-head">
                    <span style={{ fontWeight: 600 }}>{w.name}</span>
                    <span
                      className="tabular"
                      style={{ color: 'var(--c-300)', fontSize: '0.76rem' }}
                    >
                      {w.count} transaksi
                    </span>
                  </div>
                  <div className="chart-bars">
                    <div className="chart-bar-line">
                      <span
                        style={{
                          width: 44,
                          fontSize: '0.72rem',
                          color: 'var(--income)',
                        }}
                      >
                        Masuk
                      </span>
                      <div className="chart-bar-track">
                        <div
                          className="chart-bar-fill in"
                          style={{ width: `${Math.max(w.totalIn > 0 ? 4 : 0, inPct)}%` }}
                        />
                      </div>
                      <span
                        className="tabular"
                        style={{
                          minWidth: 92,
                          textAlign: 'right',
                          fontSize: '0.76rem',
                          color: 'var(--c-100)',
                        }}
                      >
                        {formatRupiah(w.totalIn)}
                      </span>
                    </div>
                    <div className="chart-bar-line">
                      <span
                        style={{
                          width: 44,
                          fontSize: '0.72rem',
                          color: 'var(--expense)',
                        }}
                      >
                        Keluar
                      </span>
                      <div className="chart-bar-track">
                        <div
                          className="chart-bar-fill out"
                          style={{ width: `${Math.max(w.totalOut > 0 ? 4 : 0, outPct)}%` }}
                        />
                      </div>
                      <span
                        className="tabular"
                        style={{
                          minWidth: 92,
                          textAlign: 'right',
                          fontSize: '0.76rem',
                          color: 'var(--c-300)',
                        }}
                      >
                        {formatRupiah(w.totalOut)}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* Preview Wishlist & Tabungan */}
      <div className="grid-2">
        <section className="card">
          <div className="section-header">
            <div>
              <h2 className="section-title">Progress Tabungan</h2>
              <p className="section-subtitle">
                {formatRupiah(savingsSummary.totalSaved)} dari{' '}
                {formatRupiah(savingsSummary.totalTarget)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('savings')}
            >
              Buka Tabungan
            </button>
          </div>
          {savings.length === 0 ? (
            <p className="section-subtitle">Belum ada target tabungan.</p>
          ) : (
            <div className="stack" style={{ gap: 14 }}>
              {savings.slice(0, 3).map((s) => {
                const pct =
                  s.targetAmount > 0
                    ? Math.min(100, Math.round((s.currentAmount / s.targetAmount) * 100))
                    : 0
                return (
                  <div key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.86rem',
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{s.name}</span>
                      <span className="tabular" style={{ color: 'var(--c-300)' }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill income" style={{ width: `${pct}%` }} />
                    </div>
                    <div
                      className="tabular"
                      style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}
                    >
                      {formatRupiah(s.currentAmount)} / {formatRupiah(s.targetAmount)}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="card">
          <div className="section-header">
            <div>
              <h2 className="section-title">Wishlist Terdekat</h2>
              <p className="section-subtitle">
                Estimasi total: {formatRupiah(totalWishlistCost)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('wishlist')}
            >
              Buka Wishlist
            </button>
          </div>
          {pendingWishlists.length === 0 ? (
            <p className="section-subtitle">
              Semua barang wishlist sudah dibeli atau belum ada daftar.
            </p>
          ) : (
            <div className="tx-list">
              {pendingWishlists.slice(0, 3).map((item) => {
                const pClass =
                  item.priority === 'Tinggi'
                    ? 'high'
                    : item.priority === 'Sedang'
                      ? 'medium'
                      : 'low'
                return (
                  <div key={item.id} className="tx-row">
                    <div className="tx-info">
                      <div className="tx-desc">{item.name}</div>
                      <div className="tx-meta">
                        <span className={`pill ${pClass}`}>{item.priority}</span>
                        {item.note && <span>{item.note}</span>}
                      </div>
                    </div>
                    <div className="tabular" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      {formatRupiah(item.price)}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
