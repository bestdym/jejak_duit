import { useState } from 'react'
import { formatDate, formatRupiah } from '../utils/format'
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconEdit,
  IconPlus,
  IconTrash,
} from './Icons'
import { Modal } from './Modal'

export function SavingsView({
  savings,
  wallets,
  savingsSummary,
  onAdd,
  onUpdate,
  onDelete,
  onAdjust,
}) {
  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [adjustState, setAdjustState] = useState(null) // { goal, mode: 'deposit' | 'withdraw' }

  function openNew() {
    setEditingGoal(null)
    setGoalModalOpen(true)
  }

  function openEdit(goal) {
    setEditingGoal(goal)
    setGoalModalOpen(true)
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Target & Dana Tersimpan</p>
          <h1 className="page-title">Tabungan</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <IconPlus size={16} />
          Tambah Target Tabungan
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
            <p className="hero-label">Total Tabungan Terkumpul</p>
            <p className="hero-balance tabular" style={{ fontSize: '2.1rem' }}>
              {formatRupiah(savingsSummary.totalSaved)}
            </p>
            <p className="hero-sub tabular">
              Dari total target {formatRupiah(savingsSummary.totalTarget)}
            </p>
          </div>
          <span className="pill income tabular" style={{ fontSize: '0.88rem', padding: '6px 14px' }}>
            {savingsSummary.percent}% tercapai
          </span>
        </div>
        <div className="progress-track" style={{ height: 10 }}>
          <div
            className="progress-fill income"
            style={{ width: `${savingsSummary.percent}%` }}
          />
        </div>
      </section>

      {savings.length === 0 ? (
        <section className="card">
          <div className="empty-state">
            <div className="empty-state-title">Belum ada target tabungan</div>
            <div className="empty-state-desc">
              Buat celengan digital seperti Dana Darurat, Liburan, atau beli gadget.
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
              <IconPlus size={15} />
              Buat Target Pertama
            </button>
          </div>
        </section>
      ) : (
        <div className="grid-2">
          {savings.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount)
            const reached = remaining === 0 && goal.targetAmount > 0

            return (
              <article key={goal.id} className="item-card">
                <div className="item-card-head">
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className={`pill tabular ${reached ? 'income' : ''}`}>
                        {reached ? 'Target Tercapai' : `${pct}%`}
                      </span>
                      {goal.targetDate && (
                        <span className="pill low">
                          Target {formatDate(goal.targetDate)}
                        </span>
                      )}
                    </div>
                    <h3 className="item-title">{goal.name}</h3>
                  </div>
                  <div className="tx-actions">
                    <button
                      type="button"
                      className="btn-icon"
                      aria-label="Edit tabungan"
                      onClick={() => openEdit(goal)}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon danger"
                      aria-label="Hapus tabungan"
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
                    {!reached && ` • Kurang ${formatRupiah(remaining)}`}
                  </p>
                </div>

                <div className="progress-track">
                  <div className="progress-fill income" style={{ width: `${pct}%` }} />
                </div>

                {goal.note && <p className="item-note">{goal.note}</p>}

                <div className="item-footer">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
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
              </article>
            )
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Goal */}
      <Modal
        open={goalModalOpen}
        title={editingGoal ? 'Edit Target Tabungan' : 'Target Tabungan Baru'}
        onClose={() => setGoalModalOpen(false)}
      >
        {goalModalOpen && (
          <SavingGoalForm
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
            ? `Setor Tabungan — ${adjustState?.goal?.name ?? ''}`
            : `Tarik Tabungan — ${adjustState?.goal?.name ?? ''}`
        }
        onClose={() => setAdjustState(null)}
      >
        {adjustState && (
          <AdjustSavingForm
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
    </div>
  )
}

function SavingGoalForm({ initialGoal, onClose, onSave }) {
  const [name, setName] = useState(initialGoal?.name ?? '')
  const [targetAmount, setTargetAmount] = useState(
    initialGoal ? String(initialGoal.targetAmount) : '',
  )
  const [currentAmount, setCurrentAmount] = useState(
    initialGoal ? String(initialGoal.currentAmount) : '0',
  )
  const [targetDate, setTargetDate] = useState(initialGoal?.targetDate ?? '')
  const [note, setNote] = useState(initialGoal?.note ?? '')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nama tabungan wajib diisi.')
      return
    }
    const targetNum = Number(targetAmount)
    if (!targetNum || targetNum <= 0) {
      setError('Masukkan nominal target yang valid.')
      return
    }
    onSave({
      name: name.trim(),
      targetAmount: targetNum,
      currentAmount: Math.max(0, Number(currentAmount) || 0),
      targetDate,
      note: note.trim(),
    })
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="sav-name">
          Nama Target Tabungan
        </label>
        <input
          id="sav-name"
          type="text"
          className="input"
          placeholder="Misal: Dana Darurat, Beli Motor, Liburan..."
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
          <label className="field-label" htmlFor="sav-target">
            Nominal Target (Rp)
          </label>
          <input
            id="sav-target"
            type="number"
            min="1"
            step="any"
            className="input tabular"
            value={targetAmount}
            onChange={(e) => {
              setTargetAmount(e.target.value)
              setError('')
            }}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="sav-current">
            Sudah Terkumpul (Rp)
          </label>
          <input
            id="sav-current"
            type="number"
            min="0"
            step="any"
            className="input tabular"
            value={currentAmount}
            onChange={(e) => setCurrentAmount(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="sav-date">
          Target Tanggal (opsional)
        </label>
        <input
          id="sav-date"
          type="date"
          className="input"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="sav-note">
          Catatan (opsional)
        </label>
        <textarea
          id="sav-note"
          rows={2}
          className="textarea"
          placeholder="Rencana setor mingguan/bulanan..."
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

function AdjustSavingForm({ goal, mode, wallets, onClose, onSubmit }) {
  const [amount, setAmount] = useState('')
  const [walletId, setWalletId] = useState(wallets[2]?.id ?? wallets[0]?.id ?? 'bank')
  const [recordTransaction, setRecordTransaction] = useState(true)
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const num = Number(amount)
    if (!num || num <= 0) {
      setError('Masukkan nominal yang valid.')
      return
    }
    if (mode === 'withdraw' && num > goal.currentAmount) {
      setError('Nominal tarik melebihi saldo tabungan saat ini.')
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
          Saldo tabungan saat ini: {formatRupiah(goal.currentAmount)}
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
