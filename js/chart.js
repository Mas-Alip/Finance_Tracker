import { getTransactions } from './storage.js';

let incomeExpenseChart = null;
let expenseDistributionChart = null;

const monthFormatter = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
});

/**
 * Ambil semua transaksi dari LocalStorage dan urutkan berdasarkan bulan.
 */
function getMonthlySummary(transactions) {
  const summary = transactions.reduce((acc, transaction) => {
    const monthKey = transaction.tanggal.slice(0, 7);
    if (!acc[monthKey]) {
      acc[monthKey] = { income: 0, expense: 0 };
    }
    if (transaction.jenis === 'pemasukan') {
      acc[monthKey].income += Number(transaction.nominal);
    } else if (transaction.jenis === 'pengeluaran') {
      acc[monthKey].expense += Number(transaction.nominal);
    }
    return acc;
  }, {});

  return Object.keys(summary)
    .sort()
    .map((monthKey) => ({
      month: monthFormatter.format(new Date(`${monthKey}-01`)),
      income: summary[monthKey].income,
      expense: summary[monthKey].expense,
    }));
}

/**
 * Ambil distribusi pengeluaran berdasarkan kategori.
 */
function getExpenseDistribution(transactions) {
  const distribution = transactions.reduce((acc, transaction) => {
    if (transaction.jenis !== 'pengeluaran') {
      return acc;
    }

    const category = transaction.kategori.trim().toLowerCase();
    if (!category) {
      return acc;
    }

    acc[category] = (acc[category] || 0) + Number(transaction.nominal);
    return acc;
  }, {});

  return Object.entries(distribution).map(([category, amount]) => ({
    category,
    amount,
  }));
}

/**
 * Siapkan dataset untuk chart pemasukan vs pengeluaran.
 */
function buildIncomeExpenseData(transactions) {
  const monthlySummary = getMonthlySummary(transactions);
  return {
    labels: monthlySummary.map((item) => item.month),
    incomeData: monthlySummary.map((item) => item.income),
    expenseData: monthlySummary.map((item) => item.expense),
  };
}

/**
 * Siapkan dataset untuk chart distribusi pengeluaran.
 */
function buildExpenseDistributionData(transactions) {
  const distribution = getExpenseDistribution(transactions);
  return {
    labels: distribution.map((item) => item.category),
    values: distribution.map((item) => item.amount),
  };
}

/**
 * Destroy chart yang sudah ada jika ada.
 */
function destroyChart(chart) {
  if (chart) {
    chart.destroy();
  }
}

/**
 * Buat chart pemasukan vs pengeluaran.
 */
function createIncomeExpenseChart(context, transactions) {
  const { labels, incomeData, expenseData } = buildIncomeExpenseData(transactions);

  return new Chart(context, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Pemasukan',
          data: incomeData,
          backgroundColor: '#16a34a',
          borderRadius: 8,
        },
        {
          label: 'Pengeluaran',
          data: expenseData,
          backgroundColor: '#dc2626',
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          ticks: {
            color: '#374151',
          },
          grid: {
            display: false,
          },
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: '#374151',
            callback: (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value),
          },
          grid: {
            color: '#e5e7eb',
          },
        },
      },
      plugins: {
        legend: {
          labels: {
            color: '#1f2937',
          },
        },
        tooltip: {
          callbacks: {
            label: (tooltipItem) =>
              `${tooltipItem.dataset.label}: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(tooltipItem.parsed.y)}`,
          },
        },
      },
    },
  });
}

/**
 * Buat chart distribusi pengeluaran.
 */
function createExpenseDistributionChart(context, transactions) {
  const { labels, values } = buildExpenseDistributionData(transactions);

  return new Chart(context, {
    type: 'pie',
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#14b8a6'],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#1f2937',
          },
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const value = context.parsed;
              const total = context.dataset.data.reduce((sum, item) => sum + item, 0);
              const percentage = total ? ((value / total) * 100).toFixed(1) : 0;
              return `${context.label}: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value)} (${percentage}%)`;
            },
          },
        },
      },
    },
  });
}

/**
 * Inisialisasi chart pada halaman.
 */
export function initCharts() {
  const incomeExpenseCtx = document.getElementById('income-expense-chart');
  const expenseDistributionCtx = document.getElementById('expense-distribution-chart');
  if (!incomeExpenseCtx || !expenseDistributionCtx) {
    return;
  }

  const transactions = getTransactions();
  incomeExpenseChart = createIncomeExpenseChart(incomeExpenseCtx, transactions);
  expenseDistributionChart = createExpenseDistributionChart(expenseDistributionCtx, transactions);
}

/**
 * Perbarui grafik dengan data baru.
 */
export function updateCharts() {
  const transactions = getTransactions();
  if (incomeExpenseChart) {
    destroyChart(incomeExpenseChart);
  }
  if (expenseDistributionChart) {
    destroyChart(expenseDistributionChart);
  }

  const incomeExpenseCtx = document.getElementById('income-expense-chart');
  const expenseDistributionCtx = document.getElementById('expense-distribution-chart');
  if (!incomeExpenseCtx || !expenseDistributionCtx) {
    return;
  }

  incomeExpenseChart = createIncomeExpenseChart(incomeExpenseCtx, transactions);
  expenseDistributionChart = createExpenseDistributionChart(expenseDistributionCtx, transactions);
}
