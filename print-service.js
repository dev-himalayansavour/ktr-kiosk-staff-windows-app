const express = require('express');
const cors = require('cors');
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { execFile, exec } = require('child_process');
const os = require('os');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Configuration
const CONFIG = {
  PORT: 9100,
  PDF_OUTPUT_DIR: path.join(require('os').homedir(), 'Downloads'),
  PRINT_MODE: process.env.PRINT_MODE || 'printer', // 'printer' or 'pdf'
};

// Coffee Category ID (from backend) - Only coffee, not beverages
const COFFEE_CATEGORY_ID = "6868ca5dc29c8ed4d3c98dd8";

// Logging Helper
const getTimestamp = () => {
  const now = new Date();
  return `[${now.toLocaleTimeString('en-US', { hour12: false })}.${String(now.getMilliseconds()).padStart(3, '0')}]`;
};

const logger = {
  info: (...args) => console.log(getTimestamp(), ...args),
  warn: (...args) => console.warn(getTimestamp(), '⚠️', ...args),
  error: (...args) => console.error(getTimestamp(), '❌', ...args),
  printJob: (...args) => console.log(getTimestamp(), '🖨️', ...args),
  startup: (...args) => console.log(getTimestamp(), '🚀', ...args),
};

/**
 * Print Service - Handles HTML to PDF to Printer workflow
 */
class PrintService {
  constructor() {
    this.browser = null;
    this.printCount = 0;

    // Ensure PDF output directory exists
    this.ensureDirectory(CONFIG.PDF_OUTPUT_DIR);

    logger.startup(`PrintService initialized in ${CONFIG.PRINT_MODE} mode`);

    // Pre-warm browser
    this.prewarmBrowser();
  }

  ensureDirectory(dir) {
    if (!fs.existsSync(dir)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch (err) {
        logger.error(`Failed to create directory: ${dir}`, err);
      }
    }
  }

  async prewarmBrowser() {
    setTimeout(async () => {
      try {
        await this.initBrowser();
        logger.info('✅ Browser pre-warmed and ready');
      } catch (err) {
        logger.warn('Browser pre-warm failed');
      }
    }, 2000);
  }

  async initBrowser() {
    if (!this.browser || !this.browser.isConnected()) {
      logger.startup('Initializing Puppeteer browser...');
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
        timeout: 60000
      });
      logger.startup('✅ Puppeteer ready');
    }
    return this.browser;
  }

  /**
   * Generate PDF from HTML
   */
  async generatePDF(htmlContent, documentTitle) {
    await this.initBrowser();
    const page = await this.browser.newPage();

    try {
      // QUALITY OPTIMIZATION: Set high DPI (4.0 device scale factor)
      await page.setViewport({ width: 350, height: 800, deviceScaleFactor: 4.0 });

      await page.setContent(htmlContent, {
        waitUntil: 'domcontentloaded',
        timeout: 5000
      });

      // CRITICAL FIX: Let CSS @page control everything
      const pdfBuffer = await page.pdf({
        printBackground: true,
        preferCSSPageSize: true, // MUST be true to respect @page
        displayHeaderFooter: false,
        timeout: 10000
      });

      return pdfBuffer;
    } finally {
      await page.close();
    }
  }

  /**
   * Save PDF to disk
   */
  savePDF(pdfBuffer, fileName) {
    const filePath = path.join(CONFIG.PDF_OUTPUT_DIR, fileName);
    fs.writeFileSync(filePath, pdfBuffer);
    logger.info(`PDF saved: ${filePath}`);
    return filePath;
  }

  /**
   * Ensure SumatraPDF executable exists
   */
  async ensureSumatraPDF() {
    const tmpDir = os.tmpdir();
    const destPath = path.join(tmpDir, 'SumatraPDF-Kiosk.exe');

    if (fs.existsSync(destPath)) {
      return destPath;
    }

    // Search for SumatraPDF in node_modules
    let sourcePath = path.join(__dirname, 'node_modules', 'pdf-to-printer', 'dist', 'SumatraPDF.exe');

    // If not found (e.g. flat structure), try parent
    if (!fs.existsSync(sourcePath)) {
      sourcePath = path.join(__dirname, '..', 'node_modules', 'pdf-to-printer', 'dist', 'SumatraPDF.exe');
    }

    if (fs.existsSync(sourcePath)) {
      try {
        fs.copyFileSync(sourcePath, destPath);
        logger.info(`Extracted SumatraPDF to: ${destPath}`);
        return destPath;
      } catch (e) {
        logger.warn(`Could not copy SumatraPDF: ${e.message}, trying to use source directly`);
        return sourcePath;
      }
    }

    // Fallback: assume it's in path or CWD
    return 'SumatraPDF.exe';
  }

  /**
   * Send PDF to printer using SumatraPDF
   */
  async sendToPrinter(filePath, documentTitle) {
    try {
      const printerName = process.env.PRINTER_NAME; // Get from configured env if exists

      logger.printJob(`Sending to printer: ${documentTitle} (Target: ${printerName || 'Default'})`);

      const sumatraPath = await this.ensureSumatraPDF();

      const args = [];
      if (printerName) {
        args.push('-print-to', printerName);
      } else {
        args.push('-print-to-default');
      }
      args.push('-silent');
      // CRITICAL FIX: Prevent SumatraPDF from shrinking content
      args.push('-print-settings', 'noscale');
      args.push(filePath);

      return new Promise((resolve, reject) => {
        execFile(sumatraPath, args, (error, stdout, stderr) => {
          if (error) {
            logger.error(`SumatraPDF error for ${documentTitle}:`, error);
            // Log stderr for more info
            if (stderr) console.error(`Stderr: ${stderr}`);
            resolve(false);
          } else {
            logger.printJob(`✅ Printed successfully: ${documentTitle}`);
            resolve(true);
          }
        });
      });

    } catch (err) {
      logger.error(`Printer execution error for ${documentTitle}`, err);
      return false;
    }
  }

  /**
   * Main print function
   */
  async printHTML(htmlContent, documentTitle = 'Print_Job') {
    const jobNumber = ++this.printCount;
    // Basic sanitization of title
    const safeTitle = documentTitle.replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `KTR-${safeTitle}-${Date.now()}.pdf`;

    logger.printJob(`Job #${jobNumber}: ${documentTitle}`);

    try {
      const pdfBuffer = await this.generatePDF(htmlContent, documentTitle);
      const filePath = this.savePDF(pdfBuffer, fileName);

      let printedToDevice = false;
      // Always try to print if not in explicit 'pdf' only mode
      if (CONFIG.PRINT_MODE !== 'pdf') {
        printedToDevice = await this.sendToPrinter(filePath, documentTitle);
      }

      // Cleanup temp file if printed successfully (or if we want to save space)
      // User implementation kept it. We'll keep it as user likes seeing "Saved: ..."
      // But maybe we should clean it up after a while?
      // User requested: "PDFs saved to: Downloads folder" in original logs, so we keep it.

      return { success: true, jobNumber, printedToDevice };

    } catch (error) {
      logger.error(`Print job #${jobNumber} FAILED: ${documentTitle}`, error);
      return { success: false, error: error.message };
    }
  }
}

// Initialize Service
const printService = new PrintService();

// ==================== TEMPLATES ====================
// (Copied from original, but ensuring CSS @page is correct)

const generateHTML = (type, data) => {
  console.log("User verify : ", type, " ", data);
  const { orderId, kot_code, orderDetails, orderType } = data;

  // Filter items by categoryId (not by item name)
  const coffeeItems = orderDetails.items?.filter(item => item.categoryId === COFFEE_CATEGORY_ID) || [];
  const foodItems = orderDetails.items?.filter(item => item.categoryId !== COFFEE_CATEGORY_ID) || [];
  console.log("orderType : ", orderType)
  // Return null if no relevant items for KOT types
  if (type === 'coffee-kot' && coffeeItems.length === 0) {
    return null; // No coffee items to print
  }
  if (type === 'food-kot' && foodItems.length === 0) {
    return null; // No food items to print
  }

  const isCoffee = type === 'coffee-kot';
  const items = isCoffee ? coffeeItems : foodItems;
  const counter = isCoffee ? 'COFFEE COUNTER' : 'KITCHEN COUNTER';

  // Base Logo logic
  let logoHTML = '<div style="width:70px;height:35px;background:#d4a017;color:#fff;font-size:18px;line-height:35px;text-align:center;font-weight:900;margin:0 auto;">KTR</div>';
  try {
    if (fs.existsSync(path.join(__dirname, 'ktr-logo.png'))) {
      const logoBuffer = fs.readFileSync(path.join(__dirname, 'ktr-logo.png'));
      logoHTML = `<img src="data:image/png;base64,${logoBuffer.toString('base64')}" style="width:70px;height:35px;object-fit:contain;margin:0 auto;display:block;" />`;
    }
  } catch (e) { }

  if (type === 'bill') {
    // 80mm Bill Template - Complete with restaurant details
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
    @page { 
        size: 80mm auto; 
        margin: 0; 
    }
    * { 
        margin: 0; 
        padding: 0; 
        box-sizing: border-box; 
    }
    body { 
        font-family:  Arial, Helvetica, sans-serif; 
        font-size: 11px;
        font-weight: 900;
        line-height: 1.3;
        padding: 2mm 2mm 2mm 6mm;
        margin: 0;
        width: 70mm;
    }
    .page { 
        width: 100%; 
        margin: 0;
        padding: 0;
    }
    .center { text-align: center; }
    
    /* Header */
    .restaurant-name-top { 
        font-size: 12px; 
        font-weight: 900; 
        margin-bottom: 1px; 
    }
    .tagline { 
        font-size: 8px; 
        font-weight: 900;
        margin-bottom: 3px; 
    }
    
    /* Logo */
    .logo-wrapper { 
        height: 24px; 
        margin: 3px auto; 
        text-align: center;
        display: flex;
        justify-content: center;
        align-items: center;
    }
    
    /* Branch Info */
    .branch-name { 
        font-size: 11px; 
        font-weight: 900; 
        margin: 2px 0 1px 0; 
    }
    .address-line { 
        font-size: 8px; 
        font-weight: 700;
        line-height: 1.3; 
        margin: 0; 
    }
    
    /* Dividers */
    .divider-full { 
        border-bottom: 2px solid #000; 
        margin: 2px 0; 
    }
    
    /* KOT Code */
    .kot-block { 
        font-size: 11px; 
        font-weight: 900; 
        text-align: center; 
        margin: 3px 0; 
    }
    
    /* Bill Info */
    .bill-info { 
        font-size: 9px; 
        font-weight: 800;
        margin: 1px 0; 
        line-height: 1.4; 
    }
    
    /* Items Table */
    .items-header { 
        display: flex; 
        font-weight: 800; 
        border-bottom: 1px solid #000; 
        padding: 1.4px 0; 
        font-size: 10px; 
        margin-top: 4px; 
    }
    .item-row { 
        display: flex; 
        margin: 1px 0; 
        font-size: 10px; 
        font-weight: 700;
        line-height: 1.3; 
    }
    .col-desc { 
        flex: 2.2; 
        padding-right: 1px; 
    }
    .col-qty { 
        flex: 0.7; 
        text-align: center; 
    }
    .col-rate { 
        flex: 0.9; 
        text-align: center; 
        padding-right: 1px; 
    }
    .col-amt { 
        flex: 0.9; 
        text-align: right; 
    }
    
    /* Totals */
    .totals { 
        margin-top: 4px; 
        padding-top: 2px; 
    }
    .total-row { 
        display: flex; 
        justify-content: space-between; 
        font-size: 9px; 
        font-weight: 800;
        margin: 0.5px 0; 
        line-height: 1.4; 
    }
    .grand-total { 
        border-top: 1px solid #000; 
        padding-top: 2px; 
        font-size: 11px; 
        font-weight: 900; 
        margin-top: 2px; 
    }
    
    /* GST Block */
    .gst-block { 
        font-size: 8px; 
        font-weight: 800;
        text-align: center; 
        margin: 4px 0; 
        line-height: 1.3; 
    }
    .gst-line {
        margin: 3px 0;
    }
    
    /* Footer */
    .footer { 
        font-size: 10px; 
        font-weight: 900;
        text-align: center; 
        margin-top: 2px; 
    }
</style>
</head>
<body>
    <div class="page">
        <div class="center">
            <div class="restaurant-name-top">Karnataka Tiffin Room</div>
            <div class="tagline">Bringing the flavors of Bengaluru</div>
        </div>
        
        <div class="logo-wrapper">
            ${logoHTML}
        </div>
        
        <div class="center">
            <div class="branch-name">Versova</div>
            <div class="address-line">
                Shop no. 202, Society, JP Rd, Aram Nagar Part 2, Machlimar,
            </div>
            <div class="address-line">
                Versova, Andheri West, Mumbai, Maharashtra 400061
            </div>
        </div>
        
        <div class="divider-full"></div>
        
        <div class="kot-block">
            <div>KOT: ${kot_code}</div>
        </div>
        
        <div class="divider-full"></div>
        
        <div class="bill-info">BILL NO  : ${orderId}</div>
        <div class="bill-info">DATE     : ${new Date().toLocaleDateString('en-GB')}</div>
        <div class="bill-info">TIME     : ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
        <div class="bill-info">TYPE     : ${orderType}</div>
        <div class="bill-info">KIOSK    : ${orderDetails.kiosk || 'KTR1'}</div>
        
        <div class="divider-full"></div>
        
        <div class="items-header">
            <div class="col-desc">DESCRIPTION</div>
            <div class="col-qty">QTY</div>
            <div class="col-rate">RATE</div>
            <div class="col-amt">AMOUNT</div>
        </div>
        
        ${orderDetails.items.map(item => {
      const itemPrice = item.price;
      const itemTotal = itemPrice * item.quantity;
      return `
        <div class="item-row">
            <div class="col-desc">${item.itemName}</div>
            <div class="col-qty">${item.quantity}</div>
            <div class="col-rate">${itemPrice.toFixed(2)}</div>
            <div class="col-amt">${itemTotal.toFixed(2)}</div>
        </div>
        `;
    }).join('')}
        
        <div class="totals">
            <div class="total-row grand-total">
                <span>Total:</span>
                <span>Rs ${orderDetails.subtotal?.toFixed(2) || orderDetails.total?.toFixed(2)}</span>
            </div>
            <div class="total-row">
                <span>CGST 2.5%</span>
                <span>+${((orderDetails.tax || 0) / 2).toFixed(2)}</span>
            </div>
            <div class="total-row">
                <span>SGST 2.5%</span>
                <span>+${((orderDetails.tax || 0) / 2).toFixed(2)}</span>
            </div>
            <div class="total-row grand-total">
                <span>PAYABLE AMOUNT:</span>
                <span>Rs ${orderDetails.total?.toFixed(0)}</span>
            </div>
        </div>
        
        <div class="gst-block">
            <div class="gst-line">GST No: 27AA0FH7156G1Z0</div>
            <div class="gst-line">CIN No: 6731</div>
            <div class="gst-line">FSSAI No: 21524005001190</div>
        </div>
        
        <div class="footer">
            Thank You & Visit us Again
        </div>
    </div>
</body>
</html>`;
  }

  // KOT Template (80mm) - Thermal printer optimized with square box
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
    @page { 
        size: 80mm auto; 
        margin: 0; 
    }
    * { 
        margin: 0; 
        padding: 0; 
        box-sizing: border-box; 
    }
    body { 
        font-family:Arial, Helvetica, sans-serif; 
        font-size: 15px;
        font-weight: 900;
        padding: 6px 4mm 6px 5mm;
        margin: 0;
        width: 70mm;
    }
    .center { text-align: center; }
    
    /* Square KOT Box */
    .box-wrapper { 
        display: flex; 
        justify-content: center; 
        margin: 6px 0;
    }
    .box { 
        border: 3px solid #000; 
        padding: 12px;
        text-align: center; 
        border-radius: 20px;
        width: 90px;
        height: 90px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
    }
    .medium-text { font-size: 12px; font-weight: 800; }

    .big-text { font-size: 20px; font-weight: 900; }
    .huge-text { font-size: 36px; font-weight: 900; line-height: 1; }
    .divider { border-bottom: 3px solid #000; margin: 5px 0; }
    .item-row { font-size: 17px; font-weight: 900; margin: 8px 0; border-bottom: 1px dashed #000; padding-bottom: 4px; display: flex;}
    .qty { width: 40px; display: inline-block; font-size: 19px; font-weight: 900;}
</style>
</head>
<body>
    <div class="center">
        <div style="height: 40px; display: flex; align-items: center; justify-content: center;">${logoHTML}</div>

        <div class="medium-text">Versova</div>
        <div class="center big-text">${counter}</div> 
    </div>
    
    <div class="box-wrapper">
        <div class="box">
            <div class="huge-text">${kot_code.replace('KTR-', '')}</div>
        </div>
    </div>
    <div style="font-size: 10px;">Bill: ${orderId}</div>

    <div style="display:flex; justify-content:space-between; font-size: 10px;">
     <span style="font-size: 10px;">Date : ${new Date().toLocaleDateString()}</span>
     <span style="font-size: 10px;">Time : ${new Date().toLocaleTimeString()}</span>
    </div>
   
    <div style="font-size: 10px;">Type: ${orderType}</div>
    
    <div class="divider"></div>
    
    <div style="margin-bottom:5px; font-weight:900; border-bottom:1px solid #000;">ITEMS:</div>
    ${items.map(item => `
    <div class="item-row">
        <span class="qty">${item.quantity}</span>
        <span>${item.itemName}</span>
    </div>`).join('')}
    
    <div class="divider"></div>
</body>
</html>`;
};

// ==================== ROUTES ====================

app.post('/print/food-kot', async (req, res) => {
  const html = generateHTML('food-kot', req.body);

  // Check if there are food items
  if (!html) {
    return res.json({
      success: true,
      message: 'No food items to print',
      skipped: true
    });
  }

  const result = await printService.printHTML(html, `Food_KOT_${req.body.orderId}`);
  res.json(result);
});

app.post('/print/coffee-kot', async (req, res) => {
  const html = generateHTML('coffee-kot', req.body);

  // Check if there are coffee items
  if (!html) {
    return res.json({
      success: true,
      message: 'No coffee items to print',
      skipped: true
    });
  }

  const result = await printService.printHTML(html, `Coffee_KOT_${req.body.orderId}`);
  res.json(result);
});

app.post('/print/bill', async (req, res) => {
  const result = await printService.printHTML(generateHTML('bill', req.body), `Bill_${req.body.orderId}`);
  res.json(result);
});

app.get('/health', async (req, res) => {
  res.json({ status: '🟢 LIVE', mode: CONFIG.PRINT_MODE });
});

// ===================  KIOSK BROWSER LAUNCHER ====================
const KioskLauncher = require('./kiosk-launcher');
let kioskBrowser = null;

// Load configuration
let kioskConfig = {
  kioskUrl: 'https://your-kiosk-app.com',
  enableKioskMode: false,
  restartBrowserOnCrash: true,
  chromePath: './chrome-win/chrome.exe',
  chromeArgs: [
    '--kiosk',
    '--no-first-run',
    '--disable-infobars',
    '--disable-session-crashed-bubble',
    '--disable-translate',
    '--disable-features=TranslateUI',
    '--autoplay-policy=no-user-gesture-required'
  ]
};

// Try to load config.json if it exists
try {
  if (fs.existsSync(path.join(__dirname, 'config.json'))) {
    const configFile = fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8');
    kioskConfig = JSON.parse(configFile);
    logger.info('✅ Loaded configuration from config.json');
  }
} catch (e) {
  logger.warn('Could not load config.json, using defaults');
}

// Start Server
app.listen(CONFIG.PORT, () => {
  logger.startup(`KTR Print Service listening on port ${CONFIG.PORT}`);
  logger.startup(`Health Check: http://localhost:${CONFIG.PORT}/health`);

  // Launch kiosk browser after server is ready
  if (kioskConfig.enableKioskMode) {
    setTimeout(() => {
      kioskBrowser = new KioskLauncher(kioskConfig, logger);
      kioskBrowser.launch();
    }, 2000); // Wait 2 seconds for server to be fully ready
  } else {
    logger.info('ℹ️  Kiosk mode disabled. Set "enableKioskMode": true in config.json to enable.');
  }
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down...');
  if (kioskBrowser) {
    kioskBrowser.close();
  }
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Shutting down...');
  if (kioskBrowser) {
    kioskBrowser.close();
  }
  process.exit(0);
});
