param([string]$Runtime = $env:ATLAS_RUNTIME, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$local = 'http://127.0.0.1:8766'
$stateDir = Join-Path $env:LOCALAPPDATA 'HeritageAtlas'
$repo = $PSScriptRoot
$env:ATLAS_WEB_PORT = '8766'
$env:ATLAS_RUNTIME = $Runtime
$ProgressPreference = 'SilentlyContinue'

function Test-Atlas($origin) {
    try {
        $result = Invoke-RestMethod "$origin/health" -TimeoutSec 5
        return $result.application -eq 'heritage-atlas-platform'
    } catch { return $false }
}

New-Item -ItemType Directory -Force $stateDir | Out-Null
$lock = [Threading.Mutex]::new($false, 'Local\HeritageAtlasDemoStartup')
$held = $false
try {
    try { $held = $lock.WaitOne(240000) } catch [Threading.AbandonedMutexException] { $held = $true }
    if (!$held) { throw 'Another Atlas startup is still in progress.' }
    if (!(Test-Atlas $local)) {
        $web = Start-Process (Get-Process -Id $PID).Path -ArgumentList '-NoProfile','-File','local.ps1','web' -WorkingDirectory $repo -WindowStyle Hidden -PassThru
        $until = (Get-Date).AddMinutes(3)
        while (!(Test-Atlas $local)) {
            if ($web.HasExited -or (Get-Date) -gt $until) { throw 'The local Atlas service could not start.' }
            Start-Sleep -Seconds 1
        }
    }
    $deadline = (Get-Date).AddMinutes(2)
    do {
        try {
            $catalog = Invoke-RestMethod "$local/api/catalog" -TimeoutSec 10
            $id = $catalog.sites[0]._id
            $page = Invoke-RestMethod "$local/api/sites/$id" -TimeoutSec 10
            if ($page.MongoDB.site -and $page.Neo4j -and $page.PostgreSQL -and $page.cache_status -in @('miss','hit')) { break }
        } catch {
            if ((Get-Date) -ge $deadline) { throw }
        }
        if ((Get-Date) -ge $deadline) { throw 'The Atlas database services are not ready.' }
        Start-Sleep -Seconds 2
    } while ($true)
    if (!$NoBrowser) { Start-Process "$local/" }
    $status = "$(Get-Date -Format s) Ready: $local/"
    Set-Content -LiteralPath (Join-Path $stateDir 'last-start.txt') -Value $status
    Write-Output $status
} catch {
    $message = $_.Exception.Message
    if ($held) { $lock.ReleaseMutex(); $held = $false }
    Set-Content -LiteralPath (Join-Path $stateDir 'last-start.txt') -Value "$(Get-Date -Format s) $message"
    if (!$NoBrowser) {
        Add-Type -AssemblyName PresentationFramework
        [System.Windows.MessageBox]::Show($message, 'Heritage Atlas startup') | Out-Null
    }
    throw
} finally {
    if ($held) { $lock.ReleaseMutex() }
    $lock.Dispose()
}
