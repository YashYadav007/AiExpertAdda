$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $root 'data\server.pid'
if (-not (Test-Path -LiteralPath $pidFile)) {
    Write-Output 'No Adda server PID file.'
    exit 0
}

$addaPid = [int](Get-Content -LiteralPath $pidFile -Raw)
$process = Get-CimInstance Win32_Process -Filter "ProcessId=$addaPid"
if ($process) {
    $expected = Join-Path $root '.venv\Scripts\python.exe'
    if ($process.CommandLine -notlike "*$expected*" -or
        $process.CommandLine -notmatch '\s-m\s+backend\.manage\s+serve\s*$') {
        throw 'The recorded PID belongs to a different command.'
    }
    Stop-Process -Id $addaPid
    Wait-Process -Id $addaPid -Timeout 10 -ErrorAction SilentlyContinue
    if (Get-Process -Id $addaPid -ErrorAction SilentlyContinue) {
        throw 'The recorded process is still running.'
    }
}
Remove-Item -LiteralPath $pidFile
