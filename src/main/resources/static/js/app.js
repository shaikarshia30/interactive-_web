/**
 * Main Application Coordinator - SPA Routing, View Loaders, Poller, and Event Listeners
 */

const App = {
  currentUser: null,
  globalPollTimer: null,
  searchDebounceTimer: null,

  async init() {
    Auth.init();
    Chat.init();
    this.bindGlobalEvents();

    if (API.isAuthenticated()) {
      try {
        const res = await API.auth.getMe();
        this.currentUser = res.data;
        API.setCurrentUser(this.currentUser);
        this.onLoginSuccess();
      } catch (err) {
        API.clearAuth();
        this.onLogout();
      }
    } else {
      this.onLogout();
    }

    // Initialize hash routing
    window.addEventListener('hashchange', () => this.handleRoute());
    this.handleRoute();
  },

  bindGlobalEvents() {
    // Top header search input
    const headerSearch = document.getElementById('global-search-input');
    if (headerSearch) {
      headerSearch.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(this.searchDebounceTimer);
        this.searchDebounceTimer = setTimeout(() => {
          if (query.length > 0) {
            window.location.hash = `#search?q=${encodeURIComponent(query)}`;
          }
        }, 300);
      });

      headerSearch.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const query = e.target.value.trim();
          if (query) {
            window.location.hash = `#search?q=${encodeURIComponent(query)}`;
          }
        }
      });
    }

    // User profile dropdown toggle
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userDropdown = document.getElementById('user-dropdown-menu');
    if (userMenuBtn && userDropdown) {
      userMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userDropdown.classList.toggle('show');
      });
      document.addEventListener('click', () => {
        userDropdown.classList.remove('show');
      });
    }

    // Notifications dropdown toggle
    const notifBtn = document.getElementById('notifications-nav-btn');
    const notifDropdown = document.getElementById('notifications-dropdown-menu');
    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        notifDropdown.classList.toggle('show');
        if (notifDropdown.classList.contains('show')) {
          this.loadNotificationsDropdown();
        }
      });
      document.addEventListener('click', () => {
        notifDropdown.classList.remove('show');
      });
    }

    // Requests tabs
    const incomingTabBtn = document.getElementById('tab-incoming-requests');
    const outgoingTabBtn = document.getElementById('tab-outgoing-requests');
    if (incomingTabBtn && outgoingTabBtn) {
      incomingTabBtn.addEventListener('click', () => this.switchRequestsTab('incoming'));
      outgoingTabBtn.addEventListener('click', () => this.switchRequestsTab('outgoing'));
    }

    // Profile forms
    const editProfileForm = document.getElementById('edit-profile-form');
    if (editProfileForm) {
      editProfileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleProfileUpdate();
      });
    }

    const changePasswordForm = document.getElementById('change-password-form');
    if (changePasswordForm) {
      changePasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleChangePassword();
      });
    }
  },

  onLoginSuccess() {
    this.currentUser = API.getCurrentUser();
    document.body.classList.add('logged-in');
    document.body.classList.remove('logged-out');

    const appHeader = document.querySelector('.app-header');
    if (appHeader) appHeader.style.display = 'block';

    // Update user display in header
    const headerName = document.getElementById('header-user-name');
    const headerAvatar = document.getElementById('header-user-avatar');
    if (headerName) headerName.textContent = this.currentUser.name;
    if (headerAvatar) headerAvatar.innerHTML = UI.renderAvatar(this.currentUser, 'avatar-sm');

    // Start background poller
    this.startGlobalPolling();
    this.refreshBadges();
  },

  onLogout() {
    this.currentUser = null;
    document.body.classList.remove('logged-in');
    document.body.classList.add('logged-out');

    const appHeader = document.querySelector('.app-header');
    if (appHeader) appHeader.style.display = 'none';

    this.stopPolling();
  },

  handleRoute() {
    const hash = window.location.hash || '#dashboard';

    if (!API.isAuthenticated()) {
      if (hash === '#register') {
        Auth.showAuthTab('register');
      } else {
        Auth.showAuthTab('login');
      }
      UI.switchView('auth');
      return;
    }

    // If authenticated and on #login or #register, redirect to #dashboard
    if (hash === '#login' || hash === '#register' || hash === '' || hash === '#') {
      window.location.hash = '#dashboard';
      return;
    }

    // Parse route
    if (hash.startsWith('#chat')) {
      UI.switchView('chat');
      const parts = hash.split('/');
      const friendId = parts[1] ? Number(parts[1]) : null;
      Chat.loadChatView(friendId);
    } else if (hash.startsWith('#search')) {
      UI.switchView('search');
      const params = new URLSearchParams(hash.split('?')[1] || '');
      const query = params.get('q') || '';
      const input = document.getElementById('search-page-input');
      if (input) input.value = query;
      this.loadSearchPage(query);
    } else if (hash.startsWith('#friends')) {
      UI.switchView('friends');
      this.loadFriendsView();
    } else if (hash.startsWith('#requests')) {
      UI.switchView('requests');
      this.loadRequestsView();
    } else if (hash.startsWith('#profile')) {
      UI.switchView('profile');
      const parts = hash.split('/');
      const userId = parts[1] ? Number(parts[1]) : (this.currentUser ? this.currentUser.id : null);
      this.loadProfileView(userId);
    } else {
      // Default: #dashboard
      UI.switchView('dashboard');
      this.loadDashboardView();
    }
  },

  // --------------------------------------------------------------------------
  // Dashboard Loader
  // --------------------------------------------------------------------------
  async loadDashboardView() {
    if (!this.currentUser) return;

    // Welcome banner
    const banner = document.getElementById('dashboard-welcome');
    if (banner) {
      banner.innerHTML = `
        <div class="welcome-info">
          ${UI.renderAvatar(this.currentUser, 'avatar-lg')}
          <div>
            <h2 style="color: #fff; margin-bottom: 4px;">Welcome, ${this.currentUser.name}!</h2>
            <p style="color: rgba(255,255,255,0.9); font-size: 0.9rem;">@${this.currentUser.username} • Let's connect with friends</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <a href="#search" class="btn btn-secondary btn-sm" style="background: rgba(255,255,255,0.2); color: #fff; border: 1px solid rgba(255,255,255,0.3);">🔍 Find People</a>
          <a href="#chat" class="btn btn-secondary btn-sm" style="background: #fff; color: var(--primary);">💬 Messages</a>
        </div>
      `;
    }

    try {
      // Load friends, requests, and conversations concurrently
      const [friendsRes, requestsRes, convsRes] = await Promise.all([
        API.friends.getAll().catch(() => ({ data: [] })),
        API.friends.getRequests().catch(() => ({ data: { incoming: [], outgoing: [] } })),
        API.messages.getConversations().catch(() => ({ data: [] }))
      ]);

      const friends = friendsRes.data || [];
      const incoming = (requestsRes.data && requestsRes.data.incoming) || [];
      const convs = convsRes.data || [];

      // Update stat counters
      document.getElementById('dash-stat-friends').textContent = friends.length;
      document.getElementById('dash-stat-requests').textContent = incoming.length;

      let totalUnread = 0;
      convs.forEach(c => totalUnread += (c.unreadCount || 0));
      document.getElementById('dash-stat-messages').textContent = totalUnread;

      // Render recent conversations preview
      const convsEl = document.getElementById('dash-recent-chats');
      if (convsEl) {
        if (convs.length === 0) {
          convsEl.innerHTML = `
            <div class="empty-state" style="padding: 20px;">
              <p style="font-size: 0.85rem;">No recent messages. Start chatting with your friends!</p>
            </div>
          `;
        } else {
          convsEl.innerHTML = convs.slice(0, 5).map(c => `
            <div class="conversation-item" onclick="window.location.hash='#chat/${c.friend.id}'">
              <div style="position: relative;">
                ${UI.renderAvatar(c.friend, 'avatar-sm')}
                <span class="${UI.isOnline(c.friend.lastSeen) ? 'online-dot' : 'offline-dot'}"></span>
              </div>
              <div class="conversation-preview">
                <div class="conversation-name-time">
                  <span class="conversation-name">${c.friend.name}</span>
                  <span class="conversation-time">${c.lastMessage ? UI.formatRelative(c.lastMessage.createdAt) : ''}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span class="conversation-last-msg">${c.lastMessage ? (c.lastMessage.isOutgoing ? 'You: ' : '') + c.lastMessage.content : ''}</span>
                  ${c.unreadCount > 0 ? `<span class="badge badge-count">${c.unreadCount}</span>` : ''}
                </div>
              </div>
            </div>
          `).join('');
        }
      }

      // Render pending requests preview
      const reqsEl = document.getElementById('dash-pending-requests');
      if (reqsEl) {
        if (incoming.length === 0) {
          reqsEl.innerHTML = `
            <div class="empty-state" style="padding: 20px;">
              <p style="font-size: 0.85rem;">No pending friend requests.</p>
            </div>
          `;
        } else {
          reqsEl.innerHTML = incoming.slice(0, 4).map(req => `
            <div class="request-list-item" style="padding: 10px 12px; margin-bottom: 8px;">
              <div style="display: flex; align-items: center; gap: 10px;">
                ${UI.renderAvatar(req.sender, 'avatar-sm')}
                <div>
                  <div style="font-weight: 600; font-size: 0.88rem;">${req.sender.name}</div>
                  <div style="font-size: 0.75rem; color: var(--text-muted);">@${req.sender.username}</div>
                </div>
              </div>
              <div style="display: flex; gap: 6px;">
                <button class="btn btn-primary btn-sm" onclick="App.acceptFriendRequest(${req.id})">Accept</button>
                <button class="btn btn-secondary btn-sm" onclick="App.rejectFriendRequest(${req.id})">✕</button>
              </div>
            </div>
          `).join('');
        }
      }

      // Render friends preview list
      const friendsEl = document.getElementById('dash-friends-preview');
      if (friendsEl) {
        if (friends.length === 0) {
          friendsEl.innerHTML = `
            <div class="empty-state" style="padding: 20px;">
              <p style="font-size: 0.85rem;">You haven't added any friends yet.</p>
              <a href="#search" class="btn btn-primary btn-sm" style="margin-top: 8px;">Search Users</a>
            </div>
          `;
        } else {
          friendsEl.innerHTML = friends.slice(0, 6).map(f => `
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--border-color);">
              <div style="display: flex; align-items: center; gap: 10px;">
                <div style="position: relative;">
                  ${UI.renderAvatar(f.friend, 'avatar-sm')}
                  <span class="${f.isOnline ? 'online-dot' : 'offline-dot'}"></span>
                </div>
                <div>
                  <div style="font-weight: 600; font-size: 0.88rem;">${f.friend.name}</div>
                  <div style="font-size: 0.75rem; color: var(--text-muted);">${f.isOnline ? 'Online' : 'Offline'}</div>
                </div>
              </div>
              <button class="btn btn-secondary btn-sm" onclick="window.location.hash='#chat/${f.friend.id}'">Message</button>
            </div>
          `).join('');
        }
      }
    } catch (err) {
      console.error('Error loading dashboard:', err);
    }
  },

  // --------------------------------------------------------------------------
  // Search Users
  // --------------------------------------------------------------------------
  async loadSearchPage(query = '') {
    const grid = document.getElementById('search-results-grid');
    if (!grid) return;

    if (!query) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">🔍</div>
          <h3>Find People</h3>
          <p>Search registered users by their name or username.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 30px;">Searching users...</div>';

    try {
      const res = await API.users.search(query);
      const users = res.data || [];

      if (users.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <div class="empty-state-icon">🤷</div>
            <h3>No users found</h3>
            <p>No registered user matches "${query}". Try searching with a different name.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = users.map(user => this.renderUserCard(user)).join('');
    } catch (err) {
      grid.innerHTML = `<div style="grid-column: 1/-1; color: var(--danger); text-align: center;">${err.message}</div>`;
    }
  },

  renderUserCard(user) {
    const isOnline = UI.isOnline(user.lastSeen);
    let actionBtnHtml = '';

    switch (user.relationshipStatus) {
      case 'SELF':
        actionBtnHtml = `<span class="badge badge-primary">(You)</span>`;
        break;
      case 'FRIENDS':
        actionBtnHtml = `
          <span class="badge badge-success">✓ Friends</span>
          <button class="btn btn-primary btn-sm" onclick="window.location.hash='#chat/${user.id}'">Message</button>
        `;
        break;
      case 'PENDING_SENT':
        actionBtnHtml = `
          <button class="btn btn-secondary btn-sm" onclick="App.cancelFriendRequest(${user.requestId})">Cancel Request</button>
          <span class="badge badge-warning">Pending</span>
        `;
        break;
      case 'PENDING_RECEIVED':
        actionBtnHtml = `
          <button class="btn btn-success btn-sm" onclick="App.acceptFriendRequest(${user.requestId})">Accept</button>
          <button class="btn btn-secondary btn-sm" onclick="App.rejectFriendRequest(${user.requestId})">Reject</button>
        `;
        break;
      default:
        actionBtnHtml = `
          <button class="btn btn-primary btn-sm" onclick="App.sendFriendRequest(${user.id}, this)">+ Add Friend</button>
        `;
        break;
    }

    return `
      <div class="user-item-card" id="user-card-${user.id}">
        <div class="user-item-header">
          <div style="position: relative;">
            ${UI.renderAvatar(user, 'avatar-lg')}
            <span class="${isOnline ? 'online-dot' : 'offline-dot'}"></span>
          </div>
          <div class="user-item-info">
            <div class="user-item-name">${user.name}</div>
            <div class="user-item-username">@${user.username}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 2px;">
              ${isOnline ? '🟢 Online' : `Active ${UI.formatRelative(user.lastSeen)}`}
            </div>
          </div>
        </div>
        ${user.bio ? `<div class="user-item-bio">${user.bio}</div>` : ''}
        <div class="user-item-actions">
          ${actionBtnHtml}
          <button class="btn btn-secondary btn-sm" style="margin-left: auto;" onclick="App.viewUserProfile(${user.id})">Profile</button>
        </div>
      </div>
    `;
  },

  // --------------------------------------------------------------------------
  // Friends View
  // --------------------------------------------------------------------------
  async loadFriendsView() {
    const grid = document.getElementById('friends-grid');
    const countEl = document.getElementById('friends-total-count');
    if (!grid) return;

    grid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 30px;">Loading friends...</div>';

    try {
      const res = await API.friends.getAll();
      const friends = res.data || [];

      if (countEl) countEl.textContent = `(${friends.length})`;

      if (friends.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <div class="empty-state-icon">👥</div>
            <h3>No Friends Yet</h3>
            <p>You haven't connected with anyone yet. Search for friends to get started!</p>
            <a href="#search" class="btn btn-primary" style="margin-top: 16px;">🔍 Find People</a>
          </div>
        `;
        return;
      }

      grid.innerHTML = friends.map(f => {
        const u = f.friend;
        const isOnline = UI.isOnline(u.lastSeen);

        return `
          <div class="user-item-card" id="friend-card-${u.id}">
            <div class="user-item-header">
              <div style="position: relative;">
                ${UI.renderAvatar(u, 'avatar-lg')}
                <span class="${isOnline ? 'online-dot' : 'offline-dot'}"></span>
              </div>
              <div class="user-item-info">
                <div class="user-item-name">${u.name}</div>
                <div class="user-item-username">@${u.username}</div>
                <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 2px;">
                  ${isOnline ? '🟢 Online' : `Active ${UI.formatRelative(u.lastSeen)}`}
                </div>
              </div>
            </div>
            ${u.bio ? `<div class="user-item-bio">${u.bio}</div>` : ''}
            <div class="user-item-actions">
              <button class="btn btn-primary btn-sm" onclick="window.location.hash='#chat/${u.id}'">💬 Message</button>
              <button class="btn btn-danger-outline btn-sm" style="margin-left: auto;" onclick="App.confirmRemoveFriend(${u.id}, '${u.name}')">Remove</button>
            </div>
          </div>
        `;
      }).join('');
    } catch (err) {
      grid.innerHTML = `<div style="grid-column: 1/-1; color: var(--danger); text-align: center;">${err.message}</div>`;
    }
  },

  confirmRemoveFriend(userId, userName) {
    UI.confirm(
      'Remove Friend',
      `Are you sure you want to remove <strong>${userName}</strong> from your friends? Messaging with this user will be disabled until you reconnect.`,
      async () => {
        try {
          await API.friends.removeFriend(userId);
          UI.showToast(`Removed ${userName} from friends`, 'info');
          this.loadFriendsView();
          this.refreshBadges();
        } catch (err) {
          UI.showToast(err.message, 'danger');
        }
      }
    );
  },

  // --------------------------------------------------------------------------
  // Requests View
  // --------------------------------------------------------------------------
  switchRequestsTab(tab) {
    const incBtn = document.getElementById('tab-incoming-requests');
    const outBtn = document.getElementById('tab-outgoing-requests');
    const incSection = document.getElementById('incoming-requests-section');
    const outSection = document.getElementById('outgoing-requests-section');

    if (tab === 'incoming') {
      incBtn.classList.add('active');
      outBtn.classList.remove('active');
      incSection.style.display = 'block';
      outSection.style.display = 'none';
    } else {
      incBtn.classList.remove('active');
      outBtn.classList.add('active');
      incSection.style.display = 'none';
      outSection.style.display = 'block';
    }
  },

  async loadRequestsView() {
    const incomingList = document.getElementById('incoming-requests-list');
    const outgoingList = document.getElementById('outgoing-requests-list');

    try {
      const res = await API.friends.getRequests();
      const incoming = (res.data && res.data.incoming) || [];
      const outgoing = (res.data && res.data.outgoing) || [];

      // Update tab badge
      const badge = document.getElementById('incoming-req-badge');
      if (badge) {
        if (incoming.length > 0) {
          badge.textContent = incoming.length;
          badge.style.display = 'inline-flex';
        } else {
          badge.style.display = 'none';
        }
      }

      // Render incoming
      if (incomingList) {
        if (incoming.length === 0) {
          incomingList.innerHTML = `
            <div class="empty-state">
              <div class="empty-state-icon">📥</div>
              <h3>No Incoming Requests</h3>
              <p>When someone sends you a friend request, it will appear here.</p>
            </div>
          `;
        } else {
          incomingList.innerHTML = incoming.map(req => `
            <div class="request-list-item" id="req-item-${req.id}">
              <div style="display: flex; align-items: center; gap: 14px;">
                ${UI.renderAvatar(req.sender, 'avatar')}
                <div>
                  <div style="font-weight: 600;">${req.sender.name}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted);">@${req.sender.username} • Received ${UI.formatRelative(req.createdAt)}</div>
                </div>
              </div>
              <div style="display: flex; gap: 8px;">
                <button class="btn btn-primary btn-sm" onclick="App.acceptFriendRequest(${req.id})">Accept</button>
                <button class="btn btn-secondary btn-sm" onclick="App.rejectFriendRequest(${req.id})">Reject</button>
              </div>
            </div>
          `).join('');
        }
      }

      // Render outgoing
      if (outgoingList) {
        if (outgoing.length === 0) {
          outgoingList.innerHTML = `
            <div class="empty-state">
              <div class="empty-state-icon">📤</div>
              <h3>No Outgoing Requests</h3>
              <p>You haven't sent any pending friend requests.</p>
            </div>
          `;
        } else {
          outgoingList.innerHTML = outgoing.map(req => `
            <div class="request-list-item" id="req-item-${req.id}">
              <div style="display: flex; align-items: center; gap: 14px;">
                ${UI.renderAvatar(req.receiver, 'avatar')}
                <div>
                  <div style="font-weight: 600;">${req.receiver.name}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted);">@${req.receiver.username} • Sent ${UI.formatRelative(req.createdAt)}</div>
                </div>
              </div>
              <div>
                <button class="btn btn-secondary btn-sm" onclick="App.cancelFriendRequest(${req.id})">Cancel Request</button>
              </div>
            </div>
          `).join('');
        }
      }
    } catch (err) {
      console.error('Error loading requests:', err);
    }
  },

  // --------------------------------------------------------------------------
  // Request Actions
  // --------------------------------------------------------------------------
  async sendFriendRequest(userId, btnElement) {
    try {
      if (btnElement) {
        btnElement.disabled = true;
        btnElement.innerHTML = 'Sending...';
      }
      const res = await API.friends.sendRequest(userId);
      UI.showToast('Friend request sent successfully!', 'success');
      this.handleRoute(); // Refresh current view
      this.refreshBadges();
    } catch (err) {
      UI.showToast(err.message, 'danger');
      if (btnElement) {
        btnElement.disabled = false;
        btnElement.innerHTML = '+ Add Friend';
      }
    }
  },

  async acceptFriendRequest(requestId) {
    try {
      const res = await API.friends.acceptRequest(requestId);
      UI.showToast(`Accepted friend request! You are now friends.`, 'success');
      this.handleRoute();
      this.refreshBadges();
    } catch (err) {
      UI.showToast(err.message, 'danger');
    }
  },

  async rejectFriendRequest(requestId) {
    try {
      await API.friends.rejectRequest(requestId);
      UI.showToast('Friend request rejected', 'info');
      this.handleRoute();
      this.refreshBadges();
    } catch (err) {
      UI.showToast(err.message, 'danger');
    }
  },

  async cancelFriendRequest(requestId) {
    try {
      await API.friends.cancelRequest(requestId);
      UI.showToast('Friend request cancelled', 'info');
      this.handleRoute();
      this.refreshBadges();
    } catch (err) {
      UI.showToast(err.message, 'danger');
    }
  },

  // --------------------------------------------------------------------------
  // Profile View & Management
  // --------------------------------------------------------------------------
  async loadProfileView(userId) {
    const cardEl = document.getElementById('profile-info-card');
    if (!cardEl) return;

    cardEl.innerHTML = '<div style="text-align:center; padding: 30px;">Loading profile...</div>';

    try {
      const res = await API.users.getProfile(userId);
      const user = res.data;

      const isSelf = this.currentUser && this.currentUser.id === user.id;

      cardEl.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; text-align: center; gap: 16px;">
          ${UI.renderAvatar(user, 'avatar-xl')}
          <div>
            <h2 style="margin: 0;">${user.name}</h2>
            <p style="color: var(--text-muted); font-size: 0.9rem;">@${user.username}</p>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">${user.email}</p>
          </div>
          ${user.bio ? `<p style="color: var(--text-main); font-size: 0.95rem; max-width: 400px;">${user.bio}</p>` : ''}
          <div style="display: flex; gap: 24px; padding: 16px 24px; background: var(--bg-input); border-radius: var(--radius-md); width: 100%; justify-content: space-around;">
            <div>
              <div style="font-size: 1.3rem; font-weight: 700;">${user.friendsCount}</div>
              <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Friends</div>
            </div>
            <div>
              <div style="font-size: 0.95rem; font-weight: 600; margin-top: 4px;">${UI.formatDate(user.createdAt)}</div>
              <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Joined</div>
            </div>
          </div>
          ${!isSelf ? `
            <div style="margin-top: 12px; width: 100%;">
              ${user.relationshipStatus === 'FRIENDS' 
                ? `<button class="btn btn-primary btn-block" onclick="window.location.hash='#chat/${user.id}'">💬 Send Message</button>` 
                : `<button class="btn btn-secondary btn-block" onclick="App.loadSearchPage('${user.username}')">Relationship: ${user.relationshipStatus}</button>`}
            </div>
          ` : ''}
        </div>
      `;

      // Fill edit form if self
      const editSection = document.getElementById('profile-edit-section');
      if (editSection) {
        if (isSelf) {
          editSection.style.display = 'block';
          document.getElementById('edit-name').value = user.name || '';
          document.getElementById('edit-email').value = user.email || '';
          document.getElementById('edit-bio').value = user.bio || '';
          document.getElementById('edit-avatar-url').value = user.profilePicture || '';
        } else {
          editSection.style.display = 'none';
        }
      }
    } catch (err) {
      cardEl.innerHTML = `<div style="color: var(--danger); text-align: center;">${err.message}</div>`;
    }
  },

  viewUserProfile(userId) {
    window.location.hash = `#profile/${userId}`;
  },

  async handleProfileUpdate() {
    const name = document.getElementById('edit-name').value.trim();
    const email = document.getElementById('edit-email').value.trim();
    const bio = document.getElementById('edit-bio').value.trim();
    const profilePicture = document.getElementById('edit-avatar-url').value.trim();
    const submitBtn = document.getElementById('edit-profile-submit-btn');

    try {
      if (submitBtn) submitBtn.disabled = true;

      const res = await API.users.updateProfile({ name, email, bio, profilePicture });
      this.currentUser = res.data;
      API.setCurrentUser(this.currentUser);

      UI.showToast('Profile updated successfully!', 'success');
      this.onLoginSuccess(); // Refresh header user info
      this.loadProfileView(this.currentUser.id);
    } catch (err) {
      UI.showToast(err.message, 'danger');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  },

  async handleChangePassword() {
    const currentPassword = document.getElementById('pwd-current').value;
    const newPassword = document.getElementById('pwd-new').value;
    const confirmPassword = document.getElementById('pwd-confirm').value;
    const submitBtn = document.getElementById('change-pwd-submit-btn');

    if (newPassword !== confirmPassword) {
      UI.showToast('New passwords do not match', 'danger');
      return;
    }

    if (newPassword.length < 6) {
      UI.showToast('New password must be at least 6 characters long', 'danger');
      return;
    }

    try {
      if (submitBtn) submitBtn.disabled = true;

      await API.users.changePassword({ currentPassword, newPassword, confirmPassword });
      UI.showToast('Password changed successfully!', 'success');
      document.getElementById('change-password-form').reset();
    } catch (err) {
      UI.showToast(err.message, 'danger');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  },

  // --------------------------------------------------------------------------
  // Notifications
  // --------------------------------------------------------------------------
  async loadNotificationsDropdown() {
    const listEl = document.getElementById('notifications-list-container');
    if (!listEl) return;

    listEl.innerHTML = '<div style="padding: 16px; text-align: center; color: var(--text-muted);">Loading notifications...</div>';

    try {
      const res = await API.notifications.getAll();
      const notifs = res.data || [];

      if (notifs.length === 0) {
        listEl.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 0.85rem;">No notifications yet</div>';
        return;
      }

      listEl.innerHTML = notifs.slice(0, 10).map(n => `
        <div class="notification-item ${!n.read ? 'unread' : ''}" onclick="App.handleNotificationClick(${n.id}, '${n.type}', ${n.actorId || n.referenceId})">
          <div style="font-size: 1.2rem;">
            ${n.type === 'FRIEND_REQUEST' ? '👋' : n.type === 'FRIEND_ACCEPT' ? '🤝' : '💬'}
          </div>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 0.85rem; color: var(--text-main);">${n.content}</div>
            <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 2px;">${UI.formatRelative(n.createdAt)}</div>
          </div>
          ${!n.read ? '<span style="width: 8px; height: 8px; border-radius: 50%; background: var(--primary);"></span>' : ''}
        </div>
      `).join('');
    } catch (err) {
      listEl.innerHTML = `<div style="padding: 16px; color: var(--danger); font-size: 0.85rem;">${err.message}</div>`;
    }
  },

  async handleNotificationClick(notifId, type, targetId) {
    try {
      await API.notifications.markAsRead(notifId).catch(() => {});
      this.refreshBadges();

      if (type === 'FRIEND_REQUEST') {
        window.location.hash = '#requests';
      } else if (type === 'FRIEND_ACCEPT') {
        window.location.hash = '#friends';
      } else if (type === 'NEW_MESSAGE') {
        window.location.hash = targetId ? `#chat/${targetId}` : '#chat';
      }
    } catch (err) {
      console.error(err);
    }
  },

  async markAllNotificationsRead() {
    try {
      await API.notifications.markAllAsRead();
      UI.showToast('All notifications marked as read', 'info');
      this.loadNotificationsDropdown();
      this.refreshBadges();
    } catch (err) {
      UI.showToast(err.message, 'danger');
    }
  },

  // --------------------------------------------------------------------------
  // Global Badges & Poller
  // --------------------------------------------------------------------------
  async refreshBadges() {
    if (!API.isAuthenticated()) return;

    try {
      const [reqRes, notifRes, convsRes] = await Promise.all([
        API.friends.getRequests().catch(() => ({ data: { incoming: [] } })),
        API.notifications.getUnreadCount().catch(() => ({ data: { unreadCount: 0 } })),
        API.messages.getConversations().catch(() => ({ data: [] }))
      ]);

      const incomingCount = (reqRes.data && reqRes.data.incoming && reqRes.data.incoming.length) || 0;
      const unreadNotifCount = (notifRes.data && notifRes.data.unreadCount) || 0;

      let unreadMsgCount = 0;
      (convsRes.data || []).forEach(c => unreadMsgCount += (c.unreadCount || 0));

      UI.updateBadge('nav-requests-badge', incomingCount);
      UI.updateBadge('nav-notifications-badge', unreadNotifCount);
      UI.updateBadge('nav-chat-badge', unreadMsgCount);
    } catch (err) {
      // Ignored during polling
    }
  },

  startGlobalPolling() {
    this.stopPolling();
    this.globalPollTimer = setInterval(() => {
      this.refreshBadges();
    }, 4000);
  },

  stopPolling() {
    if (this.globalPollTimer) {
      clearInterval(this.globalPollTimer);
      this.globalPollTimer = null;
    }
    Chat.stopPolling();
  }
};

// Initialize Application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
