import { useMemo, useState } from 'react'
import { formatDate, formatRupiah } from '../utils/format'
import {
  IconCheck,
  IconEdit,
  IconPlus,
  IconTrash,
} from './Icons'
import { Modal } from './Modal'

export function GoalsView({
  goals,
  wallets,
  goalsSummary,
  onAdd,
  onUpdate,
  onDelete,
  onToggleCompleted,
}) {
  const [filter, setFilter] = useState('active') // 'active' | 'completed' | 'all'
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [completeTarget, setCompleteTarget] = useState(null)
  const [payMode, setPayMode] = useState('savings') // 'savings' | 'wallet' | 'none'
  const [payWalletId, setPayWalletId] = useState('')
  const [completeError, setCompleteError] = useState('')

  const savingsWallets = useMemo(
    () => wallets.filter((w) => w.type === 'savings'),
    [wallets],
  )

  const otherWallets = useMemo(
    () => wallets.filter((w) => w.type !== 'savings'),
    [wallets],
  )

  const savingsWalletTotal = useMemo(
    () => savingsWallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0),
    [savingsWallets],
  )

  const savingsVsTargetPct =
    goalsSummary.totalTarget > 0
      ? Math.min(100, Math.round((savingsWalletTotal / goalsSummary.totalTarget) * 100))
      : 0

  const filtered = useMemo(() => {
    if (filter === 'active') return goals.filter((g) => !g.completed)
    if (filter === 'completed') return goals.filter((g) => g.completed)
    return goals
  }, [goals, filter])

  const selectedPayWallet =
    payMode === 'savings'
      ? (savingsWallets.find((w) => w.id === payWalletId) ?? savingsWallets[0] ?? null)
      : payMode === 'wallet'
        ? (otherWallets.find((w) => w.id === payWalletId) ?? otherWallets[0] ?? null)
        : null

  function openNew() {
    setEditingGoal(null)
    setGoalModalOpen(true)
  }

  function openEdit(goal) {
    setEditingGoal(goal)
    setGoalModalOpen(true)
  }

  function handlePayModeChange(nextMode) {
    setPayMode(nextMode)
    setCompleteError('')
    if (nextMode === 'savings') {
      setPayWalletId(savingsWallets[0]?.id ?? '')
    } else if (nextMode === 'wallet') {
      setPayWalletId(otherWallets[0]?.id ?? '')
    } else {
      setPayWalletId('')
    }
  }

  function openCompleteModal(goal) {
    setCompleteTarget(goal)
    setCompleteError('')
    if (savingsWallets.length > 0) {
      setPayMode('savings')
      setPayWalletId(savingsWallets[0].id)
    } else if (otherWallets.length > 0) {
      setPayMode('wallet')
      setPayWalletId(otherWallets[0].id)
    } else {
      setPayMode('none')
      setPayWalletId('')
    }
  }

  const isGoalPaymentBlocked =
    Boolean(completeTarget) &&
    (payMode === 'savings' || payMode === 'wallet') &&
    (!selectedPayWallet ||
      selectedPayWallet.balance < (Number(completeTarget.targetAmount) || 0))

  function confirmComplete(e) {
    e.preventDefault()
    if (!completeTarget) return
    const deductWallet = payMode === 'savings' || payMode === 'wallet'
    if (deductWallet) {
      if (!selectedPayWallet) {
        setCompleteError('Pilih dompet yang tersedia terlebih dahulu.')
        return
      }
      if (selectedPayWallet.balance < completeTarget.targetAmount) {
        setCompleteError(
          `Saldo ${selectedPayWallet.name} tidak mencukupi! Kurang ${formatRupiah(completeTarget.targetAmount - selectedPayWallet.balance)}.`,
        )
        return
      }
    }
    onToggleCompleted(completeTarget.id, {
      payMode: deductWallet && selectedPayWallet ? 'wallet' : 'none',
      walletId: deductWallet ? selectedPayWallet?.id ?? null : null,
    })
    setCompleteTarget(null)
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Tabungan & Barang Impian</p>
          <h1 className="page-title">Target & Wishlist</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <IconPlus size={16} />
          Tambah Target
        </button>
      </header>

      <section className="hero-card" style={{ padding: 24 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <div>
            <p className="hero-label">Total Saldo Tabungan (dari Dompet)</p>
            <p className="hero-balance tabular" style={{ fontSize: '2.1rem' }}>
              {formatRupiah(savingsWalletTotal)}
            </p>
            <p className="hero-sub tabular">
              {savingsWallets.length > 0
                ? `Dari ${savingsWallets.length} dompet Tabungan • Target aktif ${formatRupiah(goalsSummary.totalTarget)} (${goalsSummary.activeCount} aktif, ${goalsSummary.completedCount} selesai)`
                : `Belum ada dompet jenis Tabungan — tambahkan di menu Dompet • Target aktif ${formatRupiah(goalsSummary.totalTarget)}`}
            </p>
          </div>
          <span
            className="pill income tabular"
            style={{ fontSize: '0.88rem', padding: '6px 14px' }}
          >
            {savingsVsTargetPct}% tercapai
          </span>
        </div>
        {savingsWallets.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              marginBottom: 12,
            }}
          >
            {savingsWallets.map((sw) => (
              <span key={sw.id} className="pill tabular">
                {sw.name}: {formatRupiah(sw.balance)}
              </span>
            ))}
          </div>
        )}
        <div className="progress-track" style={{ height: 10 }}>
          <div
            className="progress-fill income"
            style={{ width: `${savingsVsTargetPct}%` }}
          />
        </div>
      </section>

      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <div className="segmented">
          <button
            type="button"
            className={filter === 'active' ? 'active' : ''}
            onClick={() => setFilter('active')}
          >
            Aktif ({goalsSummary.activeCount})
          </button>
          <button
            type="button"
            className={filter === 'completed' ? 'active' : ''}
            onClick={() => setFilter('completed')}
          >
            Selesai ({goalsSummary.completedCount})
          </button>
          <button
            type="button"
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            Semua ({goals.length})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <section className="card">
          <div className="empty-state">
            <div className="empty-state-title">
              {filter === 'completed'
                ? 'Belum ada target yang selesai'
                : 'Belum ada target atau wishlist'}
            </div>
            <div className="empty-state-desc">
              Catat barang atau tujuan yang ingin dicapai. Progres otomatis dihitung
              dari saldo dompet jenis <strong>Tabungan</strong>.
            </div>
            {filter !== 'completed' && (
              <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
                <IconPlus size={15} />
                Tambah Target Pertama
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="grid-2">
          {filtered.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(
                    100,
                    Math.max(0, Math.round((savingsWalletTotal / goal.targetAmount) * 100)),
                  )
                : 0
            const remaining = Math.max(0, goal.targetAmount - savingsWalletTotal)
            const reached = remaining === 0 && goal.targetAmount > 0
            const pClass =
              goal.priority === 'Tinggi'
                ? 'high'
                : goal.priority === 'Sedang'
                  ? 'medium'
                  : 'low'

            return (
              <article
                key={goal.id}
                className={`item-card ${goal.completed ? 'purchased' : ''}`}
              >
                <div className="item-card-head">
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      {goal.completed ? (
                        <>
                          <span className="pill income">
                            <IconCheck size={12} />
                            Selesai{' '}
                            {goal.completedDate ? formatDate(goal.completedDate) : ''}
                          </span>
                          <span className="pill">
                            {goal.paidSourceName
                              ? `Dari: ${goal.paidSourceName}`
                              : 'Tanpa potong saldo'}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className={`pill ${pClass}`}>
                            Prioritas {goal.priority}
                          </span>
                          <span className={`pill tabular ${reached ? 'income' : ''}`}>
                            {reached ? 'Dana Cukup' : `${pct}%`}
                          </span>
                          {goal.targetDate && (
                            <span className="pill low">
                              Target {formatDate(goal.targetDate)}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <h3 className={`item-title ${goal.completed ? 'strike' : ''}`}>
                      {goal.name}
                    </h3>
                  </div>
                  <div className="tx-actions">
                    <button
                      type="button"
                      className="btn-icon"
                      aria-label="Edit target"
                      onClick={() => openEdit(goal)}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon danger"
                      aria-label="Hapus target"
                      onClick={() => onDelete(goal.id)}
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="item-price tabular">
                    {formatRupiah(goal.targetAmount)}
                  </div>
                  {!goal.completed && (
                    <p className="field-hint tabular">
                      {reached
                        ? `Saldo tabungan mencukupi (${formatRupiah(savingsWalletTotal)})`
                        : `Saldo tabungan ${formatRupiah(savingsWalletTotal)} • Kurang ${formatRupiah(remaining)}`}
                    </p>
                  )}
                </div>

                {!goal.completed && (
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${reached ? 'income' : ''}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}

                {goal.note && <p className="item-note">{goal.note}</p>}

                <div className="item-footer">
                  {goal.completed ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onToggleCompleted(goal.id)}
                    >
                      Batalkan Status Selesai
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openCompleteModal(goal)}
                    >
                      <IconCheck size={14} />
                      Selesai / Beli
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Target */}
      <Modal
        open={goalModalOpen}
        title={editingGoal ? 'Edit Target' : 'Tambah Target / Wishlist'}
        onClose={() => setGoalModalOpen(false)}
      >
        {goalModalOpen && (
          <GoalForm
            key={editingGoal?.id ?? 'new-goal'}
            initialGoal={editingGoal}
            onClose={() => setGoalModalOpen(false)}
            onSave={(data) => {
              if (editingGoal) onUpdate(editingGoal.id, data)
              else onAdd(data)
              setGoalModalOpen(false)
            }}
          />
        )}
      </Modal>

      {/* Modal Selesai / Beli */}
      <Modal
        open={Boolean(completeTarget)}
        title="Selesaikan Target / Beli Wishlist"
        onClose={() => setCompleteTarget(null)}
      >
        {completeTarget && (
          <form className="form-grid" onSubmit={confirmComplete}>
            <p className="item-note" style={{ color: 'var(--c-100)' }}>
              Tandai <strong>{completeTarget.name}</strong> (
              <span className="tabular">{formatRupiah(completeTarget.targetAmount)}</span>)
              sebagai selesai/terbeli?
            </p>

            <div className="field">
              <span className="field-label">Sumber Pembayaran</span>
              <div className="segmented" style={{ width: '100%' }}>
                <button
                  type="button"
                  style={{ flex: 1, fontSize: '0.8rem' }}
                  className={payMode === 'savings' ? 'active' : ''}
                  onClick={() => handlePayModeChange('savings')}
                >
                  Tabungan
                </button>
                <button
                  type="button"
                  style={{ flex: 1, fontSize: '0.8rem' }}
                  className={payMode === 'wallet' ? 'active' : ''}
                  onClick={() => handlePayModeChange('wallet')}
                >
                  Dari Dompet
                </button>
                <button
                  type="button"
                  style={{ flex: 1, fontSize: '0.8rem' }}
                  className={payMode === 'none' ? 'active' : ''}
                  onClick={() => handlePayModeChange('none')}
                >
                  Tanpa Potong
                </button>
              </div>
            </div>

            {payMode === 'savings' && (
              <div className="field">
                {savingsWallets.length === 0 ? (
                  <p className="field-hint" style={{ color: 'var(--warn)' }}>
                    Belum ada dompet jenis <strong>Tabungan</strong>. Tambahkan dulu di
                    menu <strong>Dompet</strong>, atau pilih <strong>Dari Dompet</strong>.
                  </p>
                ) : (
                  <>
                    <label className="field-label" htmlFor="complete-savings">
                      Pilih Dompet Tabungan
                    </label>
                    <select
                      id="complete-savings"
                      className="select"
                      value={selectedPayWallet?.id ?? ''}
                      onChange={(e) => setPayWalletId(e.target.value)}
                    >
                      {savingsWallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} — Saldo {formatRupiah(w.balance)}
                        </option>
                      ))}
                    </select>
                    {selectedPayWallet && (
                      <span
                        className="field-hint tabular"
                        style={{
                          color:
                            selectedPayWallet.balance < completeTarget.targetAmount
                              ? 'var(--expense)'
                              : 'var(--income)',
                        }}
                      >
                        {selectedPayWallet.balance < completeTarget.targetAmount
                          ? `Saldo ${selectedPayWallet.name} kurang ${formatRupiah(completeTarget.targetAmount - selectedPayWallet.balance)} (saldo akan menjadi minus).`
                          : `Sisa saldo ${selectedPayWallet.name} setelah dibayar: ${formatRupiah(selectedPayWallet.balance - completeTarget.targetAmount)}.`}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}

            {payMode === 'wallet' && (
              <div className="field">
                {otherWallets.length === 0 ? (
                  <p className="field-hint" style={{ color: 'var(--warn)' }}>
                    Belum ada dompet lain selain Tabungan.
                  </p>
                ) : (
                  <>
                    <label className="field-label" htmlFor="complete-wallet">
                      Pilih Dompet / Rekening
                    </label>
                    <select
                      id="complete-wallet"
                      className="select"
                      value={selectedPayWallet?.id ?? ''}
                      onChange={(e) => setPayWalletId(e.target.value)}
                    >
                      {otherWallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} — Saldo {formatRupiah(w.balance)}
                        </option>
                      ))}
                    </select>
                    {selectedPayWallet && (
                      <span
                        className="field-hint tabular"
                        style={{
                          color:
                            selectedPayWallet.balance < completeTarget.targetAmount
                              ? 'var(--expense)'
                              : 'var(--income)',
                        }}
                      >
                        {selectedPayWallet.balance < completeTarget.targetAmount
                          ? `Saldo ${selectedPayWallet.name} kurang ${formatRupiah(completeTarget.targetAmount - selectedPayWallet.balance)} (saldo akan menjadi minus).`
                          : `Sisa saldo ${selectedPayWallet.name} setelah dibayar: ${formatRupiah(selectedPayWallet.balance - completeTarget.targetAmount)}.`}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}

            {payMode === 'none' && (
              <p className="field-hint">
                Hanya mengubah status menjadi selesai tanpa memotong saldo dompet mana pun.
              </p>
            )}

            {isGoalPaymentBlocked && selectedPayWallet && (
              <p className="auth-error tabular" role="alert">
                Saldo <strong>{selectedPayWallet.name}</strong> tidak mencukupi! Saldo
                tersedia {formatRupiah(selectedPayWallet.balance)}, kurang{' '}
                {formatRupiah(completeTarget.targetAmount - selectedPayWallet.balance)}.
              </p>
            )}

            {!isGoalPaymentBlocked && completeError && (
              <p className="auth-error" role="alert">
                {completeError}
              </p>
            )}

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setCompleteTarget(null)}
              >
                Batal
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isGoalPaymentBlocked}
                style={
                  isGoalPaymentBlocked
                    ? { opacity: 0.45, cursor: 'not-allowed' }
                    : undefined
                }
              >
                Konfirmasi Selesai
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

function GoalForm({ initialGoal, onClose, onSave }) {
  const [name, setName] = useState(initialGoal?.name ?? '')
  const [targetAmount, setTargetAmount] = useState(
    initialGoal ? String(initialGoal.targetAmount) : '',
  )
  const [priority, setPriority] = useState(initialGoal?.priority ?? 'Sedang')
  const [targetDate, setTargetDate] = useState(initialGoal?.targetDate ?? '')
  const [note, setNote] = useState(initialGoal?.note ?? '')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nama target atau barang wajib diisi.')
      return
    }
    const targetNum = Number(targetAmount)
    if (!targetNum || targetNum <= 0) {
      setError('Masukkan nominal target / estimasi harga yang valid.')
      return
    }
    onSave({
      name: name.trim(),
      targetAmount: targetNum,
      currentAmount: 0,
      priority,
      targetDate,
      note: note.trim(),
    })
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="goal-name">
          Nama Target / Barang Wishlist
        </label>
        <input
          id="goal-name"
          type="text"
          className="input"
          placeholder="Misal: Dana Darurat, Laptop Baru, Headphone..."
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          autoFocus
        />
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="goal-target">
            Harga / Target (Rp)
          </label>
          <input
            id="goal-target"
            type="number"
            min="1"
            step="any"
            className="input tabular"
            placeholder="1000000"
            value={targetAmount}
            onChange={(e) => {
              setTargetAmount(e.target.value)
              setError('')
            }}
          />
          {Number(targetAmount) > 0 && (
            <span className="field-hint tabular">{formatRupiah(targetAmount)}</span>
          )}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="goal-priority">
            Prioritas
          </label>
          <select
            id="goal-priority"
            className="select"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="Tinggi">Tinggi</option>
            <option value="Sedang">Sedang</option>
            <option value="Rendah">Rendah</option>
          </select>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="goal-date">
          Target Tanggal (opsional)
        </label>
        <input
          id="goal-date"
          type="date"
          className="input"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="goal-note">
          Catatan (opsional)
        </label>
        <textarea
          id="goal-note"
          rows={2}
          className="textarea"
          placeholder="Catatan toko, promo, atau rencana..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {error && (
        <p style={{ color: 'var(--expense)', fontSize: '0.82rem' }}>{error}</p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Batal
        </button>
        <button type="submit" className="btn btn-primary">
          Simpan Target
        </button>
      </div>
    </form>
  )
}
