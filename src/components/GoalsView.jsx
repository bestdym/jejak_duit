import { useMemo, useState } from 'react'
import { formatDate, formatRupiah } from '../utils/format'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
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
  onAdjust,
  onToggleCompleted,
}) {
  const [filter, setFilter] = useState('active') // 'active' | 'completed' | 'all'
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [adjustState, setAdjustState] = useState(null) // { goal, mode: 'deposit' | 'withdraw' }
  const [completeTarget, setCompleteTarget] = useState(null)
  const [payMode, setPayMode] = useState('saved') // 'saved' | 'wallet' | 'none'
  const [payWalletId, setPayWalletId] = useState(wallets[0]?.id ?? 'bank')
  const [refundSurplus, setRefundSurplus] = useState(true)
  const [refundWalletId, setRefundWalletId] = useState(wallets[0]?.id ?? 'bank')

  const walletMap = useMemo(
    () => Object.fromEntries(wallets.map((w) => [w.id, w])),
    [wallets],
  )

  const filtered = useMemo(() => {
    if (filter === 'active') return goals.filter((g) => !g.completed)
    if (filter === 'completed') return goals.filter((g) => g.completed)
    return goals
  }, [goals, filter])

  const selectedPayWallet = walletMap[payWalletId] ?? wallets[0]

  function openNew() {
    setEditingGoal(null)
    setGoalModalOpen(true)
  }

  function openEdit(goal) {
    setEditingGoal(goal)
    setGoalModalOpen(true)
  }

  function openCompleteModal(goal) {
    setCompleteTarget(goal)
    setRefundSurplus(true)
    setRefundWalletId(wallets[0]?.id ?? 'bank')
    if (goal.currentAmount >= goal.targetAmount && goal.targetAmount > 0) {
      setPayMode('saved')
    } else if (wallets.length > 0) {
      setPayMode('wallet')
      setPayWalletId(wallets[0].id)
    } else {
      setPayMode('none')
    }
  }

  function confirmComplete(e) {
    e.preventDefault()
    if (!completeTarget) return
    const surplus = Math.max(
      0,
      (Number(completeTarget.currentAmount) || 0) -
        (Number(completeTarget.targetAmount) || 0),
    )
    onToggleCompleted(completeTarget.id, {
      payMode,
      walletId: payMode === 'wallet' ? payWalletId : null,
      refundSurplus: payMode === 'saved' && surplus > 0 && refundSurplus,
      refundWalletId:
        payMode === 'saved' && surplus > 0 && refundSurplus ? refundWalletId : null,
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
            <p className="hero-label">Dana Terkumpul di Target Aktif</p>
            <p className="hero-balance tabular" style={{ fontSize: '2.1rem' }}>
              {formatRupiah(goalsSummary.totalSaved)}
            </p>
            <p className="hero-sub tabular">
              Dari total target {formatRupiah(goalsSummary.totalTarget)} •{' '}
              {goalsSummary.activeCount} aktif, {goalsSummary.completedCount} selesai
              {goalsSummary.completedSaved > 0 &&
                ` • ${formatRupiah(goalsSummary.completedSaved)} sudah terealisasi`}
            </p>
          </div>
          <span
            className="pill income tabular"
            style={{ fontSize: '0.88rem', padding: '6px 14px' }}
          >
            {goalsSummary.percent}% tercapai
          </span>
        </div>
        <div className="progress-track" style={{ height: 10 }}>
          <div
            className="progress-fill income"
            style={{ width: `${goalsSummary.percent}%` }}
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
              Gabungkan semua tujuanmu di sini — baik barang yang ingin dibeli maupun
              target tabungan seperti Dana Darurat atau Liburan.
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
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount)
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
                    {formatRupiah(goal.currentAmount)}
                  </div>
                  <p className="field-hint tabular">
                    Target {formatRupiah(goal.targetAmount)}
                    {!goal.completed && !reached && ` • Kurang ${formatRupiah(remaining)}`}
                  </p>
                </div>

                <div className="progress-track">
                  <div className="progress-fill income" style={{ width: `${pct}%` }} />
                </div>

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
                    <>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setAdjustState({ goal, mode: 'deposit' })}
                        >
                          <IconArrowDownLeft size={14} />
                          Setor
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setAdjustState({ goal, mode: 'withdraw' })}
                          disabled={goal.currentAmount <= 0}
                        >
                          <IconArrowUpRight size={14} />
                          Tarik
                        </button>
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openCompleteModal(goal)}
                      >
                        <IconCheck size={14} />
                        Selesai / Beli
                      </button>
                    </>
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

      {/* Modal Setor / Tarik */}
      <Modal
        open={Boolean(adjustState)}
        title={
          adjustState?.mode === 'deposit'
            ? `Setor Dana — ${adjustState?.goal?.name ?? ''}`
            : `Tarik Dana — ${adjustState?.goal?.name ?? ''}`
        }
        onClose={() => setAdjustState(null)}
      >
        {adjustState && (
          <AdjustGoalForm
            key={`${adjustState.goal.id}-${adjustState.mode}`}
            goal={adjustState.goal}
            mode={adjustState.mode}
            wallets={wallets}
            onClose={() => setAdjustState(null)}
            onSubmit={(payload) => {
              onAdjust(adjustState.goal.id, payload)
              setAdjustState(null)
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
                  style={{ flex: 1, fontSize: '0.78rem' }}
                  className={payMode === 'saved' ? 'active' : ''}
                  onClick={() => setPayMode('saved')}
                >
                  Dana Terkumpul
                </button>
                <button
                  type="button"
                  style={{ flex: 1, fontSize: '0.78rem' }}
                  className={payMode === 'wallet' ? 'active' : ''}
                  onClick={() => setPayMode('wallet')}
                >
                  Dari Dompet
                </button>
                <button
                  type="button"
                  style={{ flex: 1, fontSize: '0.78rem' }}
                  className={payMode === 'none' ? 'active' : ''}
                  onClick={() => setPayMode('none')}
                >
                  Tanpa Potong
                </button>
              </div>
            </div>

            {payMode === 'saved' && (
              <div className="form-grid" style={{ gap: 10 }}>
                <p className="field-hint tabular">
                  Dana yang sudah terkumpul di target ini:{' '}
                  <strong>{formatRupiah(completeTarget.currentAmount)}</strong>. Saldo dompet
                  tidak dipotong lagi agar tidak terhitung ganda.
                </p>
                {completeTarget.currentAmount > completeTarget.targetAmount && (
                  <>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={refundSurplus}
                        onChange={(e) => setRefundSurplus(e.target.checked)}
                      />
                      <span className="tabular">
                        Kembalikan kelebihan{' '}
                        <strong>
                          {formatRupiah(
                            completeTarget.currentAmount - completeTarget.targetAmount,
                          )}
                        </strong>{' '}
                        ke dompet
                      </span>
                    </label>
                    {refundSurplus && (
                      <div className="field">
                        <label className="field-label" htmlFor="refund-wallet">
                          Kembalikan ke Dompet
                        </label>
                        <select
                          id="refund-wallet"
                          className="select"
                          value={refundWalletId}
                          onChange={(e) => setRefundWalletId(e.target.value)}
                        >
                          {wallets.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name} — Saldo {formatRupiah(w.balance)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {payMode === 'wallet' && (
              <div className="field">
                <label className="field-label" htmlFor="complete-wallet">
                  Pilih Dompet / Rekening Pembayaran
                </label>
                <select
                  id="complete-wallet"
                  className="select"
                  value={payWalletId}
                  onChange={(e) => setPayWalletId(e.target.value)}
                >
                  {wallets.map((w) => (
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
                      ? `Saldo ${selectedPayWallet.name} kurang ${formatRupiah(completeTarget.targetAmount - selectedPayWallet.balance)} (akan menjadi minus).`
                      : `Sisa saldo ${selectedPayWallet.name} setelah dibayar: ${formatRupiah(selectedPayWallet.balance - completeTarget.targetAmount)}.`}
                  </span>
                )}
              </div>
            )}

            {payMode === 'none' && (
              <p className="field-hint">
                Hanya mengubah status menjadi selesai tanpa memotong saldo dompet.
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
              <button type="submit" className="btn btn-primary">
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
  const [currentAmount, setCurrentAmount] = useState(
    initialGoal ? String(initialGoal.currentAmount) : '0',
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
      currentAmount: Math.max(0, Number(currentAmount) || 0),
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
          <label className="field-label" htmlFor="goal-current">
            Dana Terkumpul Awal (Rp)
          </label>
          <input
            id="goal-current"
            type="number"
            min="0"
            step="any"
            className="input tabular"
            value={currentAmount}
            onChange={(e) => setCurrentAmount(e.target.value)}
          />
        </div>
      </div>

      <div className="form-row-2">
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
      </div>

      <div className="field">
        <label className="field-label" htmlFor="goal-note">
          Catatan (opsional)
        </label>
        <textarea
          id="goal-note"
          rows={2}
          className="textarea"
          placeholder="Rencana setor atau catatan toko/promo..."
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

function AdjustGoalForm({ goal, mode, wallets, onClose, onSubmit }) {
  const [amount, setAmount] = useState('')
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? 'cash')
  const [recordTransaction, setRecordTransaction] = useState(false)
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const num = Number(amount)
    if (!num || num <= 0) {
      setError('Masukkan nominal yang valid.')
      return
    }
    if (mode === 'withdraw' && num > goal.currentAmount) {
      setError('Nominal tarik melebihi dana terkumpul saat ini.')
      return
    }
    onSubmit({ mode, amount: num, walletId, recordTransaction })
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="adj-amount">
          Nominal {mode === 'deposit' ? 'Setor' : 'Tarik'} (Rp)
        </label>
        <input
          id="adj-amount"
          type="number"
          min="1"
          step="any"
          className="input tabular"
          placeholder="Contoh: 250000"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value)
            setError('')
          }}
          autoFocus
        />
        <span className="field-hint tabular">
          Dana terkumpul saat ini: {formatRupiah(goal.currentAmount)}
        </span>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={recordTransaction}
          onChange={(e) => setRecordTransaction(e.target.checked)}
        />
        <span>
          {mode === 'deposit'
            ? 'Catat sebagai Uang Keluar dari dompet'
            : 'Catat sebagai Uang Masuk ke dompet'}
        </span>
      </label>

      {recordTransaction && (
        <div className="field">
          <label className="field-label" htmlFor="adj-wallet">
            Pilih Dompet
          </label>
          <select
            id="adj-wallet"
            className="select"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({formatRupiah(w.balance)})
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <p style={{ color: 'var(--expense)', fontSize: '0.82rem' }}>{error}</p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Batal
        </button>
        <button type="submit" className="btn btn-primary">
          {mode === 'deposit' ? 'Setor Sekarang' : 'Tarik Sekarang'}
        </button>
      </div>
    </form>
  )
}
