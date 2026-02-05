/**
 * Kiosk Browser Launcher
 * Launches Chrome in kiosk mode to display the web app
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class KioskLauncher {
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
        this.browser = null;
        this.restartAttempts = 0;
        this.maxRestartAttempts = 5;
    }

    /**
     * Find Chrome executable path
     */
    findChromePath() {
        // Try config path first (portable Chrome)
        if (this.config.chromePath && fs.existsSync(this.config.chromePath)) {
            return this.config.chromePath;
        }

        // Try common Chrome installation paths on Windows
        const possiblePaths = [
            path.join(process.env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
            path.join(process.env['ProgramFiles(x86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'),
            path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
        ];

        for (const chromePath of possiblePaths) {
            if (fs.existsSync(chromePath)) {
                return chromePath;
            }
        }

        return null;
    }

    /**
     * Launch Chrome in kiosk mode
     */
    async launch() {
        if (!this.config.enableKioskMode) {
            this.logger.info('Kiosk mode disabled in config');
            return;
        }

        const chromePath = this.findChromePath();
        if (!chromePath) {
            this.logger.error('❌ Chrome not found! Please install Chrome or provide portable Chrome.');
            return;
        }

        this.logger.startup(`🌐 Launching kiosk browser: ${this.config.kioskUrl}`);
        this.logger.info(`Chrome path: ${chromePath}`);

        const args = [
            ...this.config.chromeArgs,
            `--app=${this.config.kioskUrl}`,
            '--disable-background-timer-throttling',
            '--disable-renderer-backgrounding',
            '--disable-backgrounding-occluded-windows'
        ];

        try {
            this.browser = spawn(chromePath, args, {
                detached: false,
                stdio: 'ignore'
            });

            this.browser.on('error', (err) => {
                this.logger.error('Browser error:', err);
                this.handleBrowserCrash();
            });

            this.browser.on('exit', (code) => {
                if (code !== 0 && code !== null) {
                    this.logger.warn(`Browser exited with code: ${code}`);
                    this.handleBrowserCrash();
                }
            });

            this.logger.startup('✅ Kiosk browser launched successfully');
            this.restartAttempts = 0;

        } catch (error) {
            this.logger.error('Failed to launch browser:', error);
            this.handleBrowserCrash();
        }
    }

    /**
     * Handle browser crash and restart
     */
    handleBrowserCrash() {
        if (!this.config.restartBrowserOnCrash) {
            this.logger.warn('Browser restart disabled in config');
            return;
        }

        if (this.restartAttempts >= this.maxRestartAttempts) {
            this.logger.error(`❌ Browser crashed ${this.maxRestartAttempts} times. Giving up.`);
            return;
        }

        this.restartAttempts++;
        this.logger.warn(`⚠️ Restarting browser (attempt ${this.restartAttempts}/${this.maxRestartAttempts})...`);

        setTimeout(() => {
            this.launch();
        }, 5000); // Wait 5 seconds before restart
    }

    /**
     * Close the browser
     */
    close() {
        if (this.browser) {
            this.logger.info('Closing kiosk browser...');
            this.browser.kill();
            this.browser = null;
        }
    }
}

module.exports = KioskLauncher;
