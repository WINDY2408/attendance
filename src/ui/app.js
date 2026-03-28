/**
 * App — Main Application Controller
 * Orchestrates all components: import, schedule, calendar, export
 */

import {
  generateSchedule,
  toggleDay,
  getScheduleStats,
  getDaysInMonth,
  getDayName,
  isWeekend,
  validateSchedule
} from '../core/scheduler.js';
import { saveEmployees, loadEmployees, saveSchedule, loadSchedule } from '../core/storage.js';
import { parseEmployeeExcel } from '../io/excel-import.js';
import { exportScheduleToExcel } from '../io/excel-export.js';
import { showModal, closeModal, showConfirm } from './modal.js';
import { showToast } from './toast.js';

// App State
const state = {
  employees: [],
  month: new Date().getMonth() + 1,
  year: new Date().getFullYear(),
  matrix: null,
  meta: null,
  searchQuery: ''
};

/**
 * Initialize the app
 */
export function initApp() {
  // Load saved employees
  state.employees = loadEmployees();

  // Try to load saved schedule for current month
  const savedMatrix = loadSchedule(state.month, state.year);
  if (savedMatrix && state.employees.length > 0) {
    state.matrix = savedMatrix;
    state.meta = rebuildMeta();
  }

  render();
}

/**
 * Main render function
 */
function render() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="app-layout">
      ${renderHeader()}
      <div class="app-main">
        ${renderSidebar()}
        <div class="content-area">
          ${renderStats()}
          ${renderCalendar()}
        </div>
      </div>
    </div>
  `;

  bindEvents();
}

/**
 * Render header
 */
function renderHeader() {
  return `
    <header class="app-header">
      <div class="logo">
        <span class="logo-icon">📋</span>
        <div class="logo-text">
          <span>Attendance</span> Scheduler
        </div>
      </div>
      <div class="header-actions">
        ${renderMonthPicker()}
        <button class="btn btn-secondary" id="btn-import" title="Import danh sách nhân viên">
          📁 Import Excel
        </button>
        <button class="btn btn-primary" id="btn-generate" title="Tạo lịch tự động" ${state.employees.length === 0 ? 'disabled' : ''}>
          ⚡ Tạo lịch
        </button>
        <button class="btn btn-success" id="btn-export" title="Xuất bảng chấm công" ${!state.matrix ? 'disabled' : ''}>
          📊 Xuất Excel
        </button>
      </div>
    </header>
  `;
}

/**
 * Render month picker
 */
function renderMonthPicker() {
  const monthNames = [
    '', 'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
  ];

  return `
    <div class="month-picker">
      <button class="btn-icon" id="btn-prev-month" title="Tháng trước">◀</button>
      <span class="month-display">${monthNames[state.month]} ${state.year}</span>
      <button class="btn-icon" id="btn-next-month" title="Tháng sau">▶</button>
    </div>
  `;
}

/**
 * Render sidebar
 */
function renderSidebar() {
  const filteredEmployees = state.employees.filter(emp =>
    emp.name.toLowerCase().includes(state.searchQuery.toLowerCase())
  );

  return `
    <aside class="sidebar">
      <div class="sidebar-section">
        <span class="sidebar-section-title">Nhân công (${state.employees.length})</span>
        <div class="employee-search">
          <span class="search-icon">🔍</span>
          <input type="text" id="search-input" placeholder="Tìm nhân viên..."
                 value="${state.searchQuery}" />
        </div>
      </div>

      <div class="sidebar-section">
        <div class="employee-list" id="employee-list">
          ${state.employees.length === 0 ? `
            <div class="empty-state" style="padding: 24px 8px;">
              <div class="empty-icon">👥</div>
              <div class="empty-title">Chưa có nhân viên</div>
              <div class="empty-desc">Import file Excel để bắt đầu</div>
            </div>
          ` : filteredEmployees.map(emp => {
            const days = state.matrix ? (state.matrix.get(emp.id)?.size || 0) : 0;
            const cls = days >= 10 ? 'max' : days > 0 ? 'ok' : '';
            return `
              <div class="employee-item" data-emp-id="${emp.id}" title="${emp.cccd || ''}">
                <span class="emp-name">${emp.name}</span>
                ${state.matrix ? `<span class="emp-days ${cls}">${days}</span>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${state.employees.length > 0 ? `
        <div class="sidebar-section" style="margin-top: auto;">
          <button class="btn btn-danger btn-sm" id="btn-clear-employees" style="width: 100%;">
            🗑️ Xóa danh sách
          </button>
        </div>
      ` : ''}
    </aside>
  `;
}

/**
 * Render statistics cards
 */
function renderStats() {
  if (!state.matrix || !state.meta) {
    return '';
  }

  const stats = getScheduleStats(state.matrix, state.employees, getDaysInMonth(state.month, state.year));
  const validation = validateSchedule(state.matrix);

  return `
    <div class="stats-grid fade-in">
      <div class="stat-card accent-primary">
        <span class="stat-label">Tổng nhân công</span>
        <span class="stat-value">${state.employees.length}</span>
        <span class="stat-detail">người</span>
      </div>
      <div class="stat-card accent-success">
        <span class="stat-label">Tổng lượt chấm công</span>
        <span class="stat-value">${stats.totalPersonDays}</span>
        <span class="stat-detail">person-days</span>
      </div>
      <div class="stat-card accent-info">
        <span class="stat-label">Trung bình ngày/người</span>
        <span class="stat-value">${stats.avgDays}</span>
        <span class="stat-detail">ngày</span>
      </div>
      <div class="stat-card ${validation.valid ? 'accent-success' : 'accent-warning'}">
        <span class="stat-label">Trạng thái</span>
        <span class="stat-value">${validation.valid ? '✓' : '⚠️'}</span>
        <span class="stat-detail">${validation.valid ? 'Hợp lệ' : `${validation.violations.length} vi phạm`}</span>
      </div>
    </div>
  `;
}

/**
 * Render attendance calendar/grid
 */
function renderCalendar() {
  if (state.employees.length === 0) {
    return `
      <div class="card">
        <div class="drop-zone" id="drop-zone">
          <div class="dz-icon">📁</div>
          <div class="dz-text">Kéo thả file Excel vào đây</div>
          <div class="dz-hint">hoặc click nút "Import Excel" để bắt đầu</div>
          <input type="file" id="file-input-drop" accept=".xlsx,.xls" style="display:none" />
        </div>
      </div>
    `;
  }

  if (!state.matrix) {
    return `
      <div class="card">
        <div class="empty-state">
          <div class="empty-icon">📅</div>
          <div class="empty-title">Chưa có lịch</div>
          <div class="empty-desc">Nhấn "⚡ Tạo lịch" để hệ thống tự động phân bổ lịch làm việc</div>
          <button class="btn btn-primary btn-lg" id="btn-generate-empty">⚡ Tạo lịch ngay</button>
        </div>
      </div>
    `;
  }

  const daysInMonth = getDaysInMonth(state.month, state.year);

  // Build table HTML
  let headerHTML = '<tr>';
  headerHTML += '<th class="sticky-col">STT</th>';
  headerHTML += '<th class="sticky-name">Họ tên</th>';

  for (let d = 1; d <= daysInMonth; d++) {
    const dayName = getDayName(d, state.month, state.year);
    const weekendClass = isWeekend(d, state.month, state.year) ? ' weekend' : '';
    headerHTML += `<th class="day-col${weekendClass}">${d}<br/><small>${dayName}</small></th>`;
  }
  headerHTML += '<th class="total-col">Tổng</th>';
  headerHTML += '</tr>';

  // Body rows
  let bodyHTML = '';
  state.employees.forEach((emp, idx) => {
    const days = state.matrix.get(emp.id) || new Set();
    const total = days.size;
    const totalClass = total > 10 ? 'total-danger' : total === 10 ? 'total-warning' : 'total-ok';

    bodyHTML += '<tr>';
    bodyHTML += `<td class="sticky-col">${idx + 1}</td>`;
    bodyHTML += `<td class="sticky-name" title="${emp.cccd || ''}">${emp.name}</td>`;

    for (let d = 1; d <= daysInMonth; d++) {
      const isWorking = days.has(d);
      const isWE = isWeekend(d, state.month, state.year);
      const cellClass = isWorking ? 'working' : 'off';
      const weClass = isWE ? ' weekend-cell' : '';

      bodyHTML += `<td>
        <div class="day-cell ${cellClass}${weClass}" 
             data-emp-id="${emp.id}" data-day="${d}"
             title="${emp.name} - Ngày ${d}">
          ${isWorking ? '✓' : ''}
        </div>
      </td>`;
    }

    bodyHTML += `<td class="total-col ${totalClass}">${total}</td>`;
    bodyHTML += '</tr>';
  });

  // Footer (summary) row
  let footerHTML = '<tr>';
  footerHTML += '<td class="sticky-col"></td>';
  footerHTML += '<td class="sticky-name">Tổng/ngày</td>';

  for (let d = 1; d <= daysInMonth; d++) {
    let count = 0;
    state.matrix.forEach(days => { if (days.has(d)) count++; });
    footerHTML += `<td>${count}</td>`;
  }

  const grandTotal = state.employees.reduce((s, e) => s + (state.matrix.get(e.id)?.size || 0), 0);
  footerHTML += `<td class="total-col">${grandTotal}</td>`;
  footerHTML += '</tr>';

  return `
    <div class="card fade-in">
      <div class="card-header">
        <h2 class="card-title">📅 Bảng Chấm Công — Tháng ${state.month}/${state.year}</h2>
        <div style="display: flex; gap: 8px;">
          <button class="btn btn-sm btn-secondary" id="btn-regenerate" title="Tạo lại lịch">🔄 Tạo lại</button>
        </div>
      </div>
      <div class="calendar-wrapper">
        <table class="attendance-table" id="attendance-table">
          <thead>${headerHTML}</thead>
          <tbody>${bodyHTML}</tbody>
          <tfoot>${footerHTML}</tfoot>
        </table>
      </div>
    </div>
  `;
}

/**
 * Bind all event handlers
 */
function bindEvents() {
  // Import button
  document.getElementById('btn-import')?.addEventListener('click', handleImport);

  // Generate buttons
  document.getElementById('btn-generate')?.addEventListener('click', handleGenerate);
  document.getElementById('btn-generate-empty')?.addEventListener('click', handleGenerate);
  document.getElementById('btn-regenerate')?.addEventListener('click', () => {
    showConfirm({
      title: 'Tạo lại lịch?',
      message: 'Lịch hiện tại sẽ bị thay thế bằng lịch mới. Bạn có chắc chắn?',
      confirmText: 'Tạo lại',
      onConfirm: handleGenerate
    });
  });

  // Export button
  document.getElementById('btn-export')?.addEventListener('click', handleExport);

  // Month navigation
  document.getElementById('btn-prev-month')?.addEventListener('click', () => changeMonth(-1));
  document.getElementById('btn-next-month')?.addEventListener('click', () => changeMonth(1));

  // Search
  document.getElementById('search-input')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    // Re-render sidebar only
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
      sidebar.outerHTML = renderSidebar();
      // Rebind search
      document.getElementById('search-input')?.addEventListener('input', (e2) => {
        state.searchQuery = e2.target.value;
        render();
      });
      bindClearEmployees();
    }
  });

  // Clear employees
  bindClearEmployees();

  // Day cell clicks (toggle)
  document.getElementById('attendance-table')?.addEventListener('click', handleDayCellClick);

  // Drop zone
  const dropZone = document.getElementById('drop-zone');
  if (dropZone) {
    dropZone.addEventListener('click', () => {
      document.getElementById('file-input-drop')?.click();
    });

    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file) processImportFile(file);
    });

    document.getElementById('file-input-drop')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) processImportFile(file);
    });
  }
}

function bindClearEmployees() {
  document.getElementById('btn-clear-employees')?.addEventListener('click', () => {
    showConfirm({
      title: 'Xóa danh sách?',
      message: 'Tất cả nhân viên và lịch sẽ bị xóa. Hành động này không thể hoàn tác.',
      confirmText: 'Xóa tất cả',
      onConfirm: () => {
        state.employees = [];
        state.matrix = null;
        state.meta = null;
        saveEmployees([]);
        showToast('Đã xóa danh sách nhân viên', 'success');
        render();
      }
    });
  });
}

/**
 * Handle import button click
 */
function handleImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx,.xls';
  input.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) processImportFile(file);
  });
  input.click();
}

/**
 * Process imported Excel file
 */
async function processImportFile(file) {
  try {
    showToast('Đang đọc file...', 'info', 2000);
    const { employees, errors } = await parseEmployeeExcel(file);

    if (errors.length > 0) {
      showToast(errors[0], 'error');
      return;
    }

    if (employees.length === 0) {
      showToast('Không tìm thấy nhân viên trong file', 'warning');
      return;
    }

    // Show preview
    showImportPreview(employees, file.name);
  } catch (err) {
    showToast('Lỗi đọc file: ' + err.message, 'error');
  }
}

/**
 * Show import preview modal
 */
function showImportPreview(employees, filename) {
  const previewRows = employees.slice(0, 10);

  const body = `
    <p style="color: var(--text-secondary); margin-bottom: 12px;">
      Tìm thấy <strong style="color: var(--accent-primary-light);">${employees.length}</strong> nhân viên từ file <em>${filename}</em>
    </p>
    <table class="preview-table">
      <thead>
        <tr>
          <th>STT</th>
          <th>Họ tên</th>
          <th>CCCD</th>
        </tr>
      </thead>
      <tbody>
        ${previewRows.map((emp, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${emp.name}</td>
            <td>${emp.cccd || '—'}</td>
          </tr>
        `).join('')}
        ${employees.length > 10 ? `
          <tr>
            <td colspan="3" style="text-align:center; color: var(--text-muted);">
              ...và ${employees.length - 10} người nữa
            </td>
          </tr>
        ` : ''}
      </tbody>
    </table>
  `;

  const content = showModal({
    title: '📁 Xác nhận Import',
    body,
    footer: `
      <button class="btn btn-secondary" id="import-cancel">Hủy</button>
      <button class="btn btn-primary" id="import-confirm">✓ Import ${employees.length} người</button>
    `,
    width: '600px'
  });

  content.querySelector('#import-cancel').addEventListener('click', closeModal);
  content.querySelector('#import-confirm').addEventListener('click', () => {
    state.employees = employees;
    state.matrix = null;
    state.meta = null;
    saveEmployees(employees);
    closeModal();
    showToast(`Đã import ${employees.length} nhân viên thành công!`, 'success');
    render();
  });
}

/**
 * Handle generate schedule
 */
function handleGenerate() {
  if (state.employees.length === 0) {
    showToast('Vui lòng import danh sách nhân viên trước', 'warning');
    return;
  }

  const result = generateSchedule(state.employees, state.month, state.year);
  state.matrix = result.matrix;
  state.meta = result.meta;

  // Save to storage
  saveSchedule(state.month, state.year, state.matrix);

  // Validate
  const validation = validateSchedule(state.matrix);
  if (validation.valid) {
    showToast(`Đã tạo lịch cho ${state.employees.length} người — Tháng ${state.month}/${state.year}`, 'success');
  } else {
    showToast(`Cảnh báo: ${validation.violations.length} vi phạm ràng buộc!`, 'warning');
  }

  render();
}

/**
 * Handle export
 */
async function handleExport() {
  if (!state.matrix) {
    showToast('Chưa có lịch để xuất', 'warning');
    return;
  }

  try {
    showToast('Đang xuất file...', 'info', 2000);
    const result = await exportScheduleToExcel(
      state.employees, state.matrix,
      state.month, state.year, state.meta
    );

    if (result.method === 'server') {
      showToast(`✅ Đã lưu: ${result.path}`, 'success', 5000);
    } else {
      showToast(`Đã tải file: ${result.filename}`, 'success');
    }
  } catch (err) {
    showToast('Lỗi xuất file: ' + err.message, 'error');
  }
}

/**
 * Handle day cell click (manual toggle)
 */
function handleDayCellClick(e) {
  const cell = e.target.closest('.day-cell');
  if (!cell) return;

  const empId = cell.dataset.empId;
  const day = parseInt(cell.dataset.day);

  const result = toggleDay(state.matrix, empId, day);

  if (result.success) {
    // Save and re-render
    saveSchedule(state.month, state.year, state.matrix);
    render();
  } else {
    showToast(result.reason, 'warning');
  }
}

/**
 * Change month
 */
function changeMonth(delta) {
  state.month += delta;
  if (state.month > 12) {
    state.month = 1;
    state.year++;
  } else if (state.month < 1) {
    state.month = 12;
    state.year--;
  }

  // Try to load saved schedule for new month
  const savedMatrix = loadSchedule(state.month, state.year);
  if (savedMatrix) {
    state.matrix = savedMatrix;
    state.meta = rebuildMeta();
  } else {
    state.matrix = null;
    state.meta = null;
  }

  render();
}

/**
 * Rebuild meta from current state
 */
function rebuildMeta() {
  const daysInMonth = getDaysInMonth(state.month, state.year);
  let totalPersonDays = 0;
  state.matrix.forEach(days => { totalPersonDays += days.size; });

  return {
    month: state.month,
    year: state.year,
    daysInMonth,
    totalEmployees: state.employees.length,
    totalPersonDays,
    maxDaysPerPerson: 10
  };
}
