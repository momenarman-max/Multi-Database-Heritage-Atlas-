param([string]$Runtime = $env:ATLAS_RUNTIME, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$site = 'https://palestine-heritage-atlas-main.wael2yasser3.chatgpt.site'
$local = 'http://127.0.0.1:8766'
$stateDir = Join-Path $env:LOCALAPPDATA 'HeritageAtlas'
$stateFile = Join-Path $stateDir 'tunnel.json'
$secretFile = Join-Path $stateDir 'registration.dpapi'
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

function Start-AtlasTunnel {
    $installed = Get-Command cloudflared.exe -ErrorAction SilentlyContinue
    $exe = if ($installed) { $installed.Source } else { Join-Path ${env:ProgramFiles(x86)} 'cloudflared/cloudflared.exe' }
    $log = Join-Path $stateDir ('cloudflared-' + [guid]::NewGuid().ToString('N') + '.log')
    $argsList = @('tunnel','--protocol','http2','--http-host-header','127.0.0.1:8766','--url',$local)
    $process = Start-Process -FilePath $exe -ArgumentList $argsList -WindowStyle Hidden -RedirectStandardError $log -PassThru
    $ready = $false
    try {
        $until = (Get-Date).AddSeconds(100)
        while (!$process.HasExited -and (Get-Date) -lt $until) {
            $match = Select-String -LiteralPath $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com\b' | Select-Object -First 1
            if ($match) {
                $origin = $match.Matches[0].Value
                if (Select-String -LiteralPath $log -SimpleMatch 'Registered tunnel connection' -Quiet) {
                    $record = @{pid=$process.Id; started=$process.StartTime.ToUniversalTime().Ticks.ToString(); origin=$origin}
                    $record | ConvertTo-Json | Set-Content -LiteralPath $stateFile -Encoding UTF8
                    $ready = $true
                    return $origin
                }
            }
            Start-Sleep -Seconds 1
        }
        throw "Tunnel startup failed. See $log"
    } finally {
        if (!$ready -and !$process.HasExited) { $process.Kill() }
    }
}

function Get-AtlasTunnel {
    if (Test-Path $stateFile) {
        $record = Get-Content $stateFile -Raw | ConvertFrom-Json
        $process = Get-Process -Id $record.pid -ErrorAction SilentlyContinue
        if ($process -and $process.ProcessName -eq 'cloudflared' -and
            $process.StartTime.ToUniversalTime().Ticks.ToString() -eq $record.started -and
            ($record.origin -match '^https://[a-z0-9-]+\.trycloudflare\.com$')) {
            if (Test-Atlas $record.origin) { return $record.origin }
            # An expired quick tunnel can leave its connector running.
            $replacement = Start-AtlasTunnel
            if (!$process.HasExited) { $process.Kill() }
            return $replacement
        }
    }
    return Start-AtlasTunnel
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
    $origin = Get-AtlasTunnel
    $protected = (Get-Content -LiteralPath $secretFile -Raw).Trim() | ConvertTo-SecureString
    $key = ([Net.NetworkCredential]::new('', $protected)).Password
    $body = @{origin=$origin} | ConvertTo-Json -Compress
    $registered = $false
    $deadline = (Get-Date).AddMinutes(3)
    do {
        try {
            if (!$registered) {
                Invoke-RestMethod "$site/_atlas/register-tunnel" -Method Post -ContentType 'application/json' -Headers @{'X-Atlas-Registration'=$key} -Body $body -TimeoutSec 15 | Out-Null
                $registered = $true
            }
            if (!(Test-Atlas $site)) { throw 'The public site has not reached the local service yet.' }
            break
        } catch {
            if ((Get-Date) -ge $deadline) { throw }
            Start-Sleep -Seconds 2
        }
    } while ($true)
    $status = "$(Get-Date -Format s) Ready: $local/ and $site/"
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
