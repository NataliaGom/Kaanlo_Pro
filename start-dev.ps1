[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$frontend = Join-Path $root 'frontend'
$python = @('.venv\Scripts\python.exe', '.venv-win\Scripts\python.exe') |
    ForEach-Object { Join-Path $root $_ } |
    Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
    Select-Object -First 1

if (-not $python) { throw 'Crea el entorno virtual e instala el backend como indica README.md.' }
if (-not (Test-Path -LiteralPath (Join-Path $frontend 'node_modules\vite\bin\vite.js'))) {
    throw 'Instala el frontend con npm.cmd --prefix frontend ci.'
}
$node = (Get-Command node.exe -ErrorAction Stop).Source
$logDir = Join-Path $root '.run'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$started = @()

try {
    $backend = Start-Process -FilePath $python -WorkingDirectory $root -WindowStyle Hidden -PassThru `
        -ArgumentList '-m uvicorn backend.main:app --host 127.0.0.1 --port 8000' `
        -RedirectStandardOutput (Join-Path $logDir 'backend.out.log') `
        -RedirectStandardError (Join-Path $logDir 'backend.err.log')
    $started += $backend
    $web = Start-Process -FilePath $node -WorkingDirectory $frontend -WindowStyle Hidden -PassThru `
        -ArgumentList 'node_modules/vite/bin/vite.js --host localhost --port 5173 --strictPort' `
        -RedirectStandardOutput (Join-Path $logDir 'frontend.out.log') `
        -RedirectStandardError (Join-Path $logDir 'frontend.err.log')
    $started += $web
    Write-Host 'Kaanlo  http://localhost:5173'
    Write-Host 'Swagger http://localhost:8000/docs'
    Write-Host "Registros en $logDir. Pulsa Ctrl+C para detener los servicios."
    while (-not $backend.HasExited -and -not $web.HasExited) { Start-Sleep -Milliseconds 500 }
    throw "Un servicio se detuvo. Revisa los registros en $logDir."
} finally {
    foreach ($process in $started) {
        if (-not $process.HasExited) {
            Stop-Process -Id $process.Id -ErrorAction SilentlyContinue
        }
        $process.Dispose()
    }
}
