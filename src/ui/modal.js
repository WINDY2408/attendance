/**
 * Modal — Reusable modal dialog component
 */

let modalOverlay = null;

function ensureOverlay() {
  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.className = 'modal-overlay';
    modalOverlay.id = 'modal-overlay';
    modalOverlay.innerHTML = `<div class="modal" id="modal-content"></div>`;
    document.body.appendChild(modalOverlay);

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
        closeModal();
      }
    });
  }
}

/**
 * Show a modal with custom content
 */
export function showModal({ title, body, footer, width }) {
  ensureOverlay();
  const content = document.getElementById('modal-content');

  if (width) content.style.maxWidth = width;
  else content.style.maxWidth = '500px';

  content.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">${title}</h3>
      <button class="modal-close" id="modal-close-btn">✕</button>
    </div>
    <div class="modal-body">${body}</div>
    ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
  `;

  document.getElementById('modal-close-btn').addEventListener('click', closeModal);

  requestAnimationFrame(() => {
    modalOverlay.classList.add('active');
  });

  return content;
}

/**
 * Close the modal
 */
export function closeModal() {
  if (modalOverlay) {
    modalOverlay.classList.remove('active');
  }
}

/**
 * Show confirmation modal
 */
export function showConfirm({ title, message, confirmText = 'Xác nhận', cancelText = 'Hủy', onConfirm }) {
  const content = showModal({
    title,
    body: `<p style="color: var(--text-secondary); line-height: 1.6;">${message}</p>`,
    footer: `
      <button class="btn btn-secondary" id="modal-cancel">${cancelText}</button>
      <button class="btn btn-primary" id="modal-confirm">${confirmText}</button>
    `
  });

  content.querySelector('#modal-cancel').addEventListener('click', closeModal);
  content.querySelector('#modal-confirm').addEventListener('click', () => {
    closeModal();
    if (onConfirm) onConfirm();
  });
}
