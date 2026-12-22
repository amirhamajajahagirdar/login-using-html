require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files from the root directory (for frontend)
app.use(express.static(path.join(__dirname, '..')));

// CSV file path
const CSV_FILE_PATH = path.join(__dirname, 'data', 'users.csv');

// Ensure CSV directory and file exist with header
function initializeCSV() {
  const dir = path.dirname(CSV_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(CSV_FILE_PATH)) {
    const header = 'Name,Email,Password\n';
    fs.writeFileSync(CSV_FILE_PATH, header);
    console.log('CSV file initialized at:', CSV_FILE_PATH);
  }
}

function escapeCSVField(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCSVLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

// Read all users from CSV
function readUsersFromCSV() {
  initializeCSV();
  const content = fs.readFileSync(CSV_FILE_PATH, 'utf-8');
  const lines = content.trim().split(/\r?\n/);
  const users = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const [name, email, password] = parseCSVLine(lines[i]);
    if (name && email && password) {
      users.push({ name, email, password });
    }
  }
  return users;
}

// Write users to CSV
function writeUsersToCSV(users) {
  initializeCSV();
  let csv = 'Name,Email,Password\n';
  users.forEach(user => {
    csv += `${escapeCSVField(user.name)},${escapeCSVField(user.email)},${escapeCSVField(user.password)}\n`;
  });
  fs.writeFileSync(CSV_FILE_PATH, csv);
  console.log('CSV updated with', users.length, 'users');
}

// Initialize on startup
initializeCSV();

// API Routes

// Register a new user
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }
  
  const users = readUsersFromCSV();
  
  // Check for duplicate email
  const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'Email is already registered!' });
  }
  
  // Add new user
  const newUser = { name, email, password };
  users.push(newUser);
  writeUsersToCSV(users);
  
  res.json({
    success: true,
    message: 'Registration successful!',
    user: { name: newUser.name, email: newUser.email }
  });
});

// Login user
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }
  
  const users = readUsersFromCSV();
  const found = users.find(u => 
    u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );
  
  if (found) {
    res.json({
      success: true,
      message: `Login successful! Welcome ${found.name}`,
      user: { name: found.name, email: found.email }
    });
  } else {
    res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
});

// Get all users (for debugging)
app.get('/api/users', (req, res) => {
  const users = readUsersFromCSV().map(({ name, email }) => ({ name, email }));
  res.json({ success: true, users });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`CSV file: ${CSV_FILE_PATH}`);
});