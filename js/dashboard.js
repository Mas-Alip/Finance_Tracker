import { getTransactions } from './storage.js';

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
});

/**
 * Format angka ke Rupiah.
 */
export function formatCurrency(amount) {
  return currencyFormatter.format(amount);
}

/**
 * Hitung nilai total pemasukan, pengeluaran, dan saldo.
 */
function calculateSummary(transactions) {
  const summary = transactions.reduce(
    (acc, transaction) => {
      if (transaction.jenis === 'pemasukan') {
        acc.income += Number(transaction.nominal);
      } else if (transaction.jenis === 'pengeluaran') {
        acc.expense += Number(transaction.nominal);
      }
      return acc;
    },
    { income: 0, expense: 0 }
  );

  return {
    totalIncome: summary.income,
    totalExpense: summary.expense,
    currentBalance: summary.income - summary.expense,
  };
}

/**
 * Perbarui nilai kartu dashboard.
 * Jika transactions tidak diberikan, gunakan semua data dari LocalStorage.
 */
export function updateDashboard(transactions = null) {
  const data = transactions || getTransactions();
  const { totalIncome, totalExpense, currentBalance } = calculateSummary(data);

  document.getElementById('total-income').textContent = formatCurrency(totalIncome);
  document.getElementById('total-expense').textContent = formatCurrency(totalExpense);
  document.getElementById('current-balance').textContent = formatCurrency(currentBalance);
}
