/**
 * Main Entry Point
 * Attendance Scheduler — Rotating Schedule System
 */

import './styles/index.css';
import { initApp } from './ui/app.js';

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
