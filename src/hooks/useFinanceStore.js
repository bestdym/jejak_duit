import { useEffect, useMemo, useState } from 'react'
import { INITIAL_GOALS, INITIAL_TRANSACTIONS, INITIAL_WALLETS } from '../data/initialData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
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

function createEmptyState(prefix = '') {
  const p = prefix ? `${prefix}-` : ''
  return {
    wallets: [
      {
        id: `${p}cash`,
        type: 'cash',
        name: 'Uang Cash',
        subtitle: 'Uang tunai di dompet fisik',
        initialBalance: 0,
      },
      {
        id: `${p}ewallet`,
        type: 'ewallet',
        name: 'Dompet Digital',
        subtitle: 'GoPay, OVO, DANA, ShopeePay',
        initialBalance: 0,
      },
      {
        id: `${p}bank`,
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

function createSampleState(prefix = '') {
  const p = prefix ? `${prefix}-` : ''
  const idMap = {
    cash: `${p}cash`,
    ewallet: `${p}ewallet`,
    bank: `${p}bank`,
  }
  return {
    wallets: INITIAL_WALLETS.map((w) => ({
      ...w,
      id: idMap[w.id] ?? createId('wallet'),
    })),
    transactions: INITIAL_TRANSACTIONS.map((tx) => ({
      ...tx,
      id: prefix ? createId('tx') : tx.id,
      walletId: idMap[tx.walletId] ?? tx.walletId,
    })),
    goals: INITIAL_GOALS.map((g) => ({
      ...g,
      id: prefix ? createId('goal') : g.id,
    })),
  }
}

// --- Supabase Row Mappers ---
const mapWalletFromDb = (r) => ({
  id: r.id,
  type: inferWalletType(r),
  name: r.name,
  subtitle: r.subtitle || '',
  initialBalance: Number(r.initial_balance) || 0,
})

const mapWalletToDb = (w, userId) => ({
  id: w.id,
  user_id: userId,
  type: inferWalletType(w),
  name: w.name,
  subtitle: w.subtitle || '',
  initial_balance: Number(w.initialBalance) || 0,
})

const mapTxFromDb = (r) => ({
  id: r.id,
  transferId: r.transfer_id || undefined,
  type: r.type === 'in' ? 'in' : 'out',
  amount: Number(r.amount) || 0,
  walletId: r.wallet_id,
  category: r.category || 'Lainnya',
  description: r.description || '',
  date: r.date || getTodayISO(),
})

const mapTxToDb = (tx, userId) => ({
  id: tx.id,
  user_id: userId,
  wallet_id: tx.walletId,
  transfer_id: tx.transferId || null,
  type: tx.type === 'in' ? 'in' : 'out',
  amount: Number(tx.amount) || 0,
  category: tx.category || 'Lainnya',
  description: tx.description || '',
  date: tx.date || getTodayISO(),
})

const mapGoalFromDb = (r) => ({
  id: r.id,
  name: r.name,
  targetAmount: Number(r.target_amount) || 0,
  currentAmount: Number(r.current_amount) || 0,
  priority: r.priority || 'Sedang',
  targetDate: r.target_date || '',
  note: r.note || '',
  completed: Boolean(r.completed),
  completedDate: r.completed_date || null,
  paidSourceName: r.paid_source_name || null,
  paidWalletId: r.paid_wallet_id || null,
})

const mapGoalToDb = (g, userId) => ({
  id: g.id,
  user_id: userId,
  name: g.name,
  target_amount: Number(g.targetAmount) || 0,
  current_amount: Number(g.currentAmount) || 0,
  priority: g.priority || 'Sedang',
  target_date: g.targetDate || null,
  note: g.note || '',
  completed: Boolean(g.completed),
  completed_date: g.completedDate || null,
  paid_source_name: g.paidSourceName || null,
  paid_wallet_id: g.paidWalletId || null,
})

// --- Local Fallback Helpers ---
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

function loadLocalState(storageKey) {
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

export function useFinanceStore(user) {
  const username = typeof user === 'string' ? user : user?.username || 'user'
  const userId = typeof user === 'object' ? user?.id || null : null
  const cloudMode = isSupabaseConfigured && Boolean(supabase && userId)
  const storageKey = getUserDataKey(username)

  const [state, setState] = useState(() => {
    if (cloudMode) return { wallets: [], transactions: [], goals: [] }
    return loadLocalState(storageKey) ?? createEmptyState()
  })
  const [loading, setLoading] = useState(cloudMode)
  const [syncError, setSyncError] = useState('')

  // Persist locally when NOT in cloud mode
  useEffect(() => {
    if (cloudMode) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [cloudMode, storageKey, state])

  // Load initial data from Supabase when in cloud mode
  useEffect(() => {
    if (!cloudMode || !supabase || !userId) return
    let cancelled = false

    async function fetchAll() {
      setLoading(true)
      setSyncError('')
      try {
        const [wRes, tRes, gRes] = await Promise.all([
          supabase.from('wallets').select('*').order('created_at', { ascending: true }),
          supabase.from('transactions').select('*').order('date', { ascending: false }),
          supabase.from('goals').select('*').order('created_at', { ascending: false }),
        ])
        if (wRes.error) throw wRes.error
        if (tRes.error) throw tRes.error
        if (gRes.error) throw gRes.error

        if (cancelled) return

        // Brand-new Supabase user: seed 3 empty wallets (or sample data if chosen at signup)
        if ((wRes.data || []).length === 0) {
          const { data: userData } = await supabase.auth.getUser()
          const wantSample = Boolean(userData?.user?.user_metadata?.use_sample_data)
          const prefix = userId.slice(0, 8)
          const seeded = wantSample
            ? createSampleState(prefix)
            : createEmptyState(prefix)

          await supabase.from('wallets').insert(seeded.wallets.map((w) => mapWalletToDb(w, userId)))
          if (seeded.transactions.length > 0) {
            await supabase
              .from('transactions')
              .insert(seeded.transactions.map((tx) => mapTxToDb(tx, userId)))
          }
          if (seeded.goals.length > 0) {
            await supabase.from('goals').insert(seeded.goals.map((g) => mapGoalToDb(g, userId)))
          }

          if (!cancelled) setState(seeded)
        } else {
          setState({
            wallets: (wRes.data || []).map(mapWalletFromDb),
            transactions: (tRes.data || []).map(mapTxFromDb),
            goals: (gRes.data || []).map(mapGoalFromDb),
          })
        }
      } catch (err) {
        if (!cancelled) {
          setSyncError(err?.message || 'Gagal memuat data dari Supabase.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchAll()
    return () => {
      cancelled = true
    }
  }, [cloudMode, userId])

  function runCloud(fn) {
    if (!cloudMode || !supabase || !userId) return
    Promise.resolve(fn()).catch((err) => {
      setSyncError(err?.message || 'Gagal menyimpan perubahan ke Supabase.')
    })
  }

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
    runCloud(() => supabase.from('transactions').insert(mapTxToDb(tx, userId)))
    return tx
  }

  function updateTransaction(id, payload) {
    const existing = state.transactions.find((t) => t.id === id)
    if (!existing) return
    const updated = {
      ...existing,
      type: payload.type === 'in' ? 'in' : 'out',
      amount: Math.max(0, Number(payload.amount) || 0),
      walletId: payload.walletId,
      category: payload.category || 'Lainnya',
      description:
        (payload.description || '').trim() || payload.category || 'Transaksi',
      date: payload.date || getTodayISO(),
    }
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) => (tx.id === id ? updated : tx)),
    }))
    runCloud(() =>
      supabase
        .from('transactions')
        .update(mapTxToDb(updated, userId))
        .eq('id', id),
    )
  }

  function deleteTransaction(id) {
    const target = state.transactions.find((tx) => tx.id === id)
    setState((prev) => {
      if (target?.transferId) {
        return {
          ...prev,
          transactions: prev.transactions.filter(
            (tx) => tx.transferId !== target.transferId,
          ),
        }
      }
      return {
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      }
    })
    runCloud(() =>
      target?.transferId
        ? supabase.from('transactions').delete().eq('transfer_id', target.transferId)
        : supabase.from('transactions').delete().eq('id', id),
    )
  }

  function transferBetweenWallets({
    fromWalletId,
    toWalletId,
    amount,
    description,
    date,
  }) {
    const num = Math.max(0, Number(amount) || 0)
    if (num <= 0 || !fromWalletId || !toWalletId || fromWalletId === toWalletId) {
      return
    }
    const fromWallet = state.wallets.find((w) => w.id === fromWalletId)
    const toWallet = state.wallets.find((w) => w.id === toWalletId)
    if (!fromWallet || !toWallet) return

    const transferId = createId('trf')
    const txDate = date || getTodayISO()
    const note = (description || '').trim()

    const outTx = {
      id: createId('tx'),
      transferId,
      type: 'out',
      amount: num,
      walletId: fromWalletId,
      category: 'Transfer',
      description: note
        ? `Transfer ke ${toWallet.name}: ${note}`
        : `Transfer ke ${toWallet.name}`,
      date: txDate,
    }
    const inTx = {
      id: createId('tx'),
      transferId,
      type: 'in',
      amount: num,
      walletId: toWalletId,
      category: 'Transfer',
      description: note
        ? `Transfer dari ${fromWallet.name}: ${note}`
        : `Transfer dari ${fromWallet.name}`,
      date: txDate,
    }

    setState((prev) => ({
      ...prev,
      transactions: [inTx, outTx, ...prev.transactions],
    }))
    runCloud(() =>
      supabase
        .from('transactions')
        .insert([mapTxToDb(outTx, userId), mapTxToDb(inTx, userId)]),
    )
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
    runCloud(() => supabase.from('wallets').insert(mapWalletToDb(wallet, userId)))
    return wallet
  }

  function updateWallet(walletId, payload) {
    const existing = state.wallets.find((w) => w.id === walletId)
    if (!existing) return
    const updated = {
      ...existing,
      type: payload.type || existing.type || 'bank',
      name: (payload.name ?? existing.name).trim(),
      subtitle: (payload.subtitle ?? existing.subtitle ?? '').trim(),
      initialBalance:
        payload.initialBalance !== undefined
          ? Number(payload.initialBalance) || 0
          : existing.initialBalance,
    }
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => (w.id === walletId ? updated : w)),
    }))
    runCloud(() =>
      supabase.from('wallets').update(mapWalletToDb(updated, userId)).eq('id', walletId),
    )
  }

  function deleteWallet(walletId) {
    if (state.wallets.length <= 1) return
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.filter((w) => w.id !== walletId),
      transactions: prev.transactions.filter((tx) => tx.walletId !== walletId),
    }))
    runCloud(() => supabase.from('wallets').delete().eq('id', walletId))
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
    runCloud(() => supabase.from('goals').insert(mapGoalToDb(item, userId)))
  }

  function updateGoal(id, payload) {
    const existing = state.goals.find((g) => g.id === id)
    if (!existing) return
    const updated = {
      ...existing,
      name: (payload.name || '').trim(),
      targetAmount: Math.max(0, Number(payload.targetAmount) || 0),
      currentAmount: Math.max(0, Number(payload.currentAmount) || 0),
      priority: payload.priority || 'Sedang',
      targetDate: payload.targetDate || '',
      note: (payload.note || '').trim(),
    }
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? updated : g)),
    }))
    runCloud(() => supabase.from('goals').update(mapGoalToDb(updated, userId)).eq('id', id))
  }

  function deleteGoal(id) {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }))
    runCloud(() => supabase.from('goals').delete().eq('id', id))
  }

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

    const updatedGoal = {
      ...target,
      completed: nextCompleted,
      completedDate: nextCompleted ? today : null,
      paidSourceName: nextCompleted && walletObj ? walletObj.name : null,
      paidWalletId: nextCompleted && walletObj ? walletObj.id : null,
    }

    const newTx =
      nextCompleted && walletObj && target.targetAmount > 0
        ? {
            id: createId('tx'),
            type: 'out',
            amount: target.targetAmount,
            walletId: walletObj.id,
            category: 'Target & Wishlist',
            description: `Beli target: ${target.name}`,
            date: today,
          }
        : null

    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? updatedGoal : g)),
      transactions: newTx ? [newTx, ...prev.transactions] : prev.transactions,
    }))

    runCloud(async () => {
      await supabase.from('goals').update(mapGoalToDb(updatedGoal, userId)).eq('id', id)
      if (newTx) {
        await supabase.from('transactions').insert(mapTxToDb(newTx, userId))
      }
    })
  }

  function resetAllData() {
    const prefix = cloudMode && userId ? userId.slice(0, 8) : ''
    const next = createSampleState(prefix)
    setState(next)
    runCloud(async () => {
      await supabase.from('transactions').delete().eq('user_id', userId)
      await supabase.from('goals').delete().eq('user_id', userId)
      await supabase.from('wallets').delete().eq('user_id', userId)
      await supabase.from('wallets').insert(next.wallets.map((w) => mapWalletToDb(w, userId)))
      await supabase
        .from('transactions')
        .insert(next.transactions.map((tx) => mapTxToDb(tx, userId)))
      await supabase.from('goals').insert(next.goals.map((g) => mapGoalToDb(g, userId)))
    })
  }

  return {
    wallets: walletStats,
    transactions: sortedTransactions,
    goals: state.goals,
    totalBalance,
    monthSummary,
    goalsSummary,
    loading,
    syncError,
    cloudMode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    transferBetweenWallets,
    addWallet,
    updateWallet,
    deleteWallet,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleGoalCompleted,
    resetAllData,
  }
}
