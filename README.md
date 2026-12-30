# User Authentication System

A modern, animated split-card login and registration interface with a Node.js/Express backend, SQLite storage, `bcryptjs` password hashing, and `HttpOnly` JWT session cookies.

## Features

### Frontend
- **Animated Split-Card Layout** — Curved sliding panel transitions (`1.8s ease-in-out`)
- **Dual Forms** — Login (default) and Register forms with smooth transitions
- **Password Visibility Toggle** — Eye-icon toggle on login and registration password fields
- **Logged-In Dashboard** — Placeholder [dashboard.html](dashboard.html) showing session info, Logout, and **Hold 5s to Delete Account** with a **3s bottom Undo** bar
- **Responsive Design** — Stacks vertically on mobile (`<= 650px`)
- **XSS-Safe Toast Notifications** — Friendly feedback without blocking UI
- **Keyboard Accessible** — `inert` management on hidden panels and `:focus-visible` outlines

### Backend
- **REST API** — `/api/register`, `/api/login`, `/api/logout`, `/api/me`, `/api/account`, `/api/forgot-password`
- **SQLite Storage** — Built-in `node:sqlite` database at `backend/data/auth.db`
- **Security** — `bcryptjs` password hashing, `HttpOnly` JWT cookies, rate limiting, server-side validation
- **Live Terminal Activity Logs** — Timestamped logs for registrations, login attempts, active users, logouts, account deletions, and errors

---

## Project Structure

```
login-using-html/
├── index.html             # Frontend markup (split-card layout)
├── dashboard.html         # Placeholder logged-in page (Logout + 5s Hold Delete + 3s Undo)
├── style.css              # All styling (animations, responsive, focus states)
├── index.js               # Frontend logic (API calls, XSS-safe toasts, validation)
├── package.json           # Root scripts (npm start)
└── backend/
    ├── server.js          # Express server + SQLite + JWT auth + activity logs
    ├── package.json       # Backend dependencies
    ├── .env.example       # Sample environment config
    └── data/
        └── auth.db        # Auto-generated SQLite database
```

---

## Quick Start (PC)

### 1. Install Dependencies
```bash
npm run install:backend
# or
cd backend && npm install
```

### 2. Configure Environment (Optional)
Copy `backend/.env.example` to `backend/.env` to keep login sessions valid across server restarts:
```env
PORT=3001
JWT_SECRET=change-this-to-a-long-random-secret
NODE_ENV=development
ALLOWED_ORIGINS=
```

### 3. Start Server & Open App
```bash
npm start
```
Open **`http://localhost:3001`** in your browser.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/register` | Public | Register a new user |
| `POST` | `/api/login` | Public | Login & set `HttpOnly` session cookie |
| `POST` | `/api/logout` | Public | Clear session cookie |
| `GET` | `/api/me` | Cookie | Get current logged-in user |
| `DELETE` | `/api/account` | Cookie | Delete current user account |
| `POST` | `/api/forgot-password` | Public | Request password reset |
| `GET` | `/api/users` | Cookie | List registered users (no password hashes) |
| `GET` | `/api/health` | Public | Server & database health check |

---

## Mobile Termux Host Setup

Run and host this project directly from an Android device using Termux.

### 1. Install Required Packages
```bash
pkg update && pkg upgrade -y
pkg install git nodejs -y
```

### 2. Clone & Install Dependencies
```bash
git clone https://github.com/amirhamajajahagirdar/login-using-html.git
cd login-using-html/backend
npm install
```

### 3. Start the Server
```bash
# Optional: prevent Android from sleeping the Termux process
termux-wake-lock

npm start
```

### 4. Open the App
- **On the same phone:** Open `http://localhost:3001` in your mobile browser.
- **From another device on the same Wi-Fi / hotspot:** Find your phone's IP address (`ip addr show wlan0` or `ifconfig`) and open `http://<PHONE_IP>:3001`. Because `index.js` automatically uses `/api` when served by the backend, login and registration work over LAN without changing `API_BASE`.

---

## Monitoring the SQLite Database (Without Terminal Logs)

The database is stored at `backend/data/auth.db` (timestamps in `created_at` are stored in UTC).

### On Windows / macOS / Linux PC
- **VS Code Extension:** Install **SQLite Viewer** and click `backend/data/auth.db` in the Explorer.
- **DB Browser for SQLite (Desktop GUI):**
  ```powershell
  winget install DBBrowserForSQLite.DBBrowserForSQLite
  ```
  Open `backend/data/auth.db` → **Browse Data** → click **Refresh** to view live changes.
- **Web Dashboard (`sqlite-web`):**
  ```powershell
  pip install sqlite-web
  sqlite_web backend/data/auth.db
  ```
  Open `http://127.0.0.1:8080`.

### On Mobile Host (Termux)
1. Keep your server running in **Tab 1** (`npm start`).
2. Swipe from the left edge of Termux and tap **New Session** to open **Tab 2**.
3. Start **`sqlite-web`** in Tab 2:
   ```bash
   pkg install python -y
   pip install sqlite-web
   sqlite_web ~/login-using-html/backend/data/auth.db -H 0.0.0.0 -p 8080
   ```
4. Open **`http://localhost:8080`** in your phone's browser to view and refresh the `users` table visually.

*(CLI alternative in Tab 2: `pkg install sqlite -y`, then `sqlite3 ~/login-using-html/backend/data/auth.db "SELECT id, name, email, created_at FROM users;"`)*

---

## Reusing in Other Projects

`index.js` dispatches `CustomEvent`s on `document` when authentication succeeds:

```javascript
// Prevent default redirect to dashboard.html and handle routing yourself
document.addEventListener('auth:login-success', (e) => {
  e.preventDefault();
  console.log('Logged in user:', e.detail); // { id, name, email }
  window.location.href = '/your-app-home';
});

document.addEventListener('auth:register-success', (e) => {
  console.log('Registered user:', e.detail);
});
```

You can also override the API URL before loading `index.js`:

```html
<script>window.AUTH_API_BASE = 'https://api.example.com/api';</script>
<script src="index.js"></script>
```

---

## Cloudflare Tunnel Deployment

### 1. Start Backend
```bash
npm start
```

### 2. Create Tunnel
```bash
cloudflared tunnel --url http://localhost:3001
```

### 3. (Optional) Restrict CORS
In `backend/.env`:
```env
ALLOWED_ORIGINS=https://your-tunnel.trycloudflare.com
```

---

## License

MIT — Free for personal and commercial use.
