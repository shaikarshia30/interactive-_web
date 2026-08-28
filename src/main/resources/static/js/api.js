/**
 * API Service Layer - Communicates with Spring Boot REST Endpoints
 */

const API_BASE = '/api';

const API = {
  // Token management
  getToken() {
    return localStorage.getItem('token');
  },

  setToken(token) {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  },

  getCurrentUser() {
    const u = localStorage.getItem('currentUser');
    return u ? JSON.parse(u) : null;
  },

  setCurrentUser(user) {
    if (user) {
      localStorage.setItem('currentUser', JSON.stringify(user));
    } else {
      localStorage.removeItem('currentUser');
    }
  },

  clearAuth() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  // Base HTTP Request Wrapper
  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, config);

      // Handle 401 Unauthorized
      if (response.status === 401 && !endpoint.startsWith('/auth/login') && !endpoint.startsWith('/auth/register')) {
        this.clearAuth();
        window.location.hash = '#login';
        throw new Error('Session expired or unauthorized. Please log in again.');
      }

      const resData = await response.json().catch(() => ({}));

      if (!response.ok) {
        let errorMsg = resData.message || `Request failed with status ${response.status}`;
        if (resData.data && typeof resData.data === 'object') {
          // If validation errors map
          const validationDetails = Object.values(resData.data).join(', ');
          if (validationDetails) errorMsg += `: ${validationDetails}`;
        }
        throw new Error(errorMsg);
      }

      return resData;
    } catch (err) {
      console.error(`API Error [${endpoint}]:`, err);
      throw err;
    }
  },

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  post(endpoint, body) {
    return this.request(endpoint, { method: 'POST', body });
  },

  put(endpoint, body) {
    return this.request(endpoint, { method: 'PUT', body });
  },

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  },

  // Authentication APIs
  auth: {
    login(credentials) {
      return API.post('/auth/login', credentials);
    },
    register(userData) {
      return API.post('/auth/register', userData);
    },
    logout() {
      return API.post('/auth/logout');
    },
    getMe() {
      return API.get('/auth/me');
    }
  },

  // User APIs
  users: {
    search(query) {
      return API.get(`/users/search?query=${encodeURIComponent(query || '')}`);
    },
    getProfile(userId) {
      return API.get(`/users/${userId}`);
    },
    updateProfile(data) {
      return API.put('/users/profile', data);
    },
    changePassword(data) {
      return API.put('/users/change-password', data);
    }
  },

  // Friends & Friend Requests APIs
  friends: {
    getAll() {
      return API.get('/friends');
    },
    getRequests() {
      return API.get('/friends/requests');
    },
    sendRequest(userId) {
      return API.post(`/friends/request/${userId}`);
    },
    acceptRequest(requestId) {
      return API.put(`/friends/requests/${requestId}/accept`);
    },
    rejectRequest(requestId) {
      return API.put(`/friends/requests/${requestId}/reject`);
    },
    cancelRequest(requestId) {
      return API.delete(`/friends/requests/${requestId}`);
    },
    removeFriend(friendUserId) {
      return API.delete(`/friends/${friendUserId}`);
    },
    getStatus(userId) {
      return API.get(`/friends/status/${userId}`);
    }
  },

  // Messaging APIs
  messages: {
    send(receiverId, message) {
      return API.post('/messages', { receiverId, message });
    },
    getConversation(friendId) {
      return API.get(`/messages/${friendId}`);
    },
    markAsRead(messageId) {
      return API.put(`/messages/${messageId}/read`);
    },
    markAllAsRead(friendId) {
      return API.put(`/messages/read-all/${friendId}`);
    },
    getConversations() {
      return API.get('/messages/conversations');
    }
  },

  // Notifications APIs
  notifications: {
    getAll() {
      return API.get('/notifications');
    },
    getUnreadCount() {
      return API.get('/notifications/unread-count');
    },
    markAsRead(id) {
      return API.put(`/notifications/${id}/read`);
    },
    markAllAsRead() {
      return API.put('/notifications/read-all');
    }
  }
};
