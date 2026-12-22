# User Authentication System

A modern, animated split-card login/registration interface with a Node.js/Express backend storing users in CSV format.

## Features

### Frontend
- **Animated Split-Card Layout** — Curved sliding panel transitions (1.8s ease-in-out)
- **Dual Forms** — Login (default) and Register forms with smooth transitions
- **WCAG AA Compliant** — All color contrasts meet accessibility standards (5.1:1 minimum)
- **Responsive Design** — Stacks vertically on mobile (≤650px)
- **Poppins Font** — Clean, modern typography
- **Toast Notifications** — Success/error feedback without blocking UI
- **Keyboard Accessible** — Focus states, semantic HTML

### Backend
- **REST API** — `/api/register`, `/api/login` endpoints
- **CSV Storage** — Persistent user data in `backend/data/users.csv`
- **CORS Enabled** — Works with Cloudflare Tunnel, ngrok, etc.
- **Environment Config** — Port configurable via `.env`
- **Duplicate Prevention** — Email uniqueness enforced

---

## Project Structure

```
WEB/
├── index.html          # Frontend markup (split-card layout)
├── style.css           # All styling (animations, responsive, themes)
├── index.js            # Frontend logic (API calls, toasts, validation)
├── backend/
│   ├── server.js       # Express server
│   ├── package.json    # Dependencies
│   ├── .env            # PORT=3001
│   └── data/
│       └── users.csv   # Auto-generated user database
```

---

## Quick Start

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Start Backend Server
```bash
npm start
# or
node server.js
```
Server runs at `http://localhost:3001` (configurable via `.env`)

### 3. Open Frontend
Open `index.html` directly in a browser, or serve it:
```bash
# From WEB directory
npx serve .
# or
python3 -m http.server 8000
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/register` | Register new user |
| `POST` | `/api/login` | Login existing user |
| `GET` | `/api/users` | List all users (debug) |
| `GET` | `/api/health` | Health check |

### Request/Response Examples

**Register**
```bash
curl -X POST http://localhost:3001/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"secret123"}'
```
```json
{
  "success": true,
  "message": "Registration successful!",
  "user": {"name":"John Doe","email":"john@example.com","password":"secret123"}
}
```

**Login**
```bash
curl -X POST http://localhost:3001/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"secret123"}'
```
```json
{
  "success": true,
  "message": "Welcome Back! Welcome John Doe",
  "user": {"name":"John Doe","email":"john@example.com","password":"secret123"}
}
```

---

## Configuration

### Backend (`.env`)
```env
PORT=3001
NODE_ENV=development
```

### Frontend (`index.js`)
```javascript
const API_BASE = 'http://localhost:3001/api';
// Change for production:
// const API_BASE = 'https://your-domain.com/api';
```

---

## Cloudflare Tunnel Deployment

### 1. Start Backend
```bash
cd backend && npm start
```

### 2. Create Tunnel
```bash
cloudflared tunnel --url http://localhost:3001
```

### 3. Update Frontend API Base
Edit `index.js`:
```javascript
const API_BASE = 'https://your-tunnel.trycloudflare.com/api';
```

### 4. (Optional) Restrict CORS
In `backend/server.js`:
```javascript
app.use(cors({
  origin: 'https://your-tunnel.trycloudflare.com',
  credentials: true
}));
```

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
- **From another device on the same Wi-Fi / hotspot:** Find your phone's IP address (`ip addr show wlan0` or `ifconfig`) and open `http://<PHONE_IP>:3001`. Because [index.js](index.js) automatically uses `/api` when served by the backend, login and registration work over LAN without changing `API_BASE`.

---

## CSV Data Format

`backend/data/users.csv`:
```csv
Name,Email,Password
John Doe,john@example.com,secret123
Jane Smith,jane@example.com,password456
```

---

## Color System (WCAG AA)

| Token | Hex | Usage | Contrast on White |
|-------|-----|-------|-------------------|
| `--primary` | `#3a5bd9` | Buttons, links, focus rings | **5.1:1** ✓ |
| `--text-primary` | `#1a1a2e` | Headings, body text | **12.6:1** ✓ |
| `--text-secondary` | `#4a4a6a` | Labels, secondary text | **7.2:1** ✓ |
| `--text-muted` | `#6b6b8a` | Placeholders | **4.6:1** on `#f0f0f5` ✓ |
| `--input-bg` | `#f0f0f5` | Input backgrounds | — |

---

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13.1+
- Edge 80+

---

## License

MIT — Free for personal and commercial use.# WEB
# WEB
