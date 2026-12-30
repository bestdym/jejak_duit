import { useState } from 'react'
import { CATEGORIES_IN, CATEGORIES_OUT } from '../data/initialData'
import { formatRupiah, getTodayISO } from '../utils/format'
import { Modal } from './Modal'

export function TransactionModal({
  open,
  wallets,
  initialTx = null,
  defaultType = 'out',
  defaultWalletId = null,
  onClose,
  onSave,
}) {
  return (
    <Modal
      open={open}
      title={initialTx ? 'Edit Transaksi' : 'Catat Transaksi'}
      onClose={onClose}
    >
      {open && (
        <TransactionForm
          key={initialTx ? initialTx.id : `new-${defaultType}-${defaultWalletId ?? 'auto'}`}
          wallets={wallets}
          initialTx={initialTx}
          defaultType={defaultType}
          defaultWalletId={defaultWalletId}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </Modal>
  )
}

function TransactionForm({
  wallets,
  initialTx,
  defaultType,
  defaultWalletId,
  onClose,
  onSave,
}) {
  const startType = initialTx?.type ?? defaultType
  const startCategories = startType === 'in' ? CATEGORIES_IN : CATEGORIES_OUT

  const [type, setType] = useState(startType)
  const [amount, setAmount] = useState(initialTx ? String(initialTx.amount) : '')
  const [walletId, setWalletId] = useState(
    initialTx?.walletId ?? defaultWalletId ?? wallets[0]?.id ?? 'cash',
  )
  const [category, setCategory] = useState(
    initialTx?.category ?? startCategories[0],
  )
  const [description, setDescription] = useState(initialTx?.description ?? '')
  const [date, setDate] = useState(initialTx?.date ?? getTodayISO())
  const [error, setError] = useState('')

  const categories = type === 'in' ? CATEGORIES_IN : CATEGORIES_OUT
  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0]

  // When editing an existing expense on the same wallet, add back its old amount
  const availableBalance =
    selectedWallet
      ? selectedWallet.balance +
        (initialTx && initialTx.type === 'out' && initialTx.walletId === selectedWallet.id
          ? Number(initialTx.amount) || 0
          : 0)
      : 0

  const numAmount = Number(amount) || 0
  const isInsufficient = type === 'out' && numAmount > 0 && numAmount > availableBalance

  function handleTypeChange(nextType) {
    setType(nextType)
    setError('')
    const nextCats = nextType === 'in' ? CATEGORIES_IN : CATEGORIES_OUT
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0])
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!numAmount || numAmount <= 0) {
      setError('Masukkan nominal uang yang valid (lebih dari 0).')
      return
    }
    if (isInsufficient) {
      setError(
        `Saldo ${selectedWallet?.name ?? 'dompet'} tidak mencukupi! Saldo tersedia ${formatRupiah(availableBalance)}, kurang ${formatRupiah(numAmount - availableBalance)}.`,
      )
      return
    }
    if (!description.trim()) {
      setError('Tuliskan keterangan singkat transaksi.')
      return
    }
    onSave({
      type,
      amount: numAmount,
      walletId,
      category,
      description: description.trim(),
      date,
    })
    onClose()
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="field">
        <span className="field-label">Jenis Transaksi</span>
        <div className="segmented" style={{ width: '100%' }}>
          <button
            type="button"
            style={{ flex: 1 }}
            className={type === 'in' ? 'active-in' : ''}
            onClick={() => handleTypeChange('in')}
          >
            Uang Masuk
          </button>
          <button
            type="button"
            style={{ flex: 1 }}
            className={type === 'out' ? 'active-out' : ''}
            onClick={() => handleTypeChange('out')}
          >
            Uang Keluar
          </button>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="tx-amount">
          Nominal (Rp)
        </label>
        <input
          id="tx-amount"
          type="number"
          min="1"
          step="any"
          className="input tabular"
          placeholder="Contoh: 50000"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value)
            setError('')
          }}
          autoFocus
        />
        {Number(amount) > 0 && (
          <span className="field-hint tabular">{formatRupiah(amount)}</span>
        )}
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="tx-wallet">
            Sumber / Dompet
          </label>
          <select
            id="tx-wallet"
            className="select"
            value={walletId}
            onChange={(e) => {
              setWalletId(e.target.value)
              setError('')
            }}
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} — Saldo {formatRupiah(w.balance)}
              </option>
            ))}
          </select>
          {selectedWallet && (
            <span className="field-hint tabular">
              Tersedia: {formatRupiah(availableBalance)}
            </span>
          )}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="tx-date">
            Tanggal
          </label>
          <input
            id="tx-date"
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="tx-category">
          Kategori
        </label>
        <select
          id="tx-category"
          className="select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="tx-desc">
          Keterangan
        </label>
        <textarea
          id="tx-desc"
          rows={2}
          className="textarea"
          placeholder={
            type === 'in'
              ? 'Misal: Gaji bulanan, bonus proyek, transfer dari teman...'
              : 'Misal: Makan siang, bayar listrik, isi e-wallet...'
          }
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            setError('')
          }}
        />
      </div>

      {isInsufficient && (
        <p className="auth-error tabular" role="alert">
          Saldo <strong>{selectedWallet?.name}</strong> tidak mencukupi! Saldo tersedia{' '}
          {formatRupiah(availableBalance)}, kurang{' '}
          {formatRupiah(numAmount - availableBalance)}.
        </p>
      )}

      {!isInsufficient && error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Batal
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isInsufficient}
          style={isInsufficient ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
        >
          {initialTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
        </button>
      </div>
    </form>
  )
}
