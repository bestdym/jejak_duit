import { useEffect, useMemo, useState } from 'react'
import { INITIAL_GOALS, INITIAL_TRANSACTIONS, INITIAL_WALLETS } from '../data/initialData'
import { getUserDataKey } from '../utils/auth'
import { createId, getCurrentMonthKey, getTodayISO } from '../utils/format'

function inferWalletType(w) {
  if (
    w.type === 'cash' ||
    w.type === 'ewallet' ||
    w.type === 'bank' ||
    w.type === 'savings'
  ) {
    return w.type
  }
  if (w.id === 'cash') return 'cash'
  if (w.id === 'ewallet') return 'ewallet'
  if (w.id === 'savings') return 'savings'
  return 'bank'
}

function createEmptyState() {
  return {
    wallets: [
      {
        id: 'cash',
        type: 'cash',
        name: 'Uang Cash',
        subtitle: 'Uang tunai di dompet fisik',
        initialBalance: 0,
      },
      {
        id: 'ewallet',
        type: 'ewallet',
        name: 'Dompet Digital',
        subtitle: 'GoPay, OVO, DANA, ShopeePay',
        initialBalance: 0,
      },
      {
        id: 'bank',
        type: 'bank',
        name: 'Rekening Bank',
        subtitle: 'BCA / Mandiri / BRI / Jago',
        initialBalance: 0,
      },
    ],
    transactions: [],
    goals: [],
  }
}

function migrateLegacyGoals(parsed) {
  if (Array.isArray(parsed.goals)) {
    return parsed.goals
  }
  const migrated = []
  if (Array.isArray(parsed.savings)) {
    for (const s of parsed.savings) {
      migrated.push({
        id: s.id || createId('goal'),
        name: s.name || 'Target Tabungan',
        targetAmount: Number(s.targetAmount) || 0,
        currentAmount: Number(s.currentAmount) || 0,
        priority: 'Sedang',
        targetDate: s.targetDate || '',
        note: s.note || '',
        completed: false,
        completedDate: null,
        paidSourceName: null,
        paidWalletId: null,
      })
    }
  }
  if (Array.isArray(parsed.wishlists)) {
    for (const w of parsed.wishlists) {
      migrated.push({
        id: w.id || createId('goal'),
        name: w.name || 'Wishlist',
        targetAmount: Number(w.price) || 0,
        currentAmount: 0,
        priority: w.priority || 'Sedang',
        targetDate: '',
        note: w.note || '',
        completed: Boolean(w.purchased),
        completedDate: w.purchasedDate || null,
        paidSourceName: w.purchasedWalletName || null,
        paidWalletId: w.purchasedWalletId || null,
      })
    }
  }
  return migrated
}

function loadState(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
      return null
    }
    return {
      wallets: parsed.wallets.map((w) => ({ ...w, type: inferWalletType(w) })),
      transactions: parsed.transactions,
      goals: migrateLegacyGoals(parsed),
    }
  } catch {
    return null
  }
}

export function useFinanceStore(username) {
  const storageKey = getUserDataKey(username)

  const [state, setState] = useState(() => {
    const saved = loadState(storageKey)
    return saved ?? createEmptyState()
  })

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [storageKey, state])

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

  const goalsSummary = useMemo(() => {
    const activeGoals = state.goals.filter((g) => !g.completed)
    const completedGoals = state.goals.filter((g) => g.completed)
    const totalSaved = activeGoals.reduce(
      (sum, g) => sum + (Number(g.currentAmount) || 0),
      0,
    )
    const completedSaved = completedGoals.reduce(
      (sum, g) => sum + (Number(g.currentAmount) || 0),
      0,
    )
    const totalTarget = activeGoals.reduce(
      (sum, g) => sum + (Number(g.targetAmount) || 0),
      0,
    )
    const percent =
      totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0
    return {
      activeCount: activeGoals.length,
      completedCount: completedGoals.length,
      totalSaved,
      completedSaved,
      totalTarget,
      percent,
    }
  }, [state.goals])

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

  // Unified Goals (Target & Wishlist) CRUD
  function addGoal(payload) {
    const item = {
      id: createId('goal'),
      name: (payload.name || '').trim(),
      targetAmount: Math.max(0, Number(payload.targetAmount) || 0),
      currentAmount: Math.max(0, Number(payload.currentAmount) || 0),
      priority: payload.priority || 'Sedang',
      targetDate: payload.targetDate || '',
      note: (payload.note || '').trim(),
      completed: false,
      completedDate: null,
      paidSourceName: null,
      paidWalletId: null,
    }
    setState((prev) => ({
      ...prev,
      goals: [item, ...prev.goals],
    }))
  }

  function updateGoal(id, payload) {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id
          ? {
              ...g,
              name: (payload.name || '').trim(),
              targetAmount: Math.max(0, Number(payload.targetAmount) || 0),
              currentAmount: Math.max(0, Number(payload.currentAmount) || 0),
              priority: payload.priority || 'Sedang',
              targetDate: payload.targetDate || '',
              note: (payload.note || '').trim(),
            }
          : g,
      ),
    }))
  }

  function deleteGoal(id) {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }))
  }

  function adjustGoal(id, { mode, amount, walletId, recordTransaction }) {
    const num = Math.max(0, Number(amount) || 0)
    if (num <= 0) return
    const target = state.goals.find((g) => g.id === id)
    if (!target) return
    const today = getTodayISO()

    setState((prev) => {
      const nextGoals = prev.goals.map((g) => {
        if (g.id !== id) return g
        const nextVal =
          mode === 'deposit'
            ? (Number(g.currentAmount) || 0) + num
            : Math.max(0, (Number(g.currentAmount) || 0) - num)
        return { ...g, currentAmount: nextVal }
      })

      const nextTransactions =
        recordTransaction && walletId
          ? [
              {
                id: createId('tx'),
                type: mode === 'deposit' ? 'out' : 'in',
                amount: num,
                walletId,
                category: mode === 'deposit' ? 'Setor Target' : 'Tarik Target',
                description:
                  mode === 'deposit'
                    ? `Setor target: ${target.name}`
                    : `Tarik target: ${target.name}`,
                date: today,
              },
              ...prev.transactions,
            ]
          : prev.transactions

      return {
        ...prev,
        goals: nextGoals,
        transactions: nextTransactions,
      }
    })
  }

  /**
   * Toggle goal completion.
   * payMode:
   * - 'saved': mark done using funds already collected in this target (no wallet tx)
   * - 'wallet': deduct targetAmount from chosen walletId & record transaction
   * - 'none': mark done without deducting any wallet balance
   */
  function toggleGoalCompleted(id, options = {}) {
    const target = state.goals.find((g) => g.id === id)
    if (!target) return
    const nextCompleted = !target.completed
    const today = getTodayISO()
    const payMode = options.payMode || 'none'
    const walletObj =
      payMode === 'wallet' && options.walletId
        ? state.wallets.find((w) => w.id === options.walletId)
        : null

    const surplus =
      payMode === 'saved'
        ? Math.max(0, (Number(target.currentAmount) || 0) - (Number(target.targetAmount) || 0))
        : 0
    const refundWalletObj =
      nextCompleted && options.refundSurplus && surplus > 0 && options.refundWalletId
        ? state.wallets.find((w) => w.id === options.refundWalletId)
        : null

    let sourceName = null
    if (nextCompleted) {
      if (payMode === 'saved') {
        sourceName = refundWalletObj
          ? `Dana terkumpul (sisa ke ${refundWalletObj.name})`
          : 'Dana terkumpul'
      } else if (walletObj) {
        sourceName = walletObj.name
      } else {
        sourceName = null
      }
    }

    setState((prev) => {
      const nextGoals = prev.goals.map((g) =>
        g.id === id
          ? {
              ...g,
              completed: nextCompleted,
              completedDate: nextCompleted ? today : null,
              currentAmount: refundWalletObj ? Number(g.targetAmount) || 0 : g.currentAmount,
              paidSourceName: sourceName,
              paidWalletId: nextCompleted && walletObj ? walletObj.id : null,
            }
          : g,
      )

      const newTxList = []
      if (nextCompleted && walletObj && target.targetAmount > 0) {
        newTxList.push({
          id: createId('tx'),
          type: 'out',
          amount: target.targetAmount,
          walletId: walletObj.id,
          category: 'Target & Wishlist',
          description: `Beli target: ${target.name}`,
          date: today,
        })
      }
      if (refundWalletObj && surplus > 0) {
        newTxList.push({
          id: createId('tx'),
          type: 'in',
          amount: surplus,
          walletId: refundWalletObj.id,
          category: 'Tarik Target',
          description: `Kembalian lebih target: ${target.name}`,
          date: today,
        })
      }

      return {
        ...prev,
        goals: nextGoals,
        transactions: newTxList.length > 0 ? [...newTxList, ...prev.transactions] : prev.transactions,
      }
    })
  }

  function resetAllData() {
    setState({
      wallets: INITIAL_WALLETS,
      transactions: INITIAL_TRANSACTIONS,
      goals: INITIAL_GOALS,
    })
  }

  return {
    wallets: walletStats,
    transactions: sortedTransactions,
    goals: state.goals,
    totalBalance,
    monthSummary,
    goalsSummary,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addWallet,
    updateWallet,
    deleteWallet,
    addGoal,
    updateGoal,
    deleteGoal,
    adjustGoal,
    toggleGoalCompleted,
    resetAllData,
  }
}
