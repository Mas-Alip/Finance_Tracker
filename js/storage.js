const STORAGE_KEY = 'finance_tracker_transactions';

/**
 * Ambil daftar transaksi dari LocalStorage.
 * Jika tidak ada data, kembalikan array kosong.
 */
export function getTransactions() {
  const storedData = localStorage.getItem(STORAGE_KEY);
  if (!storedData) {
    return [];
  }

  try {
    const transactions = JSON.parse(storedData);
    return Array.isArray(transactions) ? transactions : [];
  } catch (error) {
    console.error('Gagal memuat data transaksi:', error);
    return [];
  }
}

/**
 * Simpan daftar transaksi ke LocalStorage.
 */
export function saveTransactions(transactions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

/**
 * Hapus transaksi berdasarkan id.
 */
export function deleteTransaction(id) {
  const transactions = getTransactions();
  const filtered = transactions.filter((item) => item.id !== id);
  saveTransactions(filtered);
  return filtered;
}
