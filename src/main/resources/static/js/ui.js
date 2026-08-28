/**
 * UI Utilities - Helpers for rendering avatars, modals, toasts, dates, and view transitions
 */

const UI = {
  // Toast notifications
  showToast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'danger' || type === 'error') icon = '❌';
    if (type === 'warning') icon = '⚠️';

    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <span>${icon}</span>
        <span>${message}</span>
      </div>
      <button style="background:none; border:none; cursor:pointer; color:#64748b; font-size:1rem;" onclick="this.parentElement.remove()">✕</button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }
    }, duration);
  },

  // Modal Dialogs
  showModal({ title, content, confirmText = 'Confirm', confirmClass = 'btn-primary', onConfirm, onCancel }) {
    const backdrop = document.getElementById('app-modal-backdrop');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const modalFooter = document.getElementById('modal-footer');

    if (!backdrop) return;

    modalTitle.textContent = title || 'Confirm';
    modalBody.innerHTML = typeof content === 'string' ? content : '';

    modalFooter.innerHTML = `
      <button class="btn btn-secondary btn-sm" id="modal-cancel-btn">Cancel</button>
      <button class="btn ${confirmClass} btn-sm" id="modal-confirm-btn">${confirmText}</button>
    `;

    const cancelBtn = document.getElementById('modal-cancel-btn');
    const confirmBtn = document.getElementById('modal-confirm-btn');

    const closeModal = () => {
      backdrop.classList.remove('show');
    };

    cancelBtn.onclick = () => {
      closeModal();
      if (onCancel) onCancel();
    };

    confirmBtn.onclick = () => {
      closeModal();
      if (onConfirm) onConfirm();
    };

    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeModal();
    };

    backdrop.classList.add('show');
  },

  confirm(title, message, onConfirm) {
    this.showModal({
      title,
      content: `<p style="color: var(--text-main); font-size: 0.95rem;">${message}</p>`,
      confirmText: 'Remove',
      confirmClass: 'btn-danger',
      onConfirm
    });
  },

  // Avatar generation with initials & consistent colors
  getAvatarColor(name = 'User') {
    const colors = [
      'linear-gradient(135deg, #7c6ee6, #a78bfa)',
      'linear-gradient(135deg, #38bdf8, #818cf8)',
      'linear-gradient(135deg, #34d399, #10b981)',
      'linear-gradient(135deg, #fb923c, #f472b6)',
      'linear-gradient(135deg, #f472b6, #fb7185)',
      'linear-gradient(135deg, #fbbf24, #f59e0b)',
      'linear-gradient(135deg, #22d3ee, #60a5fa)'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  },

  getInitials(name = 'U') {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  },

  renderAvatar(user, sizeClass = '') {
    if (!user) {
      return `<div class="avatar ${sizeClass}" style="background: #94a3b8;">?</div>`;
    }

    const name = user.name || user.username || 'User';
    const initials = this.getInitials(name);
    const bg = this.getAvatarColor(name);

    if (user.profilePicture && user.profilePicture.startsWith('http')) {
      return `
        <div class="avatar ${sizeClass}" style="background-image: url('${user.profilePicture}');">
        </div>
      `;
    }

    return `
      <div class="avatar ${sizeClass}" style="background: ${bg};">
        ${initials}
      </div>
    `;
  },

  // Date Formatting
  formatTime(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  },

  formatDate(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  },

  formatRelative(isoString) {
    if (!isoString) return '';
    const now = new Date();
    const date = new Date(isoString);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return this.formatDate(isoString);
  },

  isOnline(lastSeenIso) {
    if (!lastSeenIso) return false;
    const date = new Date(lastSeenIso);
    const diffMs = new Date() - date;
    return diffMs < 5 * 60 * 1000; // within 5 minutes
  },

  // View Switching
  switchView(viewName) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active-view'));
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));

    const target = document.getElementById(`${viewName}-view`);
    if (target) {
      target.classList.add('active-view');
    }

    const activeNav = document.querySelector(`.nav-link[data-view="${viewName}"]`);
    if (activeNav) {
      activeNav.classList.add('active');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  updateBadge(badgeId, count) {
    const el = document.getElementById(badgeId);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 99 ? '99+' : count;
      el.style.display = 'inline-flex';
    } else {
      el.textContent = '0';
      el.style.display = 'none';
    }
  }
};
