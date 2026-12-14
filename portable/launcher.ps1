$ErrorActionPreference = "Stop"

$PortableDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $PortableDir
$ElectronExe = Join-Path $PortableDir "node_modules\electron\dist\electron.exe"
$MainScript = Join-Path $PortableDir "electron-main.cjs"
$DistIndex = Join-Path $ProjectDir "dist\index.html"

if (-not (Test-Path -LiteralPath $DistIndex)) {
  Write-Error "Missing dist\index.html. Please run: npm run build"
  exit 1
}

if (-not (Test-Path -LiteralPath $ElectronExe)) {
  Write-Error "Missing portable Electron runtime. Please run npm install in portable\"
  exit 1
}

Start-Process -FilePath $ElectronExe -ArgumentList "`"$MainScript`"" -WorkingDirectory $ProjectDir
