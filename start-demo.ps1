param([string]$Runtime = $env:ATLAS_RUNTIME, [switch]$NoBrowser, [switch]$Docker)
$ErrorActionPreference = 'Stop'
$local = 'http://127.0.0.1:8766'
$stateDir = Join-Path $env:LOCALAPPDATA 'HeritageAtlas'
$repo = $PSScriptRoot
$ProgressPreference = 'SilentlyContinue'

function Test-Atlas($origin) {
    try {
        $result = Invoke-RestMethod "$origin/health" -TimeoutSec 5
        return $result.application -eq 'heritage-atlas-platform'
    } catch { return $false }
}

function Test-AtlasSampleUpgrade($Catalog, $Sample) {
    # Recognise an older classroom catalogue by its IDs. Leave custom catalogues alone.
    $missing = $false
    foreach ($name in 'sites','tours','guides','guesthouses') {
        $expected = @($Sample.$name._id)
        $stored = @($Catalog.$name._id)
        if ($stored.Count -eq 0 -or $null -eq $stored[0] -or $null -eq $expected[0]) { return $false }
        foreach ($id in $stored) {
            if ($id -notin $expected) { return $false }
        }
        if ($stored.Count -lt $expected.Count) { $missing = $true }
    }
    return $missing
}

function Start-AtlasCompose {
    if (!(Get-Command docker -ErrorAction SilentlyContinue)) {
        throw 'Install Docker Desktop or provide the prepared native runtime with -Runtime.'
    }
    Push-Location -LiteralPath $repo
    try {
        if (!(Test-Path -LiteralPath '.env')) {
            Copy-Item -LiteralPath '.env.example' -Destination '.env'
        }
        docker compose up -d --wait redis web
        if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop and check docker compose logs.' }
        $catalog = Invoke-RestMethod "$local/api/catalog" -TimeoutSec 15
        if ($null -eq $catalog.sites) { throw 'Missing sites field in the Atlas catalogue.' }
        $sample = (Get-Content -LiteralPath 'hosted-site/catalog.json' -Raw -Encoding UTF8 | ConvertFrom-Json).catalog
        if ($catalog.sites.Count -eq 0 -or (Test-AtlasSampleUpgrade $catalog $sample)) {
            Write-Output 'Loading missing Atlas sample records.'
            docker compose run --rm --no-deps app seed
            if ($LASTEXITCODE -ne 0) { throw 'Could not load the Atlas sample data.' }
            $catalog = Invoke-RestMethod "$local/api/catalog" -TimeoutSec 15
            if ($catalog.sites.Count -eq 0 -or (Test-AtlasSampleUpgrade $catalog $sample)) {
                throw 'Sample data is still outdated. Run docker compose build app web and start the demo again.'
            }
        }
    } finally {
        Pop-Location
    }
}

New-Item -ItemType Directory -Force $stateDir | Out-Null
$lock = [Threading.Mutex]::new($false, 'Local\HeritageAtlasDemoStartup')
$held = $false
try {
    try { $held = $lock.WaitOne(240000) } catch [Threading.AbandonedMutexException] { $held = $true }
    if (!$held) { throw 'Another Atlas startup is still in progress.' }
    $portable = if ($Runtime) { $Runtime } else { Join-Path $repo '../../work' }
    $nativeReady = !$Docker -and (Test-Atlas $local)
    $nativeInstalled = Test-Path -LiteralPath (Join-Path $portable 'venv/Scripts/python.exe')
    if ($Docker -or (!$nativeReady -and !$nativeInstalled)) {
        $local = 'http://127.0.0.1:8765'
        if ($Docker -or !(Test-Atlas $local)) { Start-AtlasCompose }
    } elseif (!$nativeReady) {
        $env:ATLAS_WEB_PORT = '8766'
        $env:ATLAS_RUNTIME = $Runtime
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
            # Leave the first site (Hebron) cold for the presenter's Redis demonstration.
            $id = $catalog.sites[-1]._id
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
