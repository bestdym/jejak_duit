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
  onTransfer,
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
          onTransfer={onTransfer}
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
  onTransfer,
}) {
  const startType = initialTx?.type ?? defaultType
  const startCategories = startType === 'in' ? CATEGORIES_IN : CATEGORIES_OUT
  const startFromId = initialTx?.walletId ?? defaultWalletId ?? wallets[0]?.id ?? 'cash'
  const startToId =
    wallets.find((w) => w.id !== startFromId)?.id ?? wallets[0]?.id ?? ''

  const [type, setType] = useState(startType) // 'in' | 'out' | 'transfer'
  const [amount, setAmount] = useState(initialTx ? String(initialTx.amount) : '')
  const [walletId, setWalletId] = useState(startFromId)
  const [toWalletId, setToWalletId] = useState(startToId)
  const [category, setCategory] = useState(
    initialTx?.category ?? startCategories[0],
  )
  const [description, setDescription] = useState(initialTx?.description ?? '')
  const [date, setDate] = useState(initialTx?.date ?? getTodayISO())
  const [error, setError] = useState('')

  const isTransfer = type === 'transfer'
  const categories = type === 'in' ? CATEGORIES_IN : CATEGORIES_OUT
  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0]
  const targetWallet = wallets.find((w) => w.id === toWalletId) ?? null

  // When editing an existing expense on the same wallet, add back its old amount
  const availableBalance =
    selectedWallet
      ? selectedWallet.balance +
        (initialTx && initialTx.type === 'out' && initialTx.walletId === selectedWallet.id
          ? Number(initialTx.amount) || 0
          : 0)
      : 0

  const numAmount = Number(amount) || 0
  const isInsufficient =
    (type === 'out' || isTransfer) && numAmount > 0 && numAmount > availableBalance
  const isSameWallet = isTransfer && walletId === toWalletId
  const notEnoughWallets = isTransfer && wallets.length < 2

  function handleTypeChange(nextType) {
    setType(nextType)
    setError('')
    if (nextType === 'transfer') {
      if (toWalletId === walletId) {
        const alt = wallets.find((w) => w.id !== walletId)
        if (alt) setToWalletId(alt.id)
      }
      return
    }
    const nextCats = nextType === 'in' ? CATEGORIES_IN : CATEGORIES_OUT
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0])
    }
  }

  function handleFromWalletChange(nextId) {
    setWalletId(nextId)
    setError('')
    if (isTransfer && nextId === toWalletId) {
      const alt = wallets.find((w) => w.id !== nextId)
      if (alt) setToWalletId(alt.id)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (notEnoughWallets) {
      setError('Tambahkan minimal 2 dompet terlebih dahulu untuk melakukan transfer.')
      return
    }
    if (!numAmount || numAmount <= 0) {
      setError('Masukkan nominal uang yang valid (lebih dari 0).')
      return
    }
    if (isSameWallet) {
      setError('Dompet asal dan tujuan tidak boleh sama.')
      return
    }
    if (isInsufficient) {
      setError(
        `Saldo ${selectedWallet?.name ?? 'dompet'} tidak mencukupi! Saldo tersedia ${formatRupiah(availableBalance)}, kurang ${formatRupiah(numAmount - availableBalance)}.`,
      )
      return
    }

    if (isTransfer) {
      onTransfer?.({
        fromWalletId: walletId,
        toWalletId,
        amount: numAmount,
        description: description.trim(),
        date,
      })
      onClose()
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

  const submitBlocked = isInsufficient || isSameWallet || notEnoughWallets

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="field">
        <span className="field-label">Jenis Transaksi</span>
        <div className="segmented" style={{ width: '100%' }}>
          <button
            type="button"
            style={{ flex: 1, fontSize: '0.8rem' }}
            className={type === 'in' ? 'active-in' : ''}
            onClick={() => handleTypeChange('in')}
          >
            Uang Masuk
          </button>
          <button
            type="button"
            style={{ flex: 1, fontSize: '0.8rem' }}
            className={type === 'out' ? 'active-out' : ''}
            onClick={() => handleTypeChange('out')}
          >
            Uang Keluar
          </button>
          {!initialTx && (
            <button
              type="button"
              style={{ flex: 1, fontSize: '0.8rem' }}
              className={type === 'transfer' ? 'active' : ''}
              onClick={() => handleTypeChange('transfer')}
            >
              Transfer
            </button>
          )}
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

      {isTransfer ? (
        <div className="form-row-2">
          <div className="field">
            <label className="field-label" htmlFor="tx-from">
              Dari Dompet
            </label>
            <select
              id="tx-from"
              className="select"
              value={walletId}
              onChange={(e) => handleFromWalletChange(e.target.value)}
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {formatRupiah(w.balance)}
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
            <label className="field-label" htmlFor="tx-to">
              Ke Dompet
            </label>
            <select
              id="tx-to"
              className="select"
              value={toWalletId}
              onChange={(e) => {
                setToWalletId(e.target.value)
                setError('')
              }}
            >
              {wallets
                .filter((w) => w.id !== walletId)
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} — {formatRupiah(w.balance)}
                  </option>
                ))}
            </select>
            {targetWallet && numAmount > 0 && !isInsufficient && (
              <span className="field-hint tabular" style={{ color: 'var(--income)' }}>
                Jadi: {formatRupiah(targetWallet.balance + numAmount)}
              </span>
            )}
          </div>
        </div>
      ) : (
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
      )}

      {isTransfer ? (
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
      ) : (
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
      )}

      <div className="field">
        <label className="field-label" htmlFor="tx-desc">
          {isTransfer ? 'Catatan (opsional)' : 'Keterangan'}
        </label>
        <textarea
          id="tx-desc"
          rows={2}
          className="textarea"
          placeholder={
            isTransfer
              ? 'Misal: Sisihkan untuk tabungan bulan ini, top up e-wallet...'
              : type === 'in'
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

      {notEnoughWallets && (
        <p className="auth-error" role="alert">
          Tambahkan minimal 2 dompet di menu <strong>Dompet</strong> untuk melakukan
          transfer antar dompet.
        </p>
      )}

      {isInsufficient && (
        <p className="auth-error tabular" role="alert">
          Saldo <strong>{selectedWallet?.name}</strong> tidak mencukupi! Saldo tersedia{' '}
          {formatRupiah(availableBalance)}, kurang{' '}
          {formatRupiah(numAmount - availableBalance)}.
        </p>
      )}

      {!isInsufficient && !notEnoughWallets && error && (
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
          disabled={submitBlocked}
          style={submitBlocked ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
        >
          {isTransfer
            ? 'Transfer Sekarang'
            : initialTx
              ? 'Simpan Perubahan'
              : 'Simpan Transaksi'}
        </button>
      </div>
    </form>
  )
}
