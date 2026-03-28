/**
 * Excel Import — Parse employee list from Excel file
 * Only extracts: Name + CCCD
 */
import * as XLSX from 'xlsx';

/**
 * Parse Excel file and extract employee data
 * @param {File} file - Excel file from input
 * @returns {Promise<{ employees: Array, errors: Array }>}
 */
export async function parseEmployeeExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        // Use first sheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convert to array of arrays
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (rows.length < 2) {
          resolve({ employees: [], errors: ['File trống hoặc không có dữ liệu'] });
          return;
        }

        // Detect columns
        const header = rows[0].map(h => String(h || '').trim().toLowerCase());
        const nameColIndex = findColumnIndex(header, ['tên nhân công', 'tên', 'họ tên', 'ho ten', 'ten', 'name', 'họ và tên']);
        const cccdColIndex = findColumnIndex(header, ['cccd', 'cmnd', 'cccd/cmnd', 'căn cước', 'can cuoc', 'số cccd', 'id']);

        if (nameColIndex === -1) {
          resolve({ employees: [], errors: ['Không tìm thấy cột "Tên" trong file Excel'] });
          return;
        }

        const employees = [];
        const errors = [];

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.length === 0) continue;

          const name = String(row[nameColIndex] || '').trim();
          const cccd = cccdColIndex !== -1 ? String(row[cccdColIndex] || '').trim() : '';

          if (!name) {
            continue; // Skip empty rows
          }

          employees.push({
            id: generateId(name, cccd, i),
            name: name,
            cccd: cccd,
            index: i
          });
        }

        resolve({ employees, errors });
      } catch (err) {
        reject(new Error('Lỗi đọc file Excel: ' + err.message));
      }
    };

    reader.onerror = () => reject(new Error('Không thể đọc file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Find column index by trying multiple possible header names
 */
function findColumnIndex(header, possibleNames) {
  for (const name of possibleNames) {
    const idx = header.findIndex(h =>
      h.includes(name) || name.includes(h)
    );
    if (idx !== -1) return idx;
  }
  return -1;
}

/**
 * Generate a stable unique ID for an employee
 */
function generateId(name, cccd, rowIndex) {
  if (cccd) return `emp_${cccd}`;
  // Fallback: use name + row index
  const slug = name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return `emp_${slug}_${rowIndex}`;
}
