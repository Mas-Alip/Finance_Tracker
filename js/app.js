import { updateDashboard } from './dashboard.js';
import { initTransactionModule } from './transaction.js';
import { initCharts, updateCharts } from './chart.js';
import { initBackupModule } from './backup.js';
import { initExportModule } from './export.js';

/**
 * Inisialisasi service worker PWA.
 */
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('service-worker.js')
      .then(() => {
        console.log('Service Worker terdaftar dengan sukses.');
      })
      .catch((error) => {
        console.warn('Gagal mendaftar Service Worker:', error);
      });
  }
}

/**
 * Inisialisasi aplikasi ketika dokumen siap.
 */
function initializeApp() {
  initCharts();
  updateDashboard();
  initTransactionModule();
  initBackupModule();
  initExportModule();
  registerServiceWorker();

  document.addEventListener('transactionsUpdated', () => {
    updateCharts();
  });
}

document.addEventListener('DOMContentLoaded', initializeApp);
