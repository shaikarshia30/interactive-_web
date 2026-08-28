/**
 * Chat Module - Handles 1-to-1 Private Messaging, Conversation History, and Auto-scroll
 */

const Chat = {
  activeFriendId: null,
  activeFriendUser: null,
  pollTimer: null,
  conversations: [],
  currentMessages: [],

  init() {
    this.bindEvents();
  },

  bindEvents() {
    const sendBtn = document.getElementById('chat-send-btn');
    const input = document.getElementById('chat-message-input');

    if (sendBtn && input) {
      sendBtn.addEventListener('click', () => this.sendMessage());
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.sendMessage();
        }
      });
    }

    const backBtn = document.getElementById('chat-mobile-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        document.querySelector('.chat-sidebar').classList.remove('hide-mobile');
        document.querySelector('.chat-main').classList.add('hide-mobile');
        this.activeFriendId = null;
      });
    }

    const filterInput = document.getElementById('chat-search-friends');
    if (filterInput) {
      filterInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        document.querySelectorAll('.conversation-item').forEach(item => {
          const name = item.dataset.friendName.toLowerCase();
          const username = item.dataset.friendUsername.toLowerCase();
          if (name.includes(query) || username.includes(query)) {
            item.style.display = 'flex';
          } else {
            item.style.display = 'none';
          }
        });
      });
    }
  },

  async loadChatView(targetFriendId = null) {
    await this.loadConversations();

    if (targetFriendId) {
      this.openChatWithUser(targetFriendId);
    } else if (this.conversations.length > 0 && !this.activeFriendId) {
      // Default to the first conversation partner
      this.openChatWithUser(this.conversations[0].friend.id);
    } else if (this.activeFriendId) {
      this.openChatWithUser(this.activeFriendId);
    } else {
      this.renderEmptyChat();
    }
  },

  async loadConversations() {
    const listEl = document.getElementById('chat-conversations-list');
    if (!listEl) return;

    try {
      // First get all friends so user can chat even if no prior messages exist
      const friendsRes = await API.friends.getAll();
      const friends = friendsRes.data || [];

      // Also get recent conversation threads
      const convsRes = await API.messages.getConversations();
      const convMap = new Map();
      (convsRes.data || []).forEach(c => convMap.set(c.friend.id, c));

      // Merge friends into conversation list
      this.conversations = friends.map(f => {
        const existingConv = convMap.get(f.friend.id);
        return {
          friend: f.friend,
          isOnline: f.isOnline,
          unreadCount: f.unreadMessagesCount || (existingConv ? existingConv.unreadCount : 0),
          lastMessage: existingConv ? existingConv.lastMessage : null
        };
      });

      // Sort by recent message or friend name
      this.conversations.sort((a, b) => {
        if (a.lastMessage && b.lastMessage) {
          return new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt);
        }
        if (a.lastMessage) return -1;
        if (b.lastMessage) return 1;
        return (a.friend.name || '').localeCompare(b.friend.name || '');
      });

      if (this.conversations.length === 0) {
        listEl.innerHTML = `
          <div class="empty-state" style="padding: 24px 16px;">
            <p style="font-size: 0.85rem; color: var(--text-muted);">No friends yet.<br><a href="#search" style="color: var(--primary); font-weight:600;">Find people</a> to connect!</p>
          </div>
        `;
        return;
      }

      listEl.innerHTML = this.conversations.map(c => {
        const isOnline = UI.isOnline(c.friend.lastSeen);
        const isActive = this.activeFriendId && this.activeFriendId === c.friend.id;
        const lastSnippet = c.lastMessage 
          ? (c.lastMessage.isOutgoing ? 'You: ' : '') + c.lastMessage.content 
          : 'Start a conversation';
        const timeFormatted = c.lastMessage ? UI.formatRelative(c.lastMessage.createdAt) : '';

        return `
          <div class="conversation-item ${isActive ? 'active' : ''}" 
               data-friend-id="${c.friend.id}" 
               data-friend-name="${c.friend.name}"
               data-friend-username="${c.friend.username}"
               onclick="Chat.openChatWithUser(${c.friend.id})">
            <div style="position: relative;">
              ${UI.renderAvatar(c.friend, 'avatar-sm')}
              <span class="${isOnline ? 'online-dot' : 'offline-dot'}"></span>
            </div>
            <div class="conversation-preview">
              <div class="conversation-name-time">
                <span class="conversation-name">${c.friend.name}</span>
                <span class="conversation-time">${timeFormatted}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span class="conversation-last-msg">${lastSnippet}</span>
                ${c.unreadCount > 0 ? `<span class="badge badge-count">${c.unreadCount}</span>` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('');

    } catch (err) {
      console.error('Error loading conversations:', err);
    }
  },

  async openChatWithUser(friendId) {
    this.activeFriendId = friendId;

    // Highlight active in sidebar
    document.querySelectorAll('.conversation-item').forEach(el => {
      if (Number(el.dataset.friendId) === Number(friendId)) {
        el.classList.add('active');
        // Clear unread badge in sidebar UI immediately
        const badge = el.querySelector('.badge-count');
        if (badge) badge.remove();
      } else {
        el.classList.remove('active');
      }
    });

    // Mobile view handling
    const sidebar = document.querySelector('.chat-sidebar');
    const chatMain = document.querySelector('.chat-main');
    if (window.innerWidth <= 768 && sidebar && chatMain) {
      sidebar.classList.add('hide-mobile');
      chatMain.classList.remove('hide-mobile');
    }

    // Fetch friend profile details and messages
    try {
      const profileRes = await API.users.getProfile(friendId);
      this.activeFriendUser = profileRes.data;

      this.renderChatHeader(this.activeFriendUser);
      await this.fetchMessages(true);

      // Start periodic message polling
      this.startPolling();
    } catch (err) {
      UI.showToast(err.message, 'danger');
      this.renderEmptyChat();
    }
  },

  renderChatHeader(user) {
    const headerEl = document.getElementById('active-chat-header');
    if (!headerEl) return;

    const isOnline = UI.isOnline(user.lastSeen);
    const statusText = isOnline ? '🟢 Online' : `Last seen ${UI.formatRelative(user.lastSeen)}`;

    headerEl.innerHTML = `
      <div class="chat-header-user">
        <button class="btn btn-secondary btn-sm" id="chat-mobile-back-btn" style="display: ${window.innerWidth <= 768 ? 'inline-flex' : 'none'}; padding: 4px 8px;">←</button>
        <div style="position: relative;">
          ${UI.renderAvatar(user, 'avatar')}
          <span class="${isOnline ? 'online-dot' : 'offline-dot'}"></span>
        </div>
        <div>
          <h4 style="margin: 0; font-size: 1rem;">${user.name}</h4>
          <span style="font-size: 0.75rem; color: var(--text-muted);">${statusText}</span>
        </div>
      </div>
      <div>
        <button class="btn btn-secondary btn-sm" onclick="App.viewUserProfile(${user.id})">Profile</button>
      </div>
    `;

    const backBtn = document.getElementById('chat-mobile-back-btn');
    if (backBtn) {
      backBtn.onclick = () => {
        document.querySelector('.chat-sidebar').classList.remove('hide-mobile');
        document.querySelector('.chat-main').classList.add('hide-mobile');
        this.stopPolling();
        this.activeFriendId = null;
      };
    }
  },

  renderEmptyChat() {
    const headerEl = document.getElementById('active-chat-header');
    const messagesEl = document.getElementById('chat-messages-area');
    const inputArea = document.getElementById('chat-input-area');

    if (headerEl) headerEl.innerHTML = '<div style="color: var(--text-muted); font-size: 0.9rem;">No conversation selected</div>';
    if (messagesEl) {
      messagesEl.innerHTML = `
        <div class="empty-state" style="margin: auto;">
          <div class="empty-state-icon">💬</div>
          <h3>Your Messages</h3>
          <p>Select a friend from the left sidebar or search to start chatting.</p>
        </div>
      `;
    }
    if (inputArea) inputArea.style.display = 'none';
  },

  async fetchMessages(isInitial = false) {
    if (!this.activeFriendId) return;

    const messagesEl = document.getElementById('chat-messages-area');
    const inputArea = document.getElementById('chat-input-area');
    if (inputArea) inputArea.style.display = 'flex';

    try {
      const res = await API.messages.getConversation(this.activeFriendId);
      const newMessages = res.data || [];

      // Check if messages count or content changed to avoid unnecessary re-renders
      if (isInitial || this.hasMessagesChanged(this.currentMessages, newMessages)) {
        this.currentMessages = newMessages;
        this.renderMessages(newMessages);
      }
    } catch (err) {
      console.error('Error fetching chat messages:', err);
    }
  },

  hasMessagesChanged(oldList, newList) {
    if (oldList.length !== newList.length) return true;
    if (newList.length === 0) return false;
    return oldList[oldList.length - 1].id !== newList[newList.length - 1].id;
  },

  renderMessages(messages) {
    const messagesEl = document.getElementById('chat-messages-area');
    if (!messagesEl) return;

    if (messages.length === 0) {
      messagesEl.innerHTML = `
        <div class="empty-state" style="margin: auto;">
          <div style="font-size: 2rem; margin-bottom: 8px;">👋</div>
          <h4>Say Hello to ${this.activeFriendUser ? this.activeFriendUser.name : 'your friend'}!</h4>
          <p style="font-size: 0.85rem;">This is the start of your private conversation.</p>
        </div>
      `;
      return;
    }

    messagesEl.innerHTML = messages.map(m => {
      const isOutgoing = m.outgoing;
      const time = UI.formatTime(m.createdAt);

      return `
        <div class="message-row ${isOutgoing ? 'outgoing' : 'incoming'}">
          ${!isOutgoing ? UI.renderAvatar({ name: m.senderName, profilePicture: m.senderProfilePicture }, 'avatar-sm') : ''}
          <div>
            <div class="message-bubble">
              ${this.escapeHtml(m.content)}
            </div>
            <div class="message-meta">
              <span>${time}</span>
              ${isOutgoing ? `<span style="font-size: 0.75rem;">${m.read ? '✓✓' : '✓'}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    this.scrollToBottom();
  },

  scrollToBottom() {
    const messagesEl = document.getElementById('chat-messages-area');
    if (messagesEl) {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  },

  async sendMessage() {
    const input = document.getElementById('chat-message-input');
    const sendBtn = document.getElementById('chat-send-btn');
    if (!input || !this.activeFriendId) return;

    const content = input.value.trim();
    if (!content) return;

    input.value = '';
    input.focus();

    try {
      if (sendBtn) sendBtn.disabled = true;

      const res = await API.messages.send(this.activeFriendId, content);
      this.currentMessages.push(res.data);
      this.renderMessages(this.currentMessages);

      // Refresh sidebar conversation preview
      this.loadConversations();
    } catch (err) {
      UI.showToast(err.message, 'danger');
    } finally {
      if (sendBtn) sendBtn.disabled = false;
    }
  },

  startPolling() {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      if (this.activeFriendId && window.location.hash.startsWith('#chat')) {
        this.fetchMessages(false);
      }
    }, 2000);
  },

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  },

  escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .replace(/\n/g, '<br>');
  }
};
