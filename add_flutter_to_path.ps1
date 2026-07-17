# Add Flutter to System PATH permanently
# Run this once with Administrator privileges

$flutterPath = "E:\flutter\bin"

# Get current system PATH
$currentPath = [Environment]::GetEnvironmentVariable("Path", "Machine")

# Check if Flutter is already in PATH
if ($currentPath -notlike "*$flutterPath*") {
    # Add Flutter to PATH
    $newPath = $currentPath + ";" + $flutterPath
    [Environment]::SetEnvironmentVariable("Path", $newPath, "Machine")
    Write-Host "Flutter added to system PATH successfully!" -ForegroundColor Green
    Write-Host "Please restart PowerShell/Command Prompt for changes to take effect." -ForegroundColor Yellow
} else {
    Write-Host "Flutter is already in system PATH." -ForegroundColor Green
}

# Also add to current session
$env:Path += ";$flutterPath"
Write-Host "Flutter added to current session." -ForegroundColor Green

