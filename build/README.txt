# KTR Print Service - All-in-One Kiosk Application

## Quick Start

1. Edit config.json:
   - Set "kioskUrl" to your web app URL
   - Set "enableKioskMode": true to launch browser automatically
   
2. Run KTR-Print-Service.exe

3. The application will:
   - Start print service on http://localhost:9100
   - Open your kiosk web app in fullscreen Chrome (if enabled)

## Configuration

Edit config.json to customize:
- kioskUrl: URL of your kiosk web app
- enableKioskMode: true/false to enable browser launch
- printPort: Port for print service (default: 9100)
- restartBrowserOnCrash: Auto-restart browser if it crashes

## Endpoints

- POST http://localhost:9100/print/bill
- POST http://localhost:9100/print/food-kot
- POST http://localhost:9100/print/coffee-kot
- GET http://localhost:9100/health

## Installation

For permanent installation, run the NSIS installer (if available).

## Support

Contact: support@ktr-kiosk.com
