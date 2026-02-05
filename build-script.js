/**
 * Build Script for KTR Print Service
 * Creates executable with pkg and prepares deployment package
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔨 Building KTR Print Service All-in-One Application...\n');

const buildDir = path.join(__dirname, 'build');

// Clean build directory
if (fs.existsSync(buildDir)) {
    console.log('🧹 Cleaning old build...');
    fs.rmSync(buildDir, { recursive: true });
}
fs.mkdirSync(buildDir);

// Step 1: Build the executable with pkg
console.log('\n📦 Step 1: Creating executable with pkg...');
try {
    // Build with custom icon
    execSync('pkg print-service.js --targets node18-win-x64 --output ./build/KTR-Print-Service.exe --icon Logo.ico', {
        stdio: 'inherit'
    });
    console.log('✅ Executable created');
} catch (error) {
    console.error('❌ Failed to create executable');
    process.exit(1);
}

// Step 2: Copy configuration file
console.log('\n📋 Step 2: Copying configuration...');
if (fs.existsSync('config.json')) {
    fs.copyFileSync('config.json', path.join(buildDir, 'config.json'));
    console.log('✅ config.json copied');
}

// Step 3: Copy logo
if (fs.existsSync('ktr-logo.png')) {
    fs.copyFileSync('ktr-logo.png', path.join(buildDir, 'ktr-logo.png'));
    console.log('✅ ktr-logo.png copied');
}

// Step 4: Copy custom icon
console.log('\n🖼️ Step 4: Copying custom icon...');
// Use custom Logo.ico
if (fs.existsSync('Logo.ico')) {
    fs.copyFileSync('Logo.ico', path.join(buildDir, 'Logo.ico'));
    console.log('✅ Logo.ico copied');
}


// Step 5: Copy SumatraPDF
console.log('\n📄 Step 5: Copying SumatraPDF...');
const sumatraPath = path.join(__dirname, 'node_modules/pdf-to-printer/dist/SumatraPDF.exe');
if (fs.existsSync(sumatraPath)) {
    fs.copyFileSync(sumatraPath, path.join(buildDir, 'SumatraPDF.exe'));
    console.log('✅ SumatraPDF.exe copied');
}

console.log('\n📝 Step 4: Creating README...');
const readme = `# KTR Print Service - All-in-One Kiosk Application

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
`;

fs.writeFileSync(path.join(buildDir, 'README.txt'), readme);
console.log('✅ README.txt created');

console.log('\n\n✅ BUILD COMPLETE!\n');
console.log('📦 Files created in ./build/');
console.log('   ├── KTR-Print-Service.exe');
console.log('   ├── config.json');
console.log('   ├── ktr-logo.png');
console.log('   ├── SumatraPDF.exe');
console.log('   └── README.txt');
console.log('\n💡 Next steps:');
console.log('   1. Download portable Chrome and place in ./build/chrome-win/');
console.log('   2. Edit ./build/config.json with your kiosk URL');
console.log('   3. Test by running ./build/KTR-Print-Service.exe');
console.log('   4. (Optional) Build installer with NSIS');
