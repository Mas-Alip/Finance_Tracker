import { getTransactions } from './storage.js';

/**
 * Format tanggal ke format lokal.
 */
function formatDate(dateString) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

/**
 * Format nominal ke Rupiah.
 */
function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

/**
 * Hitung ringkasan keuangan.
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
 * Export data transaksi ke file Excel.
 */
export function exportToExcel() {
  const transactions = getTransactions();

  if (transactions.length === 0) {
    alert('Tidak ada data transaksi untuk diekspor.');
    return;
  }

  const XLSXLib = window.XLSX || window.xlsx || globalThis.XLSX;
  if (!XLSXLib) {
    alert('Library SheetJS belum dimuat. Coba lagi nanti.');
    return;
  }

  const summary = calculateSummary(transactions);
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const filename = `Laporan_Keuangan_${year}-${month}.xlsx`;

  // Sheet 1: Transaksi
  const transactionData = [
    ['Tanggal', 'Jenis', 'Kategori', 'Nominal', 'Keterangan'],
    ...transactions.map((t) => [
      t.tanggal,
      t.jenis,
      t.kategori,
      t.nominal,
      t.keterangan || '',
    ]),
  ];

  // Sheet 2: Ringkasan
  const summaryData = [
    ['Ringkasan Keuangan'],
    [],
    ['Total Pemasukan', summary.totalIncome],
    ['Total Pengeluaran', summary.totalExpense],
    ['Saldo Akhir', summary.currentBalance],
  ];

  const workbook = XLSXLib.utils.book_new();
  const ws1 = XLSXLib.utils.aoa_to_sheet(transactionData);
  const ws2 = XLSXLib.utils.aoa_to_sheet(summaryData);

  // Set kolom width
  ws1['!cols'] = [
    { wch: 12 },
    { wch: 12 },
    { wch: 15 },
    { wch: 15 },
    { wch: 25 },
  ];

  ws2['!cols'] = [{ wch: 20 }, { wch: 15 }];

  XLSXLib.utils.book_append_sheet(workbook, ws1, 'TRANSAKSI');
  XLSXLib.utils.book_append_sheet(workbook, ws2, 'RINGKASAN');

  XLSX.writeFile(workbook, filename);
  alert('File Excel berhasil diunduh.');
}

/**
 * Export data transaksi ke file PDF.
 */
export function exportToPDF() {
  const transactions = getTransactions();

  if (transactions.length === 0) {
    alert('Tidak ada data transaksi untuk diekspor.');
    return;
  }

  const jsPDFLib = window.jspdf || window.jsPDF || (window.jspdf && window.jspdf.jsPDF ? window.jspdf : null);
  const autoTableLib = window.jspdfAutoTable || window.autoTable || window.jspdf?.autoTable || window.jspdfplugin?.autoTable;

  if (!jsPDFLib || !autoTableLib) {
    alert('Library jsPDF belum dimuat. Coba lagi nanti.');
    return;
  }

  const summary = calculateSummary(transactions);
  const now = new Date();
  const period = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(now);

  const JsPDF = jsPDFLib.jsPDF ? jsPDFLib.jsPDF : jsPDFLib;
  const doc = new JsPDF();

  // Judul
  doc.setFontSize(18);
  doc.text('Laporan Keuangan', 14, 20);

  // Periode
  doc.setFontSize(11);
  doc.setTextColor(100, 100, 100);
  doc.text(`Periode: ${period}`, 14, 30);
  doc.text(`Tanggal Laporan: ${formatDate(now.toISOString().split('T')[0])}`, 14, 37);

  // Ringkasan
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  doc.text('Ringkasan Keuangan:', 14, 48);

  const summaryData = [
    ['Total Pemasukan', formatCurrency(summary.totalIncome)],
    ['Total Pengeluaran', formatCurrency(summary.totalExpense)],
    ['Saldo Akhir', formatCurrency(summary.currentBalance)],
  ];

  autoTable(doc, {
    startY: 54,
    head: [['Keterangan', 'Nominal']],
    body: summaryData,
    margin: { left: 14, right: 14 },
    styles: {
      fontSize: 10,
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [63, 81, 181],
      textColor: [255, 255, 255],
    },
  });

  // Tabel Transaksi
  const currentY = doc.lastAutoTable.finalY + 15;
  doc.setFontSize(12);
  doc.text('Detail Transaksi:', 14, currentY);

  const transactionData = transactions.map((t) => [
    t.tanggal,
    t.jenis,
    t.kategori,
    formatCurrency(t.nominal),
    t.keterangan || '-',
  ]);

  autoTable(doc, {
    startY: currentY + 6,
    head: [['Tanggal', 'Jenis', 'Kategori', 'Nominal', 'Keterangan']],
    body: transactionData,
    margin: { left: 14, right: 14 },
    styles: {
      fontSize: 9,
      cellPadding: 4,
    },
    headStyles: {
      fillColor: [63, 81, 181],
      textColor: [255, 255, 255],
    },
    bodyStyles: {
      textColor: [60, 60, 60],
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
  });

  const filename = `Laporan_Keuangan_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}.pdf`;
  doc.save(filename);
  alert('File PDF berhasil diunduh.');
}

/**
 * Inisialisasi event listener untuk export module.
 */
export function initExportModule() {
  const exportExcelButton = document.getElementById('export-excel-button');
  const exportPdfButton = document.getElementById('export-pdf-button');

  if (exportExcelButton) {
    exportExcelButton.addEventListener('click', () => {
      exportToExcel();
    });
  }

  if (exportPdfButton) {
    exportPdfButton.addEventListener('click', () => {
      exportToPDF();
    });
  }
}
