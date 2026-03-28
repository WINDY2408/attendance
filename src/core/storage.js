/**
 * Storage — LocalStorage wrapper for persisting data
 */

const STORAGE_KEYS = {
  EMPLOYEES: 'att_employees',
  SCHEDULES: 'att_schedules',
  SETTINGS: 'att_settings'
};

/**
 * Save employees to LocalStorage
 */
export function saveEmployees(employees) {
  try {
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
    return true;
  } catch (e) {
    console.error('Failed to save employees:', e);
    return false;
  }
}

/**
 * Load employees from LocalStorage
 */
export function loadEmployees() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load employees:', e);
    return [];
  }
}

/**
 * Save schedule for a specific month/year
 * We serialize the Map<id, Set<day>> to a plain object
 */
export function saveSchedule(month, year, matrix) {
  try {
    const schedules = loadAllSchedules();
    const key = `${year}-${String(month).padStart(2, '0')}`;

    // Convert Map<id, Set> to plain object
    const plain = {};
    matrix.forEach((days, id) => {
      plain[id] = Array.from(days);
    });

    schedules[key] = plain;
    localStorage.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(schedules));
    return true;
  } catch (e) {
    console.error('Failed to save schedule:', e);
    return false;
  }
}

/**
 * Load schedule for a specific month/year
 * Returns Map<id, Set<day>> or null
 */
export function loadSchedule(month, year) {
  try {
    const schedules = loadAllSchedules();
    const key = `${year}-${String(month).padStart(2, '0')}`;
    const plain = schedules[key];

    if (!plain) return null;

    const matrix = new Map();
    Object.entries(plain).forEach(([id, days]) => {
      matrix.set(id, new Set(days));
    });

    return matrix;
  } catch (e) {
    console.error('Failed to load schedule:', e);
    return null;
  }
}

/**
 * Load all schedules
 */
function loadAllSchedules() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SCHEDULES);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

/**
 * Delete schedule for a specific month/year
 */
export function deleteSchedule(month, year) {
  try {
    const schedules = loadAllSchedules();
    const key = `${year}-${String(month).padStart(2, '0')}`;
    delete schedules[key];
    localStorage.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(schedules));
    return true;
  } catch (e) {
    console.error('Failed to delete schedule:', e);
    return false;
  }
}

/**
 * Get list of months that have saved schedules
 */
export function getSavedMonths() {
  const schedules = loadAllSchedules();
  return Object.keys(schedules).sort();
}

/**
 * Clear all data
 */
export function clearAll() {
  Object.values(STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
}
