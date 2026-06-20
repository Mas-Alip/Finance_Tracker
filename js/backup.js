import { getTransactions, saveTransactions } from './storage.js';
import { updateDashboard } from './dashboard.js';
import { renderTransactions } from './transaction.js';
import { updateCharts } from './chart.js';

/**
 * Validasi struktur file backup JSON.
 */
function validateBackupFile(data) {
  if (!Array.isArray(data)) {
    throw new Error('Format file tidak valid. File harus berisi array transaksi.');
  }

  for (const item of data) {
    if (typeof item !== 'object' || !item.id) {
      throw new Error('Struktur transaksi tidak sesuai. Setiap item harus memiliki properti id.');
    }

    const requiredFields = ['tanggal', 'jenis', 'kategori', 'nominal', 'keterangan'];
    for (const field of requiredFields) {
      if (!(field in item)) {
        throw new Error(`Struktur transaksi tidak sesuai. Properti ${field} hilang.`);
      }
    }

    if (!['pemasukan', 'pengeluaran'].includes(item.jenis)) {
      throw new Error(`Nilai jenis transaksi tidak valid: ${item.jenis}`);
    }

    if (typeof item.nominal !== 'number' || item.nominal < 0) {
      throw new Error(`Nominal harus berupa angka positif.`);
    }
  }

  return true;
}

/**
 * Export data transaksi sebagai file JSON.
 */
export function exportBackup() {
  const transactions = getTransactions();

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const date = String(now.getDate()).padStart(2, '0');
  const filename = `finance-backup-${year}-${month}-${date}.json`;

  const dataStr = JSON.stringify(transactions, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  alert('Backup berhasil diunduh.');
}

/**
 * Import dan restore data transaksi dari file JSON.
 */
export function importBackup(file) {
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const content = event.target.result;
      const data = JSON.parse(content);

      validateBackupFile(data);

      const confirmed = confirm('Data lama akan diganti oleh backup ini. Lanjutkan?');
      if (!confirmed) {
        return;
      }

      saveTransactions(data);

      updateDashboard();
      renderTransactions();
      updateCharts();

      alert('Restore data berhasil.');

      document.dispatchEvent(new CustomEvent('transactionsUpdated'));
    } catch (error) {
      alert(`Gagal import backup: ${error.message}`);
    }
  };

  reader.onerror = () => {
    alert('Gagal membaca file.');
  };

  reader.readAsText(file);
}

/**
 * Inisialisasi event listener untuk backup module.
 */
export function initBackupModule() {
  const exportButton = document.getElementById('export-backup-button');
  const importButton = document.getElementById('import-backup-button');
  const fileInput = document.getElementById('backup-file-input');

  if (exportButton) {
    exportButton.addEventListener('click', () => {
      exportBackup();
    });
  }

  if (importButton && fileInput) {
    importButton.addEventListener('click', () => {
      fileInput.click();
    });

    fileInput.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (file) {
        importBackup(file);
        fileInput.value = '';
      }
    });
  }
}
