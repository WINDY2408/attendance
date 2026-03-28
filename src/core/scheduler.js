/**
 * Scheduler Engine — Balanced Round-Robin Algorithm
 * Constraint: Each person works at most MAX_DAYS_PER_MONTH days per month
 */

const MAX_DAYS_PER_MONTH = 10;

/**
 * Get number of days in a given month/year
 */
export function getDaysInMonth(month, year) {
  return new Date(year, month, 0).getDate();
}

/**
 * Check if a date is a weekend (Saturday or Sunday)
 */
export function isWeekend(day, month, year) {
  const date = new Date(year, month - 1, day);
  const dow = date.getDay();
  return dow === 0 || dow === 6;
}

/**
 * Get day-of-week name in Vietnamese
 */
export function getDayName(day, month, year) {
  const date = new Date(year, month - 1, day);
  const names = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return names[date.getDay()];
}

/**
 * Generate an optimized schedule using Balanced Round-Robin
 * 
 * @param {Array} employees - Array of { id, name, cccd }
 * @param {number} month - Month (1-12)
 * @param {number} year - Year (e.g. 2025)
 * @param {Object} options - Optional settings
 * @returns {Object} schedule - { matrix: Map<employeeId, Set<day>>, meta }
 */
export function generateSchedule(employees, month, year, options = {}) {
  const {
    maxDaysPerPerson = MAX_DAYS_PER_MONTH,
    includeWeekends = true,
    seed = null
  } = options;

  const daysInMonth = getDaysInMonth(month, year);
  const totalEmployees = employees.length;

  // Determine working days
  const workingDays = [];
  for (let d = 1; d <= daysInMonth; d++) {
    if (includeWeekends || !isWeekend(d, month, year)) {
      workingDays.push(d);
    }
  }

  const totalWorkingDays = workingDays.length;

  // Total available person-days
  const totalPersonDays = totalEmployees * maxDaysPerPerson;

  // Target people per day (balanced)
  const targetPerDay = Math.floor(totalPersonDays / totalWorkingDays);
  const extraDays = totalPersonDays % totalWorkingDays;

  // Initialize schedule matrix
  const matrix = new Map();
  const dayCount = new Map();

  employees.forEach(emp => {
    matrix.set(emp.id, new Set());
    dayCount.set(emp.id, 0);
  });

  // Create a shuffled copy of employee list for fair distribution
  let employeePool = [...employees];
  if (seed !== null) {
    employeePool = seededShuffle(employeePool, seed);
  } else {
    employeePool = shuffle(employeePool);
  }

  // Assign days using greedy algorithm
  for (let i = 0; i < workingDays.length; i++) {
    const day = workingDays[i];
    // How many people needed for this day
    const needed = i < extraDays ? targetPerDay + 1 : targetPerDay;

    // Get eligible employees (haven't reached max), sorted by fewest days
    const eligible = employeePool
      .filter(emp => dayCount.get(emp.id) < maxDaysPerPerson)
      .sort((a, b) => dayCount.get(a.id) - dayCount.get(b.id));

    // Assign top N employees
    const toAssign = Math.min(needed, eligible.length);
    for (let j = 0; j < toAssign; j++) {
      const emp = eligible[j];
      matrix.get(emp.id).add(day);
      dayCount.set(emp.id, dayCount.get(emp.id) + 1);
    }
  }

  // Build metadata
  const meta = {
    month,
    year,
    daysInMonth,
    totalWorkingDays,
    totalEmployees,
    totalPersonDays: Array.from(dayCount.values()).reduce((s, v) => s + v, 0),
    maxDaysPerPerson,
    targetPerDay,
    perDayCounts: {},
    perPersonCounts: {}
  };

  // Calculate per-day count
  workingDays.forEach(day => {
    let count = 0;
    matrix.forEach(days => { if (days.has(day)) count++; });
    meta.perDayCounts[day] = count;
  });

  // Calculate per-person count
  employees.forEach(emp => {
    meta.perPersonCounts[emp.id] = dayCount.get(emp.id);
  });

  return { matrix, meta, workingDays };
}

/**
 * Validate a schedule against constraints
 * @returns {Object} { valid: boolean, violations: Array }
 */
export function validateSchedule(matrix, maxDays = MAX_DAYS_PER_MONTH) {
  const violations = [];

  matrix.forEach((days, empId) => {
    if (days.size > maxDays) {
      violations.push({
        type: 'EXCEED_MAX_DAYS',
        employeeId: empId,
        actual: days.size,
        max: maxDays
      });
    }
  });

  return {
    valid: violations.length === 0,
    violations
  };
}

/**
 * Toggle a day for an employee (manual edit)
 * Returns { success, reason }
 */
export function toggleDay(matrix, employeeId, day, maxDays = MAX_DAYS_PER_MONTH) {
  const days = matrix.get(employeeId);
  if (!days) return { success: false, reason: 'Nhân viên không tồn tại' };

  if (days.has(day)) {
    // Remove day
    days.delete(day);
    return { success: true, action: 'removed' };
  } else {
    // Check constraint before adding
    if (days.size >= maxDays) {
      return {
        success: false,
        reason: `Đã đạt tối đa ${maxDays} ngày trong tháng`
      };
    }
    days.add(day);
    return { success: true, action: 'added' };
  }
}

/**
 * Get schedule statistics
 */
export function getScheduleStats(matrix, employees, daysInMonth) {
  const stats = {
    totalPersonDays: 0,
    minDays: Infinity,
    maxDays: 0,
    avgDays: 0,
    perDayCount: new Array(daysInMonth + 1).fill(0),
    distribution: {}
  };

  let total = 0;
  matrix.forEach((days, empId) => {
    const count = days.size;
    total += count;
    stats.minDays = Math.min(stats.minDays, count);
    stats.maxDays = Math.max(stats.maxDays, count);
    stats.distribution[count] = (stats.distribution[count] || 0) + 1;

    days.forEach(day => {
      stats.perDayCount[day]++;
    });
  });

  stats.totalPersonDays = total;
  stats.avgDays = employees.length > 0 ? (total / employees.length).toFixed(1) : 0;

  if (stats.minDays === Infinity) stats.minDays = 0;

  return stats;
}

// --- Utility functions ---

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function seededShuffle(array, seed) {
  const arr = [...array];
  let s = seed;
  const random = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
