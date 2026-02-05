; KTR Print Service - NSIS Installer Script
; Nullsoft Scriptable Install System (NSIS)
; Download NSIS from: https://nsis.sourceforge.io/Download

; Settings
!define APPNAME "KTR Kiosk Staff"
!define COMPANYNAME "KTR"
!define DESCRIPTION "KTR Kiosk Staff - Print Service with Browser Launcher"
!define VERSIONMAJOR 1
!define VERSIONMINOR 0
!define VERSIONBUILD 0

; Installer Settings
Name "${APPNAME}"
OutFile "KTR-Kiosk-Staff-Installer.exe"
Icon "Logo.ico"
InstallDir "$PROGRAMFILES\${APPNAME}"
RequestExecutionLevel admin

; Pages
Page directory
Page instfiles

; Sections
Section "Install"
    SetOutPath "$INSTDIR"
    
    ; Copy application files
    File "build\KTR-Print-Service.exe"
    File "build\config.json"
    File "build\ktr-logo.png"
    File "build\README.txt"
    
    ; Copy portable Chrome (if exists - optional)
    File /nonfatal /r "build\chrome-win"
    
    ; Create Start Menu shortcuts
    CreateDirectory "$SMPROGRAMS\${APPNAME}"
    CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\KTR-Print-Service.exe"
    CreateShortcut "$SMPROGRAMS\${APPNAME}\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
    
    ; Create Desktop shortcut
    CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\KTR-Print-Service.exe"
    
    ; Add to startup (auto-run on Windows startup)
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "KTR Kiosk Staff" "$INSTDIR\KTR-Print-Service.exe"
    
    ; Write uninstaller
    WriteUninstaller "$INSTDIR\Uninstall.exe"
    
    ; Add/Remove Programs entry
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayName" "${APPNAME}"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "UninstallString" "$INSTDIR\Uninstall.exe"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayVersion" "${VERSIONMAJOR}.${VERSIONMINOR}.${VERSIONBUILD}"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "Publisher" "${COMPANYNAME}"
    
    MessageBox MB_OK "${APPNAME} has been installed successfully!$\n$\nIMPORTANT: Edit config.json in the installation folder to set your kiosk URL before first run."
SectionEnd

; Uninstaller
Section "Uninstall"
    ; Remove startup entry
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "KTR Kiosk Staff"
    
    ; Remove files
    Delete "$INSTDIR\KTR-Print-Service.exe"
    Delete "$INSTDIR\config.json"
    Delete "$INSTDIR\ktr-logo.png"
    Delete "$INSTDIR\README.txt"
    Delete "$INSTDIR\Uninstall.exe"
    
    ; Remove Chrome folder
    RMDir /r "$INSTDIR\chrome-win"
    
    ; Remove shortcuts
    Delete "$DESKTOP\${APPNAME}.lnk"
    Delete "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk"
    Delete "$SMPROGRAMS\${APPNAME}\Uninstall.lnk"
    RMDir "$SMPROGRAMS\${APPNAME}"
    
    ; Remove installation folder
    RMDir "$INSTDIR"
    
    ; Remove registry entries
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}"
    
    MessageBox MB_OK "${APPNAME} has been uninstalled."
SectionEnd
