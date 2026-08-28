# ConnectHub - Social Networking & Messaging Web Application

A full-stack social networking and 1-to-1 private messaging web application built with **Java Spring Boot 3**, **MySQL 8.0**, and modern **HTML5/CSS3/JavaScript (ES6+)**.

---

## 🌟 Features

### 1. User Authentication & Authorization
- Secure user registration and login with **BCrypt** password hashing.
- Stateless authentication using **JWT (JSON Web Tokens)**.
- Input validation with real-time feedback and server-side validation annotations.
- Protected API endpoints and automatic route guards.

### 2. User Dashboard
- Interactive overview displaying total friends, pending requests, unread messages, and notifications.
- Recent conversation previews with real-time unread badges.
- Pending incoming friend requests with instant Accept / Reject buttons.
- Quick navigation and user search.

### 3. User Discovery & Search
- Real-time search by user's full name or username.
- Contextual status badges and dynamic action buttons:
  - **Self**: `(You)`
  - **Friends**: `✓ Friends` + `Message` button
  - **Pending Sent**: `Request Sent` (with `Cancel Request`)
  - **Pending Received**: `Accept` & `Reject` buttons
  - **None**: `+ Add Friend` button

### 4. Friend Request Workflow
- Send, accept, reject, and cancel friend requests.
- Mutual friendship creation and validation.
- Remove friend option with confirmation dialog.
- Enforces functional rules: cannot add self, cannot send duplicate requests, only receiver can accept/reject.

### 5. Friends List
- Dedicated friends section with online/last seen indicators.
- Quick "Message" button to launch instant chat.
- "Remove Friend" option with security confirmation modal.

### 6. One-to-One Private Messaging
- Real-time chat interface with chat bubble styling for sent vs received messages.
- Message history, timestamps, read receipts, and auto-scroll.
- Message authorization: only accepted mutual friends can send and read messages.

### 7. In-App Notifications
- Notification events for received friend requests, accepted friend requests, and new messages.
- Unread badge counters in the top navigation bar.
- Interactive notification drawer with mark as read support.

### 8. User Profile Management
- View user profiles with friends count and account creation date.
- Edit profile details: Name, Email, Bio, Profile Picture URL.
- Change password with verification of current password.

---

## 🛠️ Tech Stack & Architecture

- **Backend**: Java 21 / 24, Spring Boot 3.3.4, Spring Security 6, Spring Data JPA, Hibernate, JJWT 0.12.6.
- **Frontend**: HTML5, CSS3 (Custom Responsive Design System with Glassmorphism & Flexbox/Grid), JavaScript ES6+ (Fetch API, SPA Routing, Polling).
- **Database**: MySQL 8.0 with InnoDB, foreign key constraints, indexes, and unique relationship constraints.
- **Architecture**: Clean layered MVC architecture (`controller` -> `service` -> `repository` -> `entity` -> `dto`).

---

## 🚀 Quick Start Guide

### Prerequisites
1. **Java JDK 21+** (e.g. OpenJDK 24)
2. **Maven 3.8+**
3. **MySQL Server 8.0+** running on `localhost:3306`

---

### Step 1: Database Setup
1. Open your MySQL client (e.g., MySQL Workbench, MySQL CLI):
```sql
CREATE DATABASE IF NOT EXISTS social_network_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
2. Verify credentials in `src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/social_network_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true&createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=123456
```

*(Optional) You can also run the provided `schema.sql` file to create the tables manually, though Spring Boot's Hibernate will automatically initialize/update the schema on startup.*

---

### Step 2: Build & Run Backend
Open a terminal in the project directory:

```bash
# Build the application
mvn clean package -DskipTests

# Run the Spring Boot application
mvn spring-boot:run
```

---

### Step 3: Access the Web Application
Open your web browser and navigate to:
```
http://localhost:8080/
```

---

## 🔑 Pre-Seeded Demo Accounts

The application automatically seeds 4 demo users upon initial launch for quick testing:

| Username | Password | Full Name | Notes |
|---|---|---|---|
| `ahmed` | `password123` | Ahmed Khan | Friends with Sara, has pending request from John |
| `sara` | `password123` | Sara Ali | Friends with Ahmed, has chat history |
| `johndoe` | `password123` | John Doe | Sent friend request to Ahmed |
| `emma_w` | `password123` | Emma Watson | Ready for search and connection |

*You can also click the **"Quick Demo Accounts"** buttons on the Sign-In page to log in instantly!*

---

## 🧪 Testing the Complete Workflow

1. **Sign In**: Click **"Login as Ahmed"** or sign in with `ahmed` / `password123`.
2. **Dashboard Overview**: Check Ahmed's friends (Sara Ali), unread messages, and pending request from John Doe.
3. **Accept Request**: Click **"Accept"** on John Doe's friend request. John is now in Ahmed's friends list!
4. **Chat**: Click **"Message"** next to Sara Ali. View existing message history, type a new message `Hello Sara!`, and click **Send**.
5. **Multi-User Test**:
   - Open a private/incognito browser window.
   - Go to `http://localhost:8080/` and sign in as `sara` / `password123`.
   - Sara will see the new unread message from Ahmed and can reply in real time!
6. **Search & Add Friend**: Search for `emma` in the search bar, click `+ Add Friend`. Sign in as `emma_w` to accept!

---

## 📡 REST API Reference

### Authentication
- `POST /api/auth/register` - Create a new account
- `POST /api/auth/login` - Authenticate and obtain JWT Bearer token
- `POST /api/auth/logout` - Invalidate session / update last seen
- `GET /api/auth/me` - Fetch authenticated user summary

### Users
- `GET /api/users/search?query={q}` - Search registered users with relationship status
- `GET /api/users/{id}` - Fetch user profile and statistics
- `PUT /api/users/profile` - Update current user profile
- `PUT /api/users/change-password` - Change password

### Friends & Requests
- `GET /api/friends` - List all accepted friends
- `GET /api/friends/requests` - List incoming and outgoing friend requests
- `POST /api/friends/request/{userId}` - Send a friend request
- `PUT /api/friends/requests/{id}/accept` - Accept incoming request
- `PUT /api/friends/requests/{id}/reject` - Reject incoming request
- `DELETE /api/friends/requests/{id}` - Cancel outgoing request
- `DELETE /api/friends/{friendId}` - Remove friend

### Messages
- `POST /api/messages` - Send private message to an accepted friend
- `GET /api/messages/{friendId}` - Fetch chronological message history
- `PUT /api/messages/{id}/read` - Mark single message as read
- `PUT /api/messages/read-all/{friendId}` - Mark all messages from friend as read
- `GET /api/messages/conversations` - Fetch conversation threads with unread counts

### Notifications
- `GET /api/notifications` - Fetch user notification alerts
- `GET /api/notifications/unread-count` - Get count of unread notifications
- `PUT /api/notifications/{id}/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all notifications as read

---

## 🚀 Production Deployment

ConnectHub is production-ready with Docker and Cloud support:

- **Docker Compose**: `docker compose up --build -d` (spins up both MySQL 8.0 & Spring Boot app).
- **Cloud PaaS**: Ready for Render, Railway, Fly.io, or AWS.
- **Detailed Instructions**: See [DEPLOYMENT.md](file:///c:/Users/shaik/Desktop/CCM/EJC_new/DEPLOYMENT.md) for step-by-step guides.

