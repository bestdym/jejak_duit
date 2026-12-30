function offsetDate(daysAgo) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const WALLET_TYPES = [
  { id: 'cash', label: 'Uang Cash', hint: 'Uang tunai fisik' },
  { id: 'ewallet', label: 'Dompet Digital', hint: 'GoPay, OVO, DANA, ShopeePay, dll.' },
  { id: 'bank', label: 'Rekening Bank', hint: 'BCA, Mandiri, BRI, Jago, dll.' },
]

export const INITIAL_WALLETS = [
  {
    id: 'cash',
    type: 'cash',
    name: 'Uang Cash',
    subtitle: 'Uang tunai di dompet fisik',
    initialBalance: 350000,
  },
  {
    id: 'ewallet',
    type: 'ewallet',
    name: 'Dompet Digital',
    subtitle: 'GoPay, OVO, DANA, ShopeePay',
    initialBalance: 650000,
  },
  {
    id: 'bank',
    type: 'bank',
    name: 'Rekening Bank',
    subtitle: 'BCA / Mandiri / BRI / Jago',
    initialBalance: 4200000,
  },
]

export const CATEGORIES_IN = [
  'Gaji',
  'Bonus',
  'Freelance',
  'Uang Saku',
  'Hadiah',
  'Tarik Tabungan',
  'Lainnya',
]

export const CATEGORIES_OUT = [
  'Makan & Minum',
  'Transportasi',
  'Belanja',
  'Tagihan & Langganan',
  'Kesehatan',
  'Hiburan',
  'Setor Tabungan',
  'Wishlist',
  'Lainnya',
]

export const INITIAL_TRANSACTIONS = [
  {
    id: 'tx-1',
    type: 'in',
    amount: 5500000,
    walletId: 'bank',
    category: 'Gaji',
    description: 'Gaji bulanan',
    date: offsetDate(5),
  },
  {
    id: 'tx-2',
    type: 'out',
    amount: 65000,
    walletId: 'ewallet',
    category: 'Makan & Minum',
    description: 'Makan siang & kopi bareng teman',
    date: offsetDate(3),
  },
  {
    id: 'tx-3',
    type: 'out',
    amount: 500000,
    walletId: 'bank',
    category: 'Setor Tabungan',
    description: 'Setor ke Dana Darurat',
    date: offsetDate(2),
  },
  {
    id: 'tx-4',
    type: 'out',
    amount: 45000,
    walletId: 'cash',
    category: 'Transportasi',
    description: 'Isi bensin & parkir',
    date: offsetDate(1),
  },
  {
    id: 'tx-5',
    type: 'in',
    amount: 450000,
    walletId: 'ewallet',
    category: 'Freelance',
    description: 'Fee desain landing page',
    date: offsetDate(0),
  },
]

export const INITIAL_WISHLISTS = [
  {
    id: 'wish-1',
    name: 'Headphone Wireless',
    price: 850000,
    priority: 'Tinggi',
    note: 'Untuk kerja fokus dan meeting online',
    purchased: false,
    purchasedDate: null,
  },
  {
    id: 'wish-2',
    name: 'Sepatu Lari',
    price: 650000,
    priority: 'Sedang',
    note: 'Cari saat promo tanggal kembar',
    purchased: false,
    purchasedDate: null,
  },
  {
    id: 'wish-3',
    name: 'Keyboard Mechanical 75%',
    price: 520000,
    priority: 'Rendah',
    note: 'Switch tactile silent',
    purchased: false,
    purchasedDate: null,
  },
]

export const INITIAL_SAVINGS = [
  {
    id: 'sav-1',
    name: 'Dana Darurat',
    targetAmount: 10000000,
    currentAmount: 3500000,
    note: 'Target 6 bulan kebutuhan pokok',
    targetDate: '2027-06-30',
  },
  {
    id: 'sav-2',
    name: 'Liburan Akhir Tahun',
    targetAmount: 5000000,
    currentAmount: 1750000,
    note: 'Tiket & penginapan',
    targetDate: '2027-12-01',
  },
  {
    id: 'sav-3',
    name: 'Upgrade Laptop',
    targetAmount: 14000000,
    currentAmount: 2400000,
    note: 'Untuk produktivitas dan coding',
    targetDate: '2028-03-01',
  },
]
