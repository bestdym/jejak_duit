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
  goals,
  totalBalance,
  monthSummary,
  goalsSummary,
  onNavigate,
  onOpenNewTx,
}) {
  const recentTx = transactions.slice(0, 5)
  const activeGoals = goals.filter((g) => !g.completed)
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
      </header>

      {/* Hero Total Balance */}
      <section className="hero-card">
        <div className="hero-grid">
          <div>
            <p className="hero-label">Total Saldo Keseluruhan</p>
            <p className="hero-balance tabular">{formatRupiah(totalBalance)}</p>
            <p className="hero-sub">
              Gabungan dari {wallets.length} dompet & rekening aktif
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
                Dana terkumpul
              </div>
              <div className="stat-tile-val tabular">
                {formatRupiah(goalsSummary.totalSaved)}
              </div>
            </div>
            <div className="stat-tile">
              <div className="stat-tile-label">
                <IconHeart size={14} />
                Target aktif
              </div>
              <div className="stat-tile-val tabular">
                {goalsSummary.activeCount} item
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dompet Utama */}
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
                  <div className={`wallet-icon ${w.type || w.id}`}>
                    <WalletIcon type={w.type} walletId={w.id} size={20} />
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

      {/* Target & Wishlist Preview */}
      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Target & Wishlist</h2>
            <p className="section-subtitle">
              {formatRupiah(goalsSummary.totalSaved)} terkumpul dari{' '}
              {formatRupiah(goalsSummary.totalTarget)} ({goalsSummary.percent}%)
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('goals')}
          >
            Kelola Target
          </button>
        </div>

        {activeGoals.length === 0 ? (
          <p className="section-subtitle">
            Belum ada target aktif. Tambahkan barang impian atau tujuan tabunganmu.
          </p>
        ) : (
          <div className="grid-2">
            {activeGoals.slice(0, 4).map((g) => {
              const pct =
                g.targetAmount > 0
                  ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                  : 0
              const pClass =
                g.priority === 'Tinggi'
                  ? 'high'
                  : g.priority === 'Sedang'
                    ? 'medium'
                    : 'low'
              return (
                <div
                  key={g.id}
                  style={{
                    background: 'rgba(6, 20, 27, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                      {g.name}
                    </span>
                    <span className={`pill ${pClass}`}>{g.priority}</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill income" style={{ width: `${pct}%` }} />
                  </div>
                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.75rem',
                      color: 'var(--c-300)',
                    }}
                  >
                    <span>
                      {formatRupiah(g.currentAmount)} / {formatRupiah(g.targetAmount)}
                    </span>
                    <span>{pct}%</span>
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
