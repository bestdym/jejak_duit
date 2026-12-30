import { useMemo, useState } from 'react'
import { formatDate, formatRupiah } from '../utils/format'
import {
  IconCheck,
  IconEdit,
  IconPlus,
  IconShoppingBag,
  IconTrash,
} from './Icons'
import { Modal } from './Modal'

export function WishlistView({
  wishlists,
  wallets,
  totalBalance,
  onAdd,
  onUpdate,
  onDelete,
  onTogglePurchased,
}) {
  const [filter, setFilter] = useState('pending')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [buyTarget, setBuyTarget] = useState(null)
  const [buyWalletId, setBuyWalletId] = useState(wallets[0]?.id ?? 'bank')
  const [recordBuyTx, setRecordBuyTx] = useState(true)

  const filtered = useMemo(() => {
    if (filter === 'pending') return wishlists.filter((w) => !w.purchased)
    if (filter === 'purchased') return wishlists.filter((w) => w.purchased)
    return wishlists
  }, [wishlists, filter])

  const pendingTotal = useMemo(
    () =>
      wishlists
        .filter((w) => !w.purchased)
        .reduce((sum, w) => sum + (Number(w.price) || 0), 0),
    [wishlists],
  )
  const purchasedCount = useMemo(
    () => wishlists.filter((w) => w.purchased).length,
    [wishlists],
  )

  const walletMap = useMemo(
    () => Object.fromEntries(wallets.map((w) => [w.id, w])),
    [wallets],
  )

  const selectedBuyWallet = walletMap[buyWalletId] ?? wallets[0]

  function openNew() {
    setEditingItem(null)
    setModalOpen(true)
  }

  function openEdit(item) {
    setEditingItem(item)
    setModalOpen(true)
  }

  function openBuyModal(item) {
    setBuyTarget(item)
    setBuyWalletId(wallets[0]?.id ?? 'bank')
    setRecordBuyTx(true)
  }

  function confirmBuy(e) {
    e.preventDefault()
    if (!buyTarget) return
    onTogglePurchased(buyTarget.id, recordBuyTx ? buyWalletId : null)
    setBuyTarget(null)
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Daftar Barang Impian</p>
          <h1 className="page-title">Wishlist</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <IconPlus size={16} />
          Tambah Wishlist
        </button>
      </header>

      <div className="summary-strip">
        <div className="summary-chip">
          <div className="summary-chip-label">Total Estimasi Belum Dibeli</div>
          <div className="summary-chip-val tabular">{formatRupiah(pendingTotal)}</div>
        </div>
        <div className="summary-chip">
          <div className="summary-chip-label">Total Saldo Tersedia</div>
          <div className="summary-chip-val in tabular">
            {formatRupiah(totalBalance)}
          </div>
        </div>
        <div className="summary-chip">
          <div className="summary-chip-label">Sudah Terbeli</div>
          <div className="summary-chip-val tabular">{purchasedCount} item</div>
        </div>
      </div>

      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <div className="segmented">
          <button
            type="button"
            className={filter === 'pending' ? 'active' : ''}
            onClick={() => setFilter('pending')}
          >
            Belum Dibeli
          </button>
          <button
            type="button"
            className={filter === 'purchased' ? 'active' : ''}
            onClick={() => setFilter('purchased')}
          >
            Sudah Dibeli
          </button>
          <button
            type="button"
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            Semua
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <section className="card">
          <div className="empty-state">
            <div className="empty-state-title">Daftar wishlist masih kosong</div>
            <div className="empty-state-desc">
              Catat barang yang ingin dibeli beserta estimasi harga dan prioritasnya.
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={openNew}>
              <IconPlus size={15} />
              Tambah Wishlist
            </button>
          </div>
        </section>
      ) : (
        <div className="grid-2">
          {filtered.map((item) => {
            const pClass =
              item.priority === 'Tinggi'
                ? 'high'
                : item.priority === 'Sedang'
                  ? 'medium'
                  : 'low'
            const affordPct =
              item.price > 0
                ? Math.max(0, Math.min(100, Math.round((totalBalance / item.price) * 100)))
                : 100
            const shortfall = Math.max(0, item.price - totalBalance)

            return (
              <article
                key={item.id}
                className={`item-card ${item.purchased ? 'purchased' : ''}`}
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
                      <span className={`pill ${pClass}`}>
                        Prioritas {item.priority}
                      </span>
                      {item.purchased && (
                        <>
                          <span className="pill income">
                            <IconCheck size={12} />
                            Terbeli {item.purchasedDate ? formatDate(item.purchasedDate) : ''}
                          </span>
                          <span className="pill">
                            {item.purchasedWalletName ||
                            walletMap[item.purchasedWalletId]?.name
                              ? `Dari: ${walletMap[item.purchasedWalletId]?.name ?? item.purchasedWalletName}`
                              : 'Tanpa potong saldo'}
                          </span>
                        </>
                      )}
                    </div>
                    <h3
                      className={`item-title ${item.purchased ? 'strike' : ''}`}
                    >
                      {item.name}
                    </h3>
                  </div>
                  <div className="tx-actions">
                    <button
                      type="button"
                      className="btn-icon"
                      aria-label="Edit wishlist"
                      onClick={() => openEdit(item)}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon danger"
                      aria-label="Hapus wishlist"
                      onClick={() => onDelete(item.id)}
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>

                <div className="item-price tabular">{formatRupiah(item.price)}</div>
                {item.note && <p className="item-note">{item.note}</p>}

                {!item.purchased && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.75rem',
                        color: 'var(--c-300)',
                      }}
                    >
                      <span>
                        {shortfall === 0
                          ? 'Saldo saat ini mencukupi'
                          : `Kurang ${formatRupiah(shortfall)}`}
                      </span>
                      <span className="tabular">{affordPct}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${shortfall === 0 ? 'income' : ''}`}
                        style={{ width: `${affordPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="item-footer">
                  {item.purchased ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onTogglePurchased(item.id)}
                    >
                      Batalkan Status Dibeli
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openBuyModal(item)}
                    >
                      <IconShoppingBag size={14} />
                      Tandai Sudah Dibeli
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Modal Tambah/Edit Wishlist */}
      <Modal
        open={modalOpen}
        title={editingItem ? 'Edit Wishlist' : 'Tambah Wishlist'}
        onClose={() => setModalOpen(false)}
      >
        {modalOpen && (
          <WishlistForm
            key={editingItem?.id ?? 'new-wish'}
            initialItem={editingItem}
            onClose={() => setModalOpen(false)}
            onSave={(data) => {
              if (editingItem) onUpdate(editingItem.id, data)
              else onAdd(data)
              setModalOpen(false)
            }}
          />
        )}
      </Modal>

      {/* Modal Konfirmasi Beli */}
      <Modal
        open={Boolean(buyTarget)}
        title="Beli Wishlist"
        onClose={() => setBuyTarget(null)}
      >
        {buyTarget && (
          <form className="form-grid" onSubmit={confirmBuy}>
            <p className="item-note" style={{ color: 'var(--c-100)' }}>
              Tandai <strong>{buyTarget.name}</strong> (
              <span className="tabular">{formatRupiah(buyTarget.price)}</span>)
              sebagai sudah dibeli?
            </p>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={recordBuyTx}
                onChange={(e) => setRecordBuyTx(e.target.checked)}
              />
              <span>Sekaligus catat sebagai transaksi Uang Keluar</span>
            </label>

            {recordBuyTx && (
              <div className="field">
                <label className="field-label" htmlFor="buy-wallet">
                  Pilih Dompet / Rekening Pembayaran
                </label>
                <select
                  id="buy-wallet"
                  className="select"
                  value={buyWalletId}
                  onChange={(e) => setBuyWalletId(e.target.value)}
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} — Saldo {formatRupiah(w.balance)}
                    </option>
                  ))}
                </select>
                {selectedBuyWallet && (
                  <span
                    className="field-hint tabular"
                    style={{
                      color:
                        selectedBuyWallet.balance < buyTarget.price
                          ? 'var(--expense)'
                          : 'var(--income)',
                    }}
                  >
                    {selectedBuyWallet.balance < buyTarget.price
                      ? `Saldo ${selectedBuyWallet.name} kurang ${formatRupiah(buyTarget.price - selectedBuyWallet.balance)} (saldo akan menjadi minus).`
                      : `Sisa saldo ${selectedBuyWallet.name} setelah beli: ${formatRupiah(selectedBuyWallet.balance - buyTarget.price)}.`}
                  </span>
                )}
              </div>
            )}

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setBuyTarget(null)}
              >
                Batal
              </button>
              <button type="submit" className="btn btn-primary">
                Konfirmasi Beli
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

function WishlistForm({ initialItem, onClose, onSave }) {
  const [name, setName] = useState(initialItem?.name ?? '')
  const [price, setPrice] = useState(initialItem ? String(initialItem.price) : '')
  const [priority, setPriority] = useState(initialItem?.priority ?? 'Sedang')
  const [note, setNote] = useState(initialItem?.note ?? '')
  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nama barang wajib diisi.')
      return
    }
    const numPrice = Number(price)
    if (!numPrice || numPrice <= 0) {
      setError('Masukkan estimasi harga yang valid.')
      return
    }
    onSave({ name: name.trim(), price: numPrice, priority, note: note.trim() })
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="wish-name">
          Nama Barang
        </label>
        <input
          id="wish-name"
          type="text"
          className="input"
          placeholder="Misal: Headphone wireless, sepatu lari..."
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
          <label className="field-label" htmlFor="wish-price">
            Estimasi Harga (Rp)
          </label>
          <input
            id="wish-price"
            type="number"
            min="1"
            step="any"
            className="input tabular"
            placeholder="500000"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value)
              setError('')
            }}
          />
          {Number(price) > 0 && (
            <span className="field-hint tabular">{formatRupiah(price)}</span>
          )}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="wish-priority">
            Prioritas
          </label>
          <select
            id="wish-priority"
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
        <label className="field-label" htmlFor="wish-note">
          Catatan (opsional)
        </label>
        <textarea
          id="wish-note"
          rows={2}
          className="textarea"
          placeholder="Alasan beli, toko, atau catatan promo..."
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
          Simpan
        </button>
      </div>
    </form>
  )
}
