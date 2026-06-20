import { getTransactions, saveTransactions, deleteTransaction } from './storage.js';
import { formatCurrency, updateDashboard } from './dashboard.js';

const tableBody = document.getElementById('transaction-table');
const form = document.getElementById('transaction-form');
const filterMonthSelect = document.getElementById('filter-month');
const filterTypeSelect = document.getElementById('filter-type');
const searchInput = document.getElementById('search-keyword');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');

let editMode = false;
let editTransactionId = null;

/**
 * Buat ID unik untuk setiap transaksi.
 */
function generateId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Validasi form transaksi sebelum disimpan.
 */
function validateForm(data) {
  const errors = [];

  if (!data.tanggal) {
    errors.push('Tanggal wajib diisi.');
  }

  if (!data.jenis) {
    errors.push('Jenis transaksi wajib dipilih.');
  }

  if (!data.kategori.trim()) {
    errors.push('Kategori wajib diisi.');
  }

  if (!data.nominal || Number(data.nominal) <= 0) {
    errors.push('Nominal harus berupa angka positif.');
  }

  return errors;
}

/**
 * Hasilkan nilai filter bulan untuk tanggal transaksi.
 */
function buildMonthValue(dateString) {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Tampilkan label nama bulan dari nilai filter.
 */
function getMonthLabel(monthValue) {
  const [year, month] = monthValue.split('-');
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    new Date(`${year}-${month}-01`)
  );
}

/**
 * Perbarui daftar opsi Filter Bulan berdasarkan data transaksi.
 */
function updateMonthOptions(transactions) {
  const monthKeys = Array.from(
    new Set(transactions.map((transaction) => buildMonthValue(transaction.tanggal)))
  ).sort();

  filterMonthSelect.innerHTML = '<option value="">Semua Bulan</option>' +
    monthKeys
      .map((monthValue) => `<option value="${monthValue}">${getMonthLabel(monthValue)}</option>`)
      .join('');
}

/**
 * Ambil transaksi yang sesuai dengan filter saat ini.
 */
function getFilteredTransactions() {
  const allTransactions = getTransactions();
  const monthFilter = filterMonthSelect.value;
  const typeFilter = filterTypeSelect.value;
  const searchTerm = searchInput.value.trim().toLowerCase();

  return allTransactions.filter((transaction) => {
    const matchesMonth = !monthFilter || buildMonthValue(transaction.tanggal) === monthFilter;
    const matchesType = !typeFilter || transaction.jenis === typeFilter;
    const matchesSearch =
      !searchTerm ||
      transaction.kategori.toLowerCase().includes(searchTerm) ||
      transaction.keterangan.toLowerCase().includes(searchTerm);

    return matchesMonth && matchesType && matchesSearch;
  });
}

/**
 * Render daftar transaksi ke tabel.
 */
export function renderTransactions(filteredTransactions = null) {
  const transactions = filteredTransactions || getFilteredTransactions();

  if (transactions.length === 0) {
    tableBody.innerHTML =
      '<tr><td colspan="6" class="empty-row">Data tidak ditemukan.</td></tr>';
    updateDashboard([]);
    return;
  }

  tableBody.innerHTML = transactions
    .map((transaction) => {
      const amountClass = transaction.jenis === 'pemasukan' ? 'transaction-income' : 'transaction-expense';
      return `
        <tr>
          <td>${transaction.tanggal}</td>
          <td>${transaction.jenis}</td>
          <td>${transaction.kategori}</td>
          <td class="transaction-amount ${amountClass}">${formatCurrency(transaction.nominal)}</td>
          <td>${transaction.keterangan || '-'}</td>
          <td>
            <button type="button" class="action-button" data-id="${transaction.id}" data-action="edit">Edit</button>
            <button type="button" class="action-button" data-id="${transaction.id}" data-action="delete">Hapus</button>
          </td>
        </tr>
      `;
    })
    .join('');

  updateDashboard(transactions);
  document.dispatchEvent(new CustomEvent('transactionsUpdated'));
}

/**
 * Tambahkan transaksi baru ke LocalStorage.
 */
export function addTransaction(data) {
  const transactions = getTransactions();
  const newTransaction = {
    id: generateId(),
    tanggal: data.tanggal,
    jenis: data.jenis,
    kategori: data.kategori.trim(),
    nominal: Number(data.nominal),
    keterangan: data.keterangan.trim(),
  };

  transactions.push(newTransaction);
  saveTransactions(transactions);
  updateMonthOptions(transactions);
  renderTransactions();
}

/**
 * Perbarui transaksi yang sedang diedit.
 */
function updateTransaction(data) {
  const transactions = getTransactions();
  const index = transactions.findIndex((item) => item.id === editTransactionId);
  if (index === -1) {
    return;
  }

  transactions[index] = {
    ...transactions[index],
    tanggal: data.tanggal,
    jenis: data.jenis,
    kategori: data.kategori.trim(),
    nominal: Number(data.nominal),
    keterangan: data.keterangan.trim(),
  };

  saveTransactions(transactions);
  updateMonthOptions(transactions);
  renderTransactions();
  resetFormState();
  alert('Transaksi berhasil diperbarui.');
}

/**
 * Hapus transaksi berdasarkan id.
 */
export function removeTransaction(id) {
  const filtered = deleteTransaction(id);
  if (filtered.length >= 0) {
    updateMonthOptions(filtered);
    renderTransactions();
  }
}

/**
 * Tangani submit form.
 */
function fillForm(transaction) {
  form.tanggal.value = transaction.tanggal;
  form.jenis.value = transaction.jenis;
  form.kategori.value = transaction.kategori;
  form.nominal.value = transaction.nominal;
  form.keterangan.value = transaction.keterangan;

  editMode = true;
  editTransactionId = transaction.id;
  submitButton.textContent = 'Update Transaksi';
  cancelEditButton.hidden = false;
}

function resetFormState() {
  form.reset();
  editMode = false;
  editTransactionId = null;
  submitButton.textContent = 'Simpan Transaksi';
  cancelEditButton.hidden = true;
}

function handleFormSubmit(event) {
  event.preventDefault();

  const formData = new FormData(form);
  const transactionData = {
    tanggal: formData.get('tanggal'),
    jenis: formData.get('jenis'),
    kategori: formData.get('kategori'),
    nominal: formData.get('nominal'),
    keterangan: formData.get('keterangan') || '',
  };

  const errors = validateForm(transactionData);
  if (errors.length > 0) {
    alert(errors.join('\n'));
    return;
  }

  if (editMode) {
    updateTransaction(transactionData);
    return;
  }

  addTransaction(transactionData);
  form.reset();
}

/**
 * Tangani klik tombol aksi di tabel.
 */
function handleTableClick(event) {
  const button = event.target.closest('button[data-id]');
  if (!button) {
    return;
  }

  const transactionId = button.dataset.id;
  const action = button.dataset.action;

  if (action === 'edit') {
    const transaction = getTransactions().find((item) => item.id === transactionId);
    if (transaction) {
      fillForm(transaction);
    }
    return;
  }

  if (action === 'delete') {
    const confirmed = confirm('Hapus transaksi ini?');
    if (!confirmed) {
      return;
    }

    removeTransaction(transactionId);
  }
}

function handleFilterChange() {
  renderTransactions();
}

function handleCancelEdit() {
  resetFormState();
}

/**
 * Inisialisasi event listener form dan tabel.
 */
export function initTransactionModule() {
  if (!form || !tableBody) {
    return;
  }

  form.addEventListener('submit', handleFormSubmit);
  tableBody.addEventListener('click', handleTableClick);
  filterMonthSelect.addEventListener('change', handleFilterChange);
  filterTypeSelect.addEventListener('change', handleFilterChange);
  searchInput.addEventListener('input', handleFilterChange);
  cancelEditButton.addEventListener('click', handleCancelEdit);

  updateMonthOptions(getTransactions());
  renderTransactions();
}
