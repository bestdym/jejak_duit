import { useEffect, useMemo, useState } from 'react'
import {
  INITIAL_SAVINGS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
  INITIAL_WISHLISTS,
} from '../data/initialData'
import { createId, getCurrentMonthKey, getTodayISO } from '../utils/format'

const STORAGE_KEY = 'jejak-duit-v1'

function inferWalletType(w) {
  if (w.type === 'cash' || w.type === 'ewallet' || w.type === 'bank') return w.type
  if (w.id === 'cash') return 'cash'
  if (w.id === 'ewallet') return 'ewallet'
  return 'bank'
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      !Array.isArray(parsed.wallets) ||
      !Array.isArray(parsed.transactions) ||
      !Array.isArray(parsed.wishlists) ||
      !Array.isArray(parsed.savings)
    ) {
      return null
    }
    return {
      ...parsed,
      wallets: parsed.wallets.map((w) => ({ ...w, type: inferWalletType(w) })),
    }
  } catch {
    return null
  }
}

export function useFinanceStore() {
  const [state, setState] = useState(() => {
    const saved = loadState()
    return (
      saved ?? {
        wallets: INITIAL_WALLETS,
        transactions: INITIAL_TRANSACTIONS,
        wishlists: INITIAL_WISHLISTS,
        savings: INITIAL_SAVINGS,
      }
    )
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [state])

  // Derive live balance per wallet from initialBalance + transactions
  const walletStats = useMemo(() => {
    return state.wallets.map((w) => {
      let totalIn = 0
      let totalOut = 0
      let count = 0
      for (const tx of state.transactions) {
        if (tx.walletId !== w.id) continue
        count += 1
        if (tx.type === 'in') totalIn += Number(tx.amount) || 0
        else totalOut += Number(tx.amount) || 0
      }
      const balance = (Number(w.initialBalance) || 0) + totalIn - totalOut
      return {
        ...w,
        totalIn,
        totalOut,
        count,
        balance,
      }
    })
  }, [state.wallets, state.transactions])

  const totalBalance = useMemo(
    () => walletStats.reduce((sum, w) => sum + w.balance, 0),
    [walletStats],
  )

  const monthSummary = useMemo(() => {
    const monthKey = getCurrentMonthKey()
    let totalIn = 0
    let totalOut = 0
    for (const tx of state.transactions) {
      if ((tx.date || '').startsWith(monthKey)) {
        if (tx.type === 'in') totalIn += Number(tx.amount) || 0
        else totalOut += Number(tx.amount) || 0
      }
    }
    return {
      totalIn,
      totalOut,
      net: totalIn - totalOut,
    }
  }, [state.transactions])

  const savingsSummary = useMemo(() => {
    const totalSaved = state.savings.reduce(
      (sum, s) => sum + (Number(s.currentAmount) || 0),
      0,
    )
    const totalTarget = state.savings.reduce(
      (sum, s) => sum + (Number(s.targetAmount) || 0),
      0,
    )
    const percent =
      totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0
    return { totalSaved, totalTarget, percent }
  }, [state.savings])

  const sortedTransactions = useMemo(() => {
    return [...state.transactions].sort((a, b) => {
      if (a.date !== b.date) return (b.date || '').localeCompare(a.date || '')
      return (b.id || '').localeCompare(a.id || '')
    })
  }, [state.transactions])

  // Transactions CRUD
  function addTransaction(payload) {
    const tx = {
      id: createId('tx'),
      type: payload.type === 'in' ? 'in' : 'out',
      amount: Math.max(0, Number(payload.amount) || 0),
      walletId: payload.walletId,
      category: payload.category || 'Lainnya',
      description: (payload.description || '').trim() || payload.category || 'Transaksi',
      date: payload.date || getTodayISO(),
    }
    setState((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
    }))
    return tx
  }

  function updateTransaction(id, payload) {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              type: payload.type === 'in' ? 'in' : 'out',
              amount: Math.max(0, Number(payload.amount) || 0),
              walletId: payload.walletId,
              category: payload.category || 'Lainnya',
              description:
                (payload.description || '').trim() || payload.category || 'Transaksi',
              date: payload.date || getTodayISO(),
            }
          : tx,
      ),
    }))
  }

  function deleteTransaction(id) {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }))
  }

  // Wallets CRUD
  function addWallet(payload) {
    const wallet = {
      id: createId('wallet'),
      type: payload.type || 'bank',
      name: (payload.name || '').trim(),
      subtitle: (payload.subtitle || '').trim(),
      initialBalance: Number(payload.initialBalance) || 0,
    }
    setState((prev) => ({
      ...prev,
      wallets: [...prev.wallets, wallet],
    }))
    return wallet
  }

  function updateWallet(walletId, payload) {
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId
          ? {
              ...w,
              type: payload.type || w.type || 'bank',
              name: (payload.name ?? w.name).trim(),
              subtitle: (payload.subtitle ?? w.subtitle ?? '').trim(),
              initialBalance:
                payload.initialBalance !== undefined
                  ? Number(payload.initialBalance) || 0
                  : w.initialBalance,
            }
          : w,
      ),
    }))
  }

  function deleteWallet(walletId) {
    setState((prev) => {
      if (prev.wallets.length <= 1) return prev
      return {
        ...prev,
        wallets: prev.wallets.filter((w) => w.id !== walletId),
        transactions: prev.transactions.filter((tx) => tx.walletId !== walletId),
      }
    })
  }

  function updateWalletInitialBalance(walletId, newInitialBalance) {
    updateWallet(walletId, { initialBalance: newInitialBalance })
  }

  // Wishlists CRUD
  function addWishlist(payload) {
    const item = {
      id: createId('wish'),
      name: (payload.name || '').trim(),
      price: Math.max(0, Number(payload.price) || 0),
      priority: payload.priority || 'Sedang',
      note: (payload.note || '').trim(),
      purchased: false,
      purchasedDate: null,
      purchasedWalletId: null,
      purchasedWalletName: null,
    }
    setState((prev) => ({
      ...prev,
      wishlists: [item, ...prev.wishlists],
    }))
  }

  function updateWishlist(id, payload) {
    setState((prev) => ({
      ...prev,
      wishlists: prev.wishlists.map((item) =>
        item.id === id
          ? {
              ...item,
              name: (payload.name || '').trim(),
              price: Math.max(0, Number(payload.price) || 0),
              priority: payload.priority || 'Sedang',
              note: (payload.note || '').trim(),
            }
          : item,
      ),
    }))
  }

  function deleteWishlist(id) {
    setState((prev) => ({
      ...prev,
      wishlists: prev.wishlists.filter((item) => item.id !== id),
    }))
  }

  function toggleWishlistPurchased(id, walletIdForTx = null) {
    const target = state.wishlists.find((w) => w.id === id)
    if (!target) return
    const nextPurchased = !target.purchased
    const today = getTodayISO()
    const walletObj = walletIdForTx
      ? state.wallets.find((w) => w.id === walletIdForTx)
      : null

    setState((prev) => {
      const nextWishlists = prev.wishlists.map((w) =>
        w.id === id
          ? {
              ...w,
              purchased: nextPurchased,
              purchasedDate: nextPurchased ? today : null,
              purchasedWalletId: nextPurchased && walletObj ? walletObj.id : null,
              purchasedWalletName: nextPurchased && walletObj ? walletObj.name : null,
            }
          : w,
      )
      const nextTransactions =
        nextPurchased && walletIdForTx && target.price > 0
          ? [
              {
                id: createId('tx'),
                type: 'out',
                amount: target.price,
                walletId: walletIdForTx,
                category: 'Wishlist',
                description: `Beli wishlist: ${target.name}`,
                date: today,
              },
              ...prev.transactions,
            ]
          : prev.transactions
      return {
        ...prev,
        wishlists: nextWishlists,
        transactions: nextTransactions,
      }
    })
  }

  // Savings CRUD
  function addSaving(payload) {
    const item = {
      id: createId('sav'),
      name: (payload.name || '').trim(),
      targetAmount: Math.max(0, Number(payload.targetAmount) || 0),
      currentAmount: Math.max(0, Number(payload.currentAmount) || 0),
      note: (payload.note || '').trim(),
      targetDate: payload.targetDate || '',
    }
    setState((prev) => ({
      ...prev,
      savings: [item, ...prev.savings],
    }))
  }

  function updateSaving(id, payload) {
    setState((prev) => ({
      ...prev,
      savings: prev.savings.map((s) =>
        s.id === id
          ? {
              ...s,
              name: (payload.name || '').trim(),
              targetAmount: Math.max(0, Number(payload.targetAmount) || 0),
              currentAmount: Math.max(0, Number(payload.currentAmount) || 0),
              note: (payload.note || '').trim(),
              targetDate: payload.targetDate || '',
            }
          : s,
      ),
    }))
  }

  function deleteSaving(id) {
    setState((prev) => ({
      ...prev,
      savings: prev.savings.filter((s) => s.id !== id),
    }))
  }

  function adjustSaving(id, { mode, amount, walletId, recordTransaction }) {
    const num = Math.max(0, Number(amount) || 0)
    if (num <= 0) return
    const target = state.savings.find((s) => s.id === id)
    if (!target) return
    const today = getTodayISO()

    setState((prev) => {
      const nextSavings = prev.savings.map((s) => {
        if (s.id !== id) return s
        const nextVal =
          mode === 'deposit'
            ? (Number(s.currentAmount) || 0) + num
            : Math.max(0, (Number(s.currentAmount) || 0) - num)
        return { ...s, currentAmount: nextVal }
      })

      const nextTransactions =
        recordTransaction && walletId
          ? [
              {
                id: createId('tx'),
                type: mode === 'deposit' ? 'out' : 'in',
                amount: num,
                walletId,
                category: mode === 'deposit' ? 'Setor Tabungan' : 'Tarik Tabungan',
                description:
                  mode === 'deposit'
                    ? `Setor tabungan: ${target.name}`
                    : `Tarik tabungan: ${target.name}`,
                date: today,
              },
              ...prev.transactions,
            ]
          : prev.transactions

      return {
        ...prev,
        savings: nextSavings,
        transactions: nextTransactions,
      }
    })
  }

  function resetAllData() {
    setState({
      wallets: INITIAL_WALLETS,
      transactions: INITIAL_TRANSACTIONS,
      wishlists: INITIAL_WISHLISTS,
      savings: INITIAL_SAVINGS,
    })
  }

  return {
    wallets: walletStats,
    transactions: sortedTransactions,
    wishlists: state.wishlists,
    savings: state.savings,
    totalBalance,
    monthSummary,
    savingsSummary,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addWallet,
    updateWallet,
    deleteWallet,
    updateWalletInitialBalance,
    addWishlist,
    updateWishlist,
    deleteWishlist,
    toggleWishlistPurchased,
    addSaving,
    updateSaving,
    deleteSaving,
    adjustSaving,
    resetAllData,
  }
}
