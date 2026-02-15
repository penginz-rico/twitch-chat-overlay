$DesktopPath = [System.Environment]::GetFolderPath('Desktop')
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$DesktopPath\Twitch Chat Overlay.lnk")
$Shortcut.TargetPath = "$PSScriptRoot\release\win-unpacked\Twitch Chat Overlay.exe"
$Shortcut.WorkingDirectory = "$PSScriptRoot\release\win-unpacked"
$Shortcut.Description = "Transparent Twitch Chat Overlay for Gaming"
$Shortcut.Save()
Write-Host "Desktop shortcut created: $DesktopPath\Twitch Chat Overlay.lnk"
