# KTR Kiosk Staff - Print Service & Browser Launcher

A complete kiosk solution that combines a thermal print service with an automated browser launcher for KTR Restaurant kiosks.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Development](#development)
- [Building the Application](#building-the-application)
- [Creating the Installer](#creating-the-installer)
- [Configuration](#configuration)
- [API Endpoints](#api-endpoints)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

**KTR Kiosk Staff** is an all-in-one Windows application that:
- Runs a local print service for thermal printers (bills and KOTs)
- Automatically launches a kiosk web app in fullscreen Chrome
- Auto-starts on Windows boot
- Provides auto-recovery if the browser crashes

---

## ✨ Features

- 🖨️ **Thermal Printing**: Print bills, food KOTs, and coffee KOTs
- 🌐 **Browser Launcher**: Auto-launch web app in kiosk mode
- 🔄 **Auto-Restart**: Browser automatically restarts on crash
- 🚀 **Auto-Start**: Runs on Windows startup
- 📦 **Single Installer**: Easy deployment to client machines
- 🎨 **Custom Branding**: KTR logo on executable and shortcuts

---

## 📁 Project Structure

```
ktr-print-service/
├── print-service.js          # Main application (Express server + print handlers)
├── kiosk-launcher.js         # Browser launcher with crash recovery
├── config.json               # Configuration file
├── package.json              # Node.js dependencies
├── build-script.js           # Build automation script
├── installer.nsi             # NSIS installer script
├── Logo.ico                  # Application icon (Windows)
├── ktr-logo.png              # Logo image (for display)
├── test-print.js             # Test script for printing
├── build/                    # Output directory (generated)
│   ├── KTR-Print-Service.exe # Compiled executable
│   ├── config.json           # Config copy
│   ├── Logo.ico              # Icon copy
│   └── README.txt            # User instructions
└── node_modules/             # Dependencies (npm install)
```

---

## 🔧 Prerequisites

### Development Requirements:
1. **Node.js** (v18 or higher)
   - Download: https://nodejs.org/

2. **NSIS** (Nullsoft Scriptable Install System)
   - Download: https://nsis.sourceforge.io/Download
   - Install to default location: `C:\Program Files (x86)\NSIS\`

3. **Thermal Printer** (for testing)
   - Compatible with Windows print drivers

---

## 🚀 Installation & Setup

### Step 1: Clone/Download the Project
```powershell
cd "C:\Users\nandh\OneDrive\Desktop\Nk Kiosk project\KTR-Kiosk-Backend-Service\kioskBackendService\ktr-print-service"
```

### Step 2: Install Dependencies
```powershell
npm install
```

### Step 3: Configure the Application
Edit `config.json`:
```json
{
  "kioskUrl": "https://your-kiosk-app-url.com",
  "enableKioskMode": true,
  "printPort": 9100,
  "printerName": "Your Thermal Printer Name",
  "chromePath": "chrome-win\\chrome.exe",
  "restartBrowserOnCrash": true
}
```

---

## 💻 Development

### Run in Development Mode
```powershell
node print-service.js
```

This will:
- Start the print service on `http://localhost:9100`
- Launch the kiosk browser (if `enableKioskMode` is true)
- Display logs in the console

### Test Printing
```powershell
node test-print.js
```

### Check Available Printers
```powershell
# In Node.js REPL
node
> const printer = require('pdf-to-printer');
> printer.getPrinters().then(console.log);
```

---

## 🔨 Building the Application

### Build the Executable

```powershell
node build-script.js
```

**What this does:**
1. Cleans the `build/` directory
2. Creates `KTR-Print-Service.exe` using `pkg` with custom icon
3. Copies `config.json`, `Logo.ico`, `ktr-logo.png`
4. Copies SumatraPDF (if exists)
5. Creates `README.txt` for end users

**Output:** `build/KTR-Print-Service.exe` (~82 MB)

### Alternative: Use npm script
```powershell
npm run build
```

---

## 📦 Creating the Installer

### Build the Windows Installer

```powershell
# Using NSIS directly
& "C:\Program Files (x86)\NSIS\makensis.exe" installer.nsi

# Or if NSIS is in PATH
makensis installer.nsi
```

**Output:** `KTR-Kiosk-Staff-Installer.exe` (~23.8 MB)

### What the Installer Does:
- ✅ Installs to `C:\Program Files\KTR Kiosk Staff\`
- ✅ Creates desktop shortcut with KTR logo
- ✅ Creates Start Menu shortcuts
- ✅ Adds to Windows startup (auto-run on boot)
- ✅ Creates uninstaller
- ✅ Adds to Windows "Add/Remove Programs"

---

## ⚙️ Configuration

### `config.json` Options

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `kioskUrl` | string | Required | URL of your kiosk web application |
| `enableKioskMode` | boolean | `true` | Auto-launch browser on startup |
| `printPort` | number | `9100` | Port for print service API |
| `printerName` | string | Auto-detect | Name of thermal printer |
| `chromePath` | string | `chrome-win\\chrome.exe` | Path to portable Chrome |
| `restartBrowserOnCrash` | boolean | `true` | Auto-restart browser if it crashes |

### Example Configuration:
```json
{
  "kioskUrl": "https://ktr-restaurant.com/kiosk",
  "enableKioskMode": true,
  "printPort": 9100,
  "printerName": "EPSON TM-T88V",
  "chromePath": "chrome-win\\chrome.exe",
  "restartBrowserOnCrash": true
}
```

---

## 🌐 API Endpoints

Base URL: `http://localhost:9100`

### Print Bill
```http
POST /print/bill
Content-Type: application/json

{
  "orderId": "ORD-12345",
  "customerName": "John Doe",
  "orderDate": "2026-02-05",
  "items": [
    { "name": "Dosa", "quantity": 2, "price": 60 }
  ],
  "subtotal": 120,
  "tax": 12,
  "total": 132
}
```

### Print Food KOT
```http
POST /print/food-kot
Content-Type: application/json

{
  "orderId": "ORD-12345",
  "kot_code": "KOT-F-001",
  "items": [
    { "name": "Dosa", "quantity": 2, "notes": "Extra spicy" }
  ]
}
```

### Print Coffee KOT
```http
POST /print/coffee-kot
Content-Type: application/json

{
  "orderId": "ORD-12345",
  "kot_code": "KOT-C-001",
  "items": [
    { "name": "Cappuccino", "quantity": 1, "size": "Large" }
  ]
}
```

### Health Check
```http
GET /health

Response: { "status": "ok", "printerConnected": true }
```

---

## 🚀 Deployment

### For Client Machines:

1. **Copy the installer** to the target machine:
   - `KTR-Kiosk-Staff-Installer.exe`

2. **Run the installer** (requires admin rights)

3. **Configure after installation:**
   - Navigate to: `C:\Program Files\KTR Kiosk Staff\`
   - Edit `config.json` with the correct kiosk URL and printer name

4. **Start the application:**
   - Run from desktop shortcut, OR
   - Restart the computer (auto-starts)

### Uninstallation:
- Use Windows "Add/Remove Programs", OR
- Run `Uninstall.exe` from installation folder, OR
- Use Start Menu → KTR Kiosk Staff → Uninstall

---

## 🛠️ Troubleshooting

### Build Issues

**Problem:** `makensis` command not found
```powershell
# Solution: Use full path
& "C:\Program Files (x86)\NSIS\makensis.exe" installer.nsi
```

**Problem:** `pkg` fails to build
```powershell
# Solution: Reinstall pkg
npm install pkg --save-dev
node build-script.js
```

### Runtime Issues

**Problem:** Printer not detected
- Check printer is installed and set as default in Windows
- Verify printer name in `config.json` matches exactly
- Test with `node test-print.js`

**Problem:** Browser doesn't launch
- Check `enableKioskMode` is `true` in `config.json`
- Verify `chromePath` points to valid Chrome executable
- Check logs for errors

**Problem:** Port 9100 already in use
- Change `printPort` in `config.json` to another port (e.g., 9101)
- Update your kiosk app to use the new port

---

## 📝 Commands Reference

### Development:
```powershell
npm install              # Install dependencies
node print-service.js    # Run in dev mode
node test-print.js       # Test printing
```

### Building:
```powershell
node build-script.js     # Build executable
makensis installer.nsi   # Create installer
```

### Cleaning:
```powershell
# Remove build folder
Remove-Item -Recurse -Force build

# Remove node_modules
Remove-Item -Recurse -Force node_modules
```

---

## 📄 License

Proprietary - KTR Restaurant

---

## 📞 Support

For issues or questions, contact: support@ktr-restaurant.com
