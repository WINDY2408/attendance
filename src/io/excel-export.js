/**
 * Excel Export — Generate attendance schedule Excel file
 */
import * as XLSX from 'xlsx';
import { getDayName, isWeekend } from '../core/scheduler.js';

/**
 * Export attendance schedule to Excel
 * @param {Array} employees - List of employees
 * @param {Map} matrix - Schedule matrix Map<id, Set<day>>
 * @param {number} month
 * @param {number} year
 */
export async function exportScheduleToExcel(employees, matrix, month, year, meta) {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Attendance schedule
  const scheduleSheet = createScheduleSheet(employees, matrix, month, year);
  XLSX.utils.book_append_sheet(workbook, scheduleSheet, 'Bảng Chấm Công');

  // Sheet 2: Summary
  const summarySheet = createSummarySheet(employees, matrix, month, year, meta);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Thống kê');

  // Generate filename
  const monthStr = String(month).padStart(2, '0');
  const filename = `bang_cham_cong_${monthStr}_${year}.xlsx`;

  // Try to save to project directory via server API
  try {
    const xlsxData = XLSX.write(workbook, { bookType: 'xlsx', type: 'base64' });

    const response = await fetch('/api/save-export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, data: xlsxData })
    });

    const result = await response.json();

    if (result.success) {
      return { filename, path: result.path, method: 'server' };
    }
  } catch (e) {
    // Fallback to browser download
    console.warn('Server save failed, falling back to download:', e);
  }

  // Fallback: browser download
  XLSX.writeFile(workbook, filename);
  return { filename, path: 'Downloads', method: 'download' };
}

/**
 * Create the main schedule sheet
 */
function createScheduleSheet(employees, matrix, month, year) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const rows = [];

  // Title row
  rows.push([`BẢNG CHẤM CÔNG THÁNG ${month}/${year}`]);
  rows.push([]); // Empty row

  // Header row
  const header = ['STT', 'Họ tên', 'CCCD'];
  const monthStr2 = String(month).padStart(2, '0');
  for (let d = 1; d <= daysInMonth; d++) {
    const dayName = getDayName(d, month, year);
    const dayStr = String(d).padStart(2, '0');
    header.push(`${dayName}\n(${dayStr}/${monthStr2})`);
  }
  header.push('Tổng ngày');
  rows.push(header);

  // Data rows
  employees.forEach((emp, idx) => {
    const row = [idx + 1, emp.name, emp.cccd];
    const days = matrix.get(emp.id) || new Set();
    let total = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      if (days.has(d)) {
        row.push('✓');
        total++;
      } else {
        row.push('');
      }
    }
    row.push(total);
    rows.push(row);
  });

  // Summary row
  const summaryRow = ['', 'TỔNG CỘNG', ''];
  for (let d = 1; d <= daysInMonth; d++) {
    let count = 0;
    matrix.forEach(days => { if (days.has(d)) count++; });
    summaryRow.push(count);
  }
  const grandTotal = employees.reduce((sum, emp) => {
    return sum + (matrix.get(emp.id)?.size || 0);
  }, 0);
  summaryRow.push(grandTotal);
  rows.push(summaryRow);

  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Set column widths
  ws['!cols'] = [
    { wch: 5 },   // STT
    { wch: 25 },  // Name
    { wch: 15 },  // CCCD
    ...Array(daysInMonth).fill({ wch: 9 }),
    { wch: 10 }   // Total
  ];

  // Merge title row
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: daysInMonth + 3 } }
  ];

  return ws;
}

/**
 * Create summary statistics sheet
 */
function createSummarySheet(employees, matrix, month, year, meta) {
  const rows = [];

  rows.push([`THỐNG KÊ CHẤM CÔNG THÁNG ${month}/${year}`]);
  rows.push([]);

  // General stats
  rows.push(['THÔNG TIN CHUNG']);
  rows.push(['Tổng nhân công', employees.length]);
  rows.push(['Tháng', `${month}/${year}`]);
  rows.push(['Số ngày trong tháng', new Date(year, month, 0).getDate()]);
  rows.push(['Tổng lượt chấm công', meta?.totalPersonDays || 0]);
  rows.push(['Tối đa ngày/người', meta?.maxDaysPerPerson || 10]);
  rows.push([]);

  // Per person stats
  rows.push(['CHI TIẾT TỪNG NHÂN CÔNG']);
  rows.push(['STT', 'Họ tên', 'CCCD', 'Số ngày làm', 'Trạng thái']);

  employees.forEach((emp, idx) => {
    const days = matrix.get(emp.id)?.size || 0;
    const status = days > 10 ? '⚠️ VĨ PHẠM' : '✓ OK';
    rows.push([idx + 1, emp.name, emp.cccd, days, status]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['!cols'] = [
    { wch: 5 },
    { wch: 25 },
    { wch: 15 },
    { wch: 12 },
    { wch: 15 }
  ];

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }
  ];

  return ws;
}
