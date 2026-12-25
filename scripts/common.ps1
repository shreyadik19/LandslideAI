# Shared helpers for start.bat and viewdb.bat.
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$script:ScriptsDir = $PSScriptRoot
$script:ProjectRoot = Split-Path -Parent $script:ScriptsDir
$script:BackendDir = Join-Path $script:ProjectRoot "backend"
$script:FrontendDir = Join-Path $script:ProjectRoot "frontend"
$script:BackendEnv = Join-Path $script:BackendDir ".env"
$script:FrontendEnv = Join-Path $script:FrontendDir ".env"
$script:LastDbToolError = ""

function Write-Step {
    param([string]$Message)
    Write-Host "[setup] $Message" -ForegroundColor Cyan
}

function Write-Ok {
    param([string]$Message)
    Write-Host "[ok]    $Message" -ForegroundColor Green
}

function Write-Warn {
    param([string]$Message)
    Write-Host "[warn]  $Message" -ForegroundColor Yellow
}

function Stop-Setup {
    param([string]$Message)
    throw $Message
}

function Invoke-Native {
    # Windows PowerShell 5.1 turns native stderr into a terminating error when
    # ErrorActionPreference is Stop. Relax it here and merge the streams so pip,
    # npm, Alembic and seed output never aborts setup on a harmless warning.
    param(
        [Parameter(Mandatory = $true)][string]$FilePath,
        [string[]]$Arguments = @()
    )
    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & $FilePath @Arguments 2>&1 | ForEach-Object {
            if ($_ -is [System.Management.Automation.ErrorRecord]) {
                Write-Host ([string]$_.Exception.Message)
            } else {
                Write-Host ([string]$_)
            }
        }
        $code = $LASTEXITCODE
        if ($null -eq $code) { $code = 0 }
        return [int]$code
    } finally {
        $ErrorActionPreference = $previous
    }
}

function Invoke-NativeCapture {
    param(
        [Parameter(Mandatory = $true)][string]$FilePath,
        [string[]]$Arguments = @()
    )
    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $raw = & $FilePath @Arguments 2>&1
        $code = $LASTEXITCODE
        if ($null -eq $code) { $code = 0 }
        $output = New-Object System.Collections.Generic.List[string]
        foreach ($item in @($raw)) {
            if ($item -is [System.Management.Automation.ErrorRecord]) {
                [void]$output.Add([string]$item.Exception.Message)
            } else {
                [void]$output.Add([string]$item)
            }
        }
        return [pscustomobject]@{
            ExitCode = [int]$code
            Output = @($output)
        }
    } finally {
        $ErrorActionPreference = $previous
    }
}

function Invoke-NativeInteractive {
    # Keeps stdin/stdout attached for the interactive database viewer.
    param(
        [Parameter(Mandatory = $true)][string]$FilePath,
        [string[]]$Arguments = @()
    )
    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & $FilePath @Arguments | Out-Host
        $code = $LASTEXITCODE
        if ($null -eq $code) { $code = 0 }
        return [int]$code
    } finally {
        $ErrorActionPreference = $previous
    }
}

function New-RandomHex {
    param([int]$Bytes = 32)
    $buffer = New-Object byte[] $Bytes
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($buffer)
    } finally {
        $rng.Dispose()
    }
    return -join ($buffer | ForEach-Object { $_.ToString("x2") })
}

function New-RandomPassword {
    param([int]$Bytes = 8)
    return (New-RandomHex -Bytes $Bytes)
}

function Get-Sha256 {
    param([Parameter(Mandatory = $true)][string]$Path)
    $stream = [System.IO.File]::OpenRead($Path)
    try {
        $sha = [System.Security.Cryptography.SHA256]::Create()
        try {
            $bytes = $sha.ComputeHash($stream)
            return ([System.BitConverter]::ToString($bytes) -replace '-', '')
        } finally {
            $sha.Dispose()
        }
    } finally {
        $stream.Dispose()
    }
}

function Get-EnvMap {
    param([string]$Path)
    if ([string]::IsNullOrWhiteSpace($Path)) { $Path = $script:BackendEnv }
    $map = [ordered]@{}
    if (-not (Test-Path -LiteralPath $Path)) { return $map }
    foreach ($line in Get-Content -LiteralPath $Path) {
        if ($line -match '^\s*#' -or $line -match '^\s*$') { continue }
        $index = $line.IndexOf('=')
        if ($index -gt 0) {
            $key = $line.Substring(0, $index).Trim()
            $value = $line.Substring($index + 1).Trim()
            if ($value.Length -ge 2) {
                if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
                    $value = $value.Substring(1, $value.Length - 2)
                }
            }
            $map[$key] = $value
        }
    }
    return $map
}

function Set-EnvValue {
    param(
        [string]$Key,
        [string]$Value,
        [string]$Path
    )
    if ([string]::IsNullOrWhiteSpace($Path)) { $Path = $script:BackendEnv }
    $parent = Split-Path -Parent $Path
    if ($parent -and -not (Test-Path -LiteralPath $parent)) {
        New-Item -ItemType Directory -Force -Path $parent | Out-Null
    }

    $lines = New-Object System.Collections.Generic.List[string]
    if (Test-Path -LiteralPath $Path) {
        foreach ($line in Get-Content -LiteralPath $Path) { [void]$lines.Add($line) }
    }

    $pattern = '^\s*' + [regex]::Escape($Key) + '\s*='
    $found = $false
    for ($i = 0; $i -lt $lines.Count; $i++) {
        if ($lines[$i] -match $pattern) {
            $lines[$i] = "$Key=$Value"
            $found = $true
            break
        }
    }
    if (-not $found) { [void]$lines.Add("$Key=$Value") }

    $utf8 = New-Object System.Text.UTF8Encoding -ArgumentList $false
    [System.IO.File]::WriteAllLines($Path, $lines, $utf8)
}

function Ensure-BackendEnv {
    if (-not (Test-Path -LiteralPath $script:BackendEnv)) {
        $example = Join-Path $script:BackendDir ".env.example"
        if (Test-Path -LiteralPath $example) {
            Copy-Item -LiteralPath $example -Destination $script:BackendEnv
        } else {
            $content = @(
                "APP_NAME=LandslideAI",
                "ENVIRONMENT=development",
                "SECRET_KEY=replace-with-a-long-random-secret",
                "ACCESS_TOKEN_EXPIRE_MINUTES=60",
                "CORS_ORIGINS=http://localhost:5173",
                "SEED_ADMIN_PASSWORD=$(New-RandomPassword)",
                "SEED_DEMO_PASSWORD=$(New-RandomPassword)"
            )
            $utf8 = New-Object System.Text.UTF8Encoding -ArgumentList $false
            [System.IO.File]::WriteAllLines($script:BackendEnv, $content, $utf8)
        }
        Write-Ok "Created backend/.env"
    }

    $map = Get-EnvMap -Path $script:BackendEnv
    if (-not $map.Contains("SECRET_KEY") -or [string]::IsNullOrWhiteSpace([string]$map["SECRET_KEY"]) -or $map["SECRET_KEY"] -eq "replace-with-a-long-random-secret") {
        Set-EnvValue -Key "SECRET_KEY" -Value (New-RandomHex 32)
    }
    if (-not $map.Contains("SEED_ADMIN_PASSWORD") -or [string]::IsNullOrWhiteSpace([string]$map["SEED_ADMIN_PASSWORD"])) {
        Set-EnvValue -Key "SEED_ADMIN_PASSWORD" -Value (New-RandomPassword)
    }
    if (-not $map.Contains("SEED_DEMO_PASSWORD") -or [string]::IsNullOrWhiteSpace([string]$map["SEED_DEMO_PASSWORD"])) {
        Set-EnvValue -Key "SEED_DEMO_PASSWORD" -Value (New-RandomPassword)
    }
    if (-not $map.Contains("CORS_ORIGINS") -or [string]::IsNullOrWhiteSpace([string]$map["CORS_ORIGINS"])) {
        Set-EnvValue -Key "CORS_ORIGINS" -Value "http://localhost:5173"
    }
    if (-not $map.Contains("ACCESS_TOKEN_EXPIRE_MINUTES")) {
        Set-EnvValue -Key "ACCESS_TOKEN_EXPIRE_MINUTES" -Value "60"
    }
    if (-not $map.Contains("APP_NAME")) { Set-EnvValue -Key "APP_NAME" -Value "LandslideAI" }
    if (-not $map.Contains("ENVIRONMENT")) { Set-EnvValue -Key "ENVIRONMENT" -Value "development" }
}

function Ensure-FrontendEnv {
    if (-not (Test-Path -LiteralPath $script:FrontendEnv)) {
        $example = Join-Path $script:FrontendDir ".env.example"
        if (Test-Path -LiteralPath $example) {
            Copy-Item -LiteralPath $example -Destination $script:FrontendEnv
        } else {
            Set-EnvValue -Key "VITE_API_BASE_URL" -Value "http://localhost:8000" -Path $script:FrontendEnv
        }
    }
    $map = Get-EnvMap -Path $script:FrontendEnv
    if (-not $map.Contains("VITE_API_BASE_URL") -or [string]::IsNullOrWhiteSpace([string]$map["VITE_API_BASE_URL"])) {
        Set-EnvValue -Key "VITE_API_BASE_URL" -Value "http://localhost:8000" -Path $script:FrontendEnv
    }
}

function Get-PythonVersionInfo {
    param([string]$Exe)
    try {
        $result = Invoke-NativeCapture -FilePath $Exe -Arguments @("-c", "import sys; print(str(sys.version_info[0]) + '.' + str(sys.version_info[1]))")
        if ($result.ExitCode -ne 0 -or $result.Output.Count -eq 0) { return $null }
        $line = ([string]$result.Output[-1]).Trim()
        if ($line -notmatch '^(\d+)\.(\d+)$') { return $null }
        return [pscustomobject]@{
            Exe = $Exe
            Major = [int]$Matches[1]
            Minor = [int]$Matches[2]
        }
    } catch {
        return $null
    }
}

function Find-Python {
    $paths = New-Object System.Collections.Generic.List[string]

    $launcher = Get-Command py.exe -ErrorAction SilentlyContinue
    if ($launcher) {
        try {
            $latest = Invoke-NativeCapture -FilePath $launcher.Source -Arguments @("-3", "-c", "import sys; print(sys.executable)")
            if ($latest.ExitCode -eq 0 -and $latest.Output.Count -gt 0) {
                [void]$paths.Add(([string]$latest.Output[-1]).Trim())
            }
        } catch { }

        try {
            $installed = Invoke-NativeCapture -FilePath $launcher.Source -Arguments @("-0p")
            foreach ($line in @($installed.Output)) {
                $text = ([string]$line).Trim()
                if ($text -match '([A-Za-z]:\\.*?python(?:[0-9]+(?:\.[0-9]+)*)?w?\.exe)\s*$') {
                    [void]$paths.Add($Matches[1])
                }
            }
        } catch { }
    }

    foreach ($name in @("python.exe", "python3.exe")) {
        $command = Get-Command $name -ErrorAction SilentlyContinue
        if ($command) { [void]$paths.Add($command.Source) }
    }

    $patterns = New-Object System.Collections.Generic.List[string]
    if ($env:LOCALAPPDATA) {
        [void]$patterns.Add((Join-Path $env:LOCALAPPDATA "Programs\Python\Python3*\python.exe"))
    }
    [void]$patterns.Add("C:\Python3*\python.exe")
    [void]$patterns.Add("C:\Program Files\Python3*\python.exe")
    [void]$patterns.Add("C:\Program Files (x86)\Python3*\python.exe")
    foreach ($pattern in $patterns) {
        foreach ($file in @(Get-ChildItem -Path $pattern -File -ErrorAction SilentlyContinue)) {
            [void]$paths.Add($file.FullName)
        }
    }

    $seen = @{}
    $found = New-Object System.Collections.Generic.List[object]
    foreach ($path in $paths) {
        if ([string]::IsNullOrWhiteSpace($path)) { continue }
        try {
            $full = [System.IO.Path]::GetFullPath($path)
        } catch {
            continue
        }
        if (-not (Test-Path -LiteralPath $full -PathType Leaf)) { continue }
        $key = $full.ToLowerInvariant()
        if ($seen.ContainsKey($key)) { continue }
        $seen[$key] = $true

        $info = Get-PythonVersionInfo -Exe $full
        if ($null -eq $info) { continue }
        if ($info.Major -ne 3 -or $info.Minor -lt 10) { continue }
        [void]$found.Add([pscustomobject]@{
            Exe = $full
            Version = "$($info.Major).$($info.Minor)"
            Minor = $info.Minor
        })
    }

    if ($found.Count -eq 0) { return $null }
    $sorted = @($found | Sort-Object -Property Minor -Descending)
    return $sorted[0]
}

function Install-PythonIfNeeded {
    $python = Find-Python
    if ($python) { return $python }

    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if (-not $winget) { return $null }

    Write-Warn "No Python 3.10+ installation was found."

    $packageId = $null
    try {
        $search = Invoke-NativeCapture -FilePath $winget.Source -Arguments @("search", "--source", "winget", "--accept-source-agreements", "Python.Python.3")
        $matches = New-Object System.Collections.Generic.List[object]
        foreach ($line in @($search.Output)) {
            foreach ($match in [regex]::Matches([string]$line, '\bPython\.Python\.3\.(\d+)\b')) {
                [void]$matches.Add([pscustomobject]@{
                    Id = $match.Value
                    Minor = [int]$match.Groups[1].Value
                })
            }
        }
        if ($matches.Count -gt 0) {
            $packageId = ($matches | Sort-Object -Property Minor -Descending | Select-Object -First 1).Id
        }
    } catch { }

    if ([string]::IsNullOrWhiteSpace($packageId)) {
        Write-Warn "Install Python 3.10 or newer from https://www.python.org/downloads/ and rerun start.bat."
        return $null
    }

    $answer = Read-Host "Install $packageId with winget now? [Y/n]"
    if ($answer -match '^[nN]') { return $null }

    Write-Step "Installing $packageId with winget..."
    $code = Invoke-Native -FilePath $winget.Source -Arguments @("install", "--id", $packageId, "-e", "--silent", "--accept-package-agreements", "--accept-source-agreements")
    if ($code -ne 0) {
        Write-Warn "winget could not install Python (exit $code)."
        return $null
    }
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User") + ";" + $env:Path
    return (Find-Python)
}

function Ensure-Venv {
    $venv = Join-Path $script:BackendDir ".venv"
    $vpy = Join-Path $venv "Scripts\python.exe"

    if (Test-Path -LiteralPath $vpy) {
        $versionText = ""
        try {
            $probe = Invoke-NativeCapture -FilePath $vpy -Arguments @("-c", "import sys; print(str(sys.version_info[0]) + '.' + str(sys.version_info[1]))")
            if ($probe.ExitCode -eq 0 -and $probe.Output.Count -gt 0) {
                $versionText = ([string]$probe.Output[-1]).Trim()
            }
        } catch {
            $versionText = ""
        }
        $venvVersionOk = $false
        if ($versionText -match '^3\.(\d+)$' -and [int]$Matches[1] -ge 10) {
            $venvVersionOk = $true
        }
        if (-not $venvVersionOk) {
            Write-Warn "Existing .venv uses an unsupported or broken Python; recreating it."
            try {
                Remove-Item -LiteralPath $venv -Recurse -Force
            } catch {
                Stop-Setup "Could not recreate backend/.venv. Close any running API terminal and retry."
            }
        }
    }

    if (-not (Test-Path -LiteralPath $vpy)) {
        $python = Install-PythonIfNeeded
        if (-not $python) {
            Stop-Setup "Python 3.10 or newer is required. Install it from https://www.python.org/downloads/ and rerun start.bat."
        }
        Write-Step "Creating backend virtual environment with Python $($python.Version)..."
        $code = Invoke-Native -FilePath $python.Exe -Arguments @("-m", "venv", $venv)
        if ($code -ne 0 -or -not (Test-Path -LiteralPath $vpy)) {
            Stop-Setup "Could not create backend/.venv. Check the Python installation and try again."
        }
    }

    $requirements = Join-Path $script:BackendDir "requirements.txt"
    if (-not (Test-Path -LiteralPath $requirements)) {
        Stop-Setup "backend/requirements.txt is missing."
    }
    $marker = Join-Path $venv ".requirements.sha256"
    $hash = Get-Sha256 -Path $requirements
    $current = ""
    if (Test-Path -LiteralPath $marker) {
        $rawHash = Get-Content -LiteralPath $marker -Raw
        if ($null -ne $rawHash) { $current = $rawHash.Trim() }
    }

    $dependenciesReady = $false
    if ($current -eq $hash) {
        try {
            $probe = Invoke-NativeCapture -FilePath $vpy -Arguments @("-c", "import fastapi, uvicorn, sqlalchemy, psycopg, alembic, dotenv, jwt, bcrypt")
            $dependenciesReady = ($probe.ExitCode -eq 0)
        } catch {
            $dependenciesReady = $false
        }
    }

    if (-not $dependenciesReady) {
        Write-Step "Installing backend Python dependencies (first run may take a few minutes)..."
        $code = Invoke-Native -FilePath $vpy -Arguments @("-m", "pip", "install", "-q", "--disable-pip-version-check", "-r", $requirements)
        if ($code -ne 0) {
            Stop-Setup "Backend dependency installation failed. Fix the pip error above and rerun start.bat."
        }
        Set-Content -LiteralPath $marker -Value $hash -Encoding ASCII
        Write-Ok "Backend dependencies installed."
    }

    return $vpy
}

function Find-Node {
    $node = Get-Command node.exe -ErrorAction SilentlyContinue
    $nodePath = $null
    if ($node) { $nodePath = $node.Source }
    if (-not $nodePath) {
        foreach ($candidate in @("C:\Program Files\nodejs\node.exe", "C:\Program Files (x86)\nodejs\node.exe")) {
            if (Test-Path -LiteralPath $candidate) { $nodePath = $candidate; break }
        }
    }
    if (-not $nodePath) { return $null }

    try {
        $probe = Invoke-NativeCapture -FilePath $nodePath -Arguments @("--version")
        if ($probe.ExitCode -ne 0 -or $probe.Output.Count -eq 0) { return $null }
        $versionText = ([string]$probe.Output[-1]).Trim()
        if ($versionText -notmatch '^v(\d+)\.') { return $null }
        $major = [int]$Matches[1]

        $npmPath = Join-Path (Split-Path -Parent $nodePath) "npm.cmd"
        if (-not (Test-Path -LiteralPath $npmPath)) {
            $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
            if ($npm) { $npmPath = $npm.Source } else { return $null }
        }
        return [pscustomobject]@{
            Exe = $nodePath
            Npm = $npmPath
            Version = $versionText
            Major = $major
        }
    } catch {
        return $null
    }
}

function Install-NodeIfNeeded {
    $node = Find-Node
    if ($node -and $node.Major -ge 18) { return $node }

    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if (-not $winget) { return $null }

    if ($node) {
        Write-Warn "Node.js $($node.Version) is too old; version 18 or newer is required."
    } else {
        Write-Warn "Node.js was not found."
    }
    $answer = Read-Host "Install the current Node.js LTS with winget now? [Y/n]"
    if ($answer -match '^[nN]') { return $null }

    Write-Step "Installing Node.js LTS with winget..."
    $code = Invoke-Native -FilePath $winget.Source -Arguments @("install", "--id", "OpenJS.NodeJS.LTS", "-e", "--silent", "--accept-package-agreements", "--accept-source-agreements")
    if ($code -ne 0) {
        Write-Warn "winget could not install Node.js (exit $code)."
        return $null
    }
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User") + ";" + $env:Path
    return (Find-Node)
}

function Ensure-FrontendDeps {
    $node = Install-NodeIfNeeded
    if (-not $node) {
        Stop-Setup "Node.js 18+ is required. Install it from https://nodejs.org/ or run: winget install -e --id OpenJS.NodeJS.LTS"
    }
    if ($node.Major -lt 18) {
        Stop-Setup "Node.js 18+ is required; found $($node.Version)."
    }

    $packageJson = Join-Path $script:FrontendDir "package.json"
    $lockFile = Join-Path $script:FrontendDir "package-lock.json"
    $modules = Join-Path $script:FrontendDir "node_modules"
    $marker = Join-Path $modules ".deps.sha256"
    if (-not (Test-Path -LiteralPath $packageJson)) {
        Stop-Setup "frontend/package.json is missing."
    }

    $hashSource = $packageJson
    if (Test-Path -LiteralPath $lockFile) { $hashSource = $lockFile }
    $hash = Get-Sha256 -Path $hashSource
    $current = ""
    if (Test-Path -LiteralPath $marker) {
        $rawHash = Get-Content -LiteralPath $marker -Raw
        if ($null -ne $rawHash) { $current = $rawHash.Trim() }
    }
    $viteCommand = Join-Path $modules ".bin\vite.cmd"
    if ((Test-Path -LiteralPath $modules) -and (Test-Path -LiteralPath $viteCommand) -and $current -eq $hash) { return $node }

    Push-Location $script:FrontendDir
    try {
        if (-not (Test-Path -LiteralPath $modules)) {
            Write-Step "Installing frontend dependencies (npm ci)..."
            if (Test-Path -LiteralPath $lockFile) {
                $code = Invoke-Native -FilePath $node.Npm -Arguments @("ci", "--no-audit", "--no-fund", "--loglevel=error")
            } else {
                $code = Invoke-Native -FilePath $node.Npm -Arguments @("install", "--no-audit", "--no-fund", "--loglevel=error")
            }
        } else {
            Write-Step "Updating frontend dependencies (npm install)..."
            $code = Invoke-Native -FilePath $node.Npm -Arguments @("install", "--no-audit", "--no-fund", "--loglevel=error")
        }
        if ($code -ne 0) {
            Stop-Setup "Frontend dependency installation failed. Fix the npm error above and rerun start.bat."
        }
    } finally {
        Pop-Location
    }

    if (-not (Test-Path -LiteralPath $modules)) {
        Stop-Setup "npm finished but frontend/node_modules is missing."
    }
    if (Test-Path -LiteralPath $lockFile) { $hashSource = $lockFile }
    $hash = Get-Sha256 -Path $hashSource
    Set-Content -LiteralPath $marker -Value $hash -Encoding ASCII
    Write-Ok "Frontend dependencies installed."
    return $node
}

function Test-TcpPort {
    param(
        [string]$TargetHost,
        [int]$Port,
        [int]$TimeoutMs = 800
    )
    if ([string]::IsNullOrWhiteSpace($TargetHost)) { $TargetHost = "localhost" }
    if ($TargetHost -match '^\[(.+)\]$') { $TargetHost = $Matches[1] }

    $targets = @($TargetHost)
    if ($TargetHost -eq "localhost") { $targets = @("127.0.0.1", "::1") }

    foreach ($target in $targets) {
        $client = New-Object System.Net.Sockets.TcpClient
        try {
            $task = $client.ConnectAsync($target, $Port)
            if ($task.Wait($TimeoutMs) -and $client.Connected) { return $true }
        } catch {
        } finally {
            $client.Close()
        }
    }
    return $false
}

function Test-Http {
    param(
        [string]$Url,
        [int]$TimeoutSec = 2
    )
    try {
        $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec $TimeoutSec -ErrorAction Stop
        return ($response.StatusCode -ge 200 -and $response.StatusCode -lt 400)
    } catch {
        try {
            if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -lt 400) { return $true }
        } catch { }
        return $false
    }
}

function Wait-Http {
    param(
        [string]$Url,
        [int]$Seconds = 45
    )
    $deadline = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-Http -Url $Url -TimeoutSec 2) { return $true }
        Start-Sleep -Milliseconds 800
    }
    return $false
}

function Test-LoopbackHttp {
    # localhost may resolve to IPv6 first and time out when a server only
    # listens on IPv4 (or the other way round). Probe both explicitly.
    param(
        [int]$Port,
        [string]$Path = "/",
        [int]$TimeoutSec = 2
    )
    foreach ($loopback in @("127.0.0.1", "[::1]")) {
        if (Test-Http -Url "http://${loopback}:${Port}${Path}" -TimeoutSec $TimeoutSec) { return $true }
    }
    return $false
}

function Wait-LoopbackHttp {
    param(
        [int]$Port,
        [string]$Path = "/",
        [int]$Seconds = 45
    )
    $deadline = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-LoopbackHttp -Port $Port -Path $Path -TimeoutSec 2) { return $true }
        Start-Sleep -Milliseconds 800
    }
    return $false
}

function Wait-Tcp {
    param(
        [string]$TargetHost,
        [int]$Port,
        [int]$Seconds = 45
    )
    $deadline = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-TcpPort -TargetHost $TargetHost -Port $Port -TimeoutMs 700) { return $true }
        Start-Sleep -Milliseconds 500
    }
    return $false
}

function Try-Start-PostgresService {
    $services = @(Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue)
    if ($services.Count -eq 0) { return $false }

    $stopped = @($services | Where-Object { $_.Status -ne "Running" })
    if ($stopped.Count -eq 0) { return $true }

    foreach ($service in $stopped) {
        Write-Step "Starting PostgreSQL service '$($service.Name)'..."
        try {
            Start-Service -Name $service.Name -ErrorAction Stop
            Start-Sleep -Seconds 2
            return $true
        } catch {
            Write-Warn "Could not start '$($service.Name)' (Administrator rights may be required)."
        }
    }
    return $false
}

function ConvertFrom-DatabaseUrl {
    param([string]$Url)
    if ([string]::IsNullOrWhiteSpace($Url)) { return $null }

    $pattern = '^(?<scheme>[A-Za-z0-9+]+)://(?:(?<user>[^:@/]*)(?::(?<password>[^@/]*))?@)?(?<host>\[[^\]]+\]|[^:/?#]*)(?::(?<port>\d+))?/(?<database>[^?#]*)'
    $match = [regex]::Match($Url, $pattern)
    if (-not $match.Success) { return $null }

    $port = 5432
    if ($match.Groups["port"].Success) { $port = [int]$match.Groups["port"].Value }
    $database = [System.Uri]::UnescapeDataString($match.Groups["database"].Value)
    if ([string]::IsNullOrWhiteSpace($database)) { $database = "landslideai" }
    $dbHost = $match.Groups["host"].Value
    if ($dbHost -match '^\[(.+)\]$') { $dbHost = $Matches[1] }
    if ([string]::IsNullOrWhiteSpace($dbHost)) { $dbHost = "localhost" }

    return [pscustomobject]@{
        Scheme = $match.Groups["scheme"].Value
        User = [System.Uri]::UnescapeDataString($match.Groups["user"].Value)
        Password = [System.Uri]::UnescapeDataString($match.Groups["password"].Value)
        Host = $dbHost
        Port = $port
        Database = $database
    }
}

function New-PostgresUrl {
    param(
        [string]$User,
        [string]$Password,
        [string]$DbHost,
        [int]$Port,
        [string]$Database
    )
    $encodedUser = [System.Uri]::EscapeDataString($User)
    $encodedPassword = [System.Uri]::EscapeDataString($Password)
    $encodedDatabase = [System.Uri]::EscapeDataString($Database)
    $urlHost = $DbHost
    if ($urlHost -match ':' -and $urlHost -notmatch '^\[') { $urlHost = "[$urlHost]" }
    return "postgresql+psycopg://${encodedUser}:${encodedPassword}@${urlHost}:${Port}/${encodedDatabase}"
}

function Invoke-DbTool {
    param(
        [string]$VenvPython,
        [string]$Command,
        [string]$Url
    )
    $tool = Join-Path $script:ScriptsDir "db_tools.py"
    $previousUrl = $env:DATABASE_URL
    Push-Location $script:BackendDir
    try {
        if (-not [string]::IsNullOrWhiteSpace($Url)) { $env:DATABASE_URL = $Url }
        $result = Invoke-NativeCapture -FilePath $VenvPython -Arguments @($tool, $Command)
        $script:LastDbToolError = ($result.Output -join " ").Trim()
        return ($result.ExitCode -eq 0)
    } finally {
        if ($null -eq $previousUrl) {
            Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
        } else {
            $env:DATABASE_URL = $previousUrl
        }
        Pop-Location
    }
}

function Get-PostgresServiceDataDirectories {
    $directories = New-Object System.Collections.Generic.List[string]
    $services = @(Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue)
    foreach ($service in $services) {
        try {
            $serviceInfo = Get-CimInstance -ClassName Win32_Service -Filter "Name='$($service.Name)'" -ErrorAction Stop
        } catch {
            continue
        }
        if ($null -eq $serviceInfo -or [string]::IsNullOrWhiteSpace([string]$serviceInfo.PathName)) {
            continue
        }
        $commandLine = [string]$serviceInfo.PathName
        $dataDirectory = $null
        if ($commandLine -match '-D\s+"([^"]+)"') {
            $dataDirectory = $Matches[1]
        } elseif ($commandLine -match '-D\s+([^\s]+)') {
            $dataDirectory = $Matches[1]
        }
        if (-not [string]::IsNullOrWhiteSpace($dataDirectory)) {
            [void]$directories.Add($dataDirectory)
        }
    }
    return @($directories | Select-Object -Unique)
}

function Get-PostgresPortHint {
    param([int]$Fallback = 5432)

    if ($env:PGPORT -match '^\d+$') {
        $environmentPort = [int]$env:PGPORT
        if ($environmentPort -ge 1 -and $environmentPort -le 65535) { return $environmentPort }
    }

    foreach ($dataDirectory in @(Get-PostgresServiceDataDirectories)) {
        $configPath = Join-Path $dataDirectory "postgresql.conf"
        if (-not (Test-Path -LiteralPath $configPath)) { continue }
        $portLine = Select-String -LiteralPath $configPath -Pattern '^\s*port\s*=\s*(\d+)' -ErrorAction SilentlyContinue | Select-Object -Last 1
        if ($null -ne $portLine -and $portLine.Matches.Count -gt 0) {
            $port = [int]$portLine.Matches[0].Groups[1].Value
            if ($port -ge 1 -and $port -le 65535) { return $port }
        }
    }
    return $Fallback
}

function Test-LocalDatabaseHost {
    param([string]$DbHost)
    return ($DbHost -eq "localhost" -or $DbHost -eq "127.0.0.1" -or $DbHost -eq "::1" -or $DbHost -eq "[::1]")
}

function Read-PostgresConnectionSettings {
    param(
        [string]$DefaultHost = "localhost",
        [int]$DefaultPort = 5432,
        [string]$DefaultUser = "postgres",
        [string]$DefaultDatabase = "landslideai",
        [string]$EnvironmentPassword = ""
    )

    Write-Host ""
    Write-Step "PostgreSQL connection: $DefaultHost`:$DefaultPort, user '$DefaultUser', database '$DefaultDatabase'"

    if (-not [string]::IsNullOrEmpty($EnvironmentPassword)) {
        $password = $EnvironmentPassword
        Write-Host "Using the password from the environment."
    } else {
        $password = Read-PostgresPassword -User $DefaultUser
    }

    return [pscustomobject]@{
        Host = $DefaultHost
        Port = $DefaultPort
        User = $DefaultUser
        Password = $password
        Database = $DefaultDatabase
    }
}

function Read-PostgresPassword {
    param([string]$User)

    $secure = Read-Host "PostgreSQL password for '$User' (blank if none)" -AsSecureString
    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        return [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    } finally {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}

function Resolve-Database {
    param(
        [string]$Mode,
        [string]$VenvPython
    )

    $envMap = Get-EnvMap -Path $script:BackendEnv
    $url = $envMap["DATABASE_URL"]
    $savedPostgresUrl = $envMap["LANDSLIDEAI_POSTGRES_URL"]

    if ($Mode -eq "sqlite") {
        if (-not [string]::IsNullOrWhiteSpace($url) -and $url -match '^postgres') {
            Set-EnvValue -Key "LANDSLIDEAI_POSTGRES_URL" -Value $url
        }
        $sqliteUrl = "sqlite:///./landslideai_dev.db"
        Set-EnvValue -Key "DATABASE_URL" -Value $sqliteUrl
        Write-Ok "Using SQLite database (forced)."
        return $sqliteUrl
    }

    # In auto and postgres modes, PostgreSQL is the only database.
    $candidateUrls = New-Object System.Collections.Generic.List[string]
    foreach ($candidate in @($url, $savedPostgresUrl)) {
        if ([string]::IsNullOrWhiteSpace($candidate)) { continue }
        if ($candidate -notmatch '^postgres') { continue }
        $normalized = $candidate -replace '^postgres(ql)?://', 'postgresql+psycopg://'
        if (-not $candidateUrls.Contains($normalized)) { [void]$candidateUrls.Add($normalized) }
    }

    $savedInfo = $null
    if ($candidateUrls.Count -gt 0) {
        $savedInfo = ConvertFrom-DatabaseUrl -Url $candidateUrls[0]
    }

    $defaultHost = "localhost"
    if (-not [string]::IsNullOrWhiteSpace($env:PGHOST)) {
        $defaultHost = $env:PGHOST
    } elseif ($savedInfo -and -not [string]::IsNullOrWhiteSpace($savedInfo.Host)) {
        $defaultHost = $savedInfo.Host
    }

    $defaultPort = Get-PostgresPortHint
    if ($savedInfo -and $savedInfo.Port -ge 1) {
        if (Test-TcpPort -TargetHost $savedInfo.Host -Port $savedInfo.Port) {
            $defaultPort = $savedInfo.Port
        }
    }

    $defaultUser = "postgres"
    if (-not [string]::IsNullOrWhiteSpace($env:PGUSER)) {
        $defaultUser = $env:PGUSER
    } elseif ($savedInfo -and -not [string]::IsNullOrWhiteSpace($savedInfo.User)) {
        $defaultUser = $savedInfo.User
    }

    $defaultDatabase = "landslideai"
    if (-not [string]::IsNullOrWhiteSpace($env:LANDSLIDEAI_DB_NAME)) {
        $defaultDatabase = $env:LANDSLIDEAI_DB_NAME
    } elseif ($savedInfo -and -not [string]::IsNullOrWhiteSpace($savedInfo.Database)) {
        $defaultDatabase = $savedInfo.Database
    }

    foreach ($candidate in $candidateUrls) {
        $info = ConvertFrom-DatabaseUrl -Url $candidate
        if ($null -eq $info) { continue }

        $reachable = Test-TcpPort -TargetHost $info.Host -Port $info.Port
        if (-not $reachable -and (Test-LocalDatabaseHost -DbHost $info.Host)) {
            Write-Step "PostgreSQL is not listening on $($info.Host):$($info.Port); checking the Windows service..."
            if (Try-Start-PostgresService) {
                $reachable = Wait-Tcp -TargetHost $info.Host -Port $info.Port -Seconds 10
            }
        }
        if (-not $reachable) { continue }

        if (Invoke-DbTool -VenvPython $VenvPython -Command "ping-server" -Url $candidate) {
            Set-EnvValue -Key "DATABASE_URL" -Value $candidate
            Set-EnvValue -Key "LANDSLIDEAI_POSTGRES_URL" -Value $candidate
            Write-Ok "Connected to PostgreSQL at $($info.Host):$($info.Port)/$($info.Database) using saved credentials."
            return $candidate
        }
        Write-Warn "Saved PostgreSQL credentials did not work for $($info.Host):$($info.Port)."
    }

    $environmentPassword = $env:LANDSLIDEAI_PG_PASSWORD
    if ([string]::IsNullOrEmpty($environmentPassword)) { $environmentPassword = $env:PGPASSWORD }

    $reachable = Test-TcpPort -TargetHost $defaultHost -Port $defaultPort
    if (-not $reachable -and (Test-LocalDatabaseHost -DbHost $defaultHost)) {
        Write-Step "PostgreSQL is not listening on $($defaultHost):$($defaultPort); checking the Windows service..."
        if (Try-Start-PostgresService) {
            $reachable = Wait-Tcp -TargetHost $defaultHost -Port $defaultPort -Seconds 10
        }
    }
    if (-not $reachable) {
        Stop-Setup "No PostgreSQL server is listening at $($defaultHost):$($defaultPort). Install PostgreSQL from https://www.postgresql.org/download/windows/ or start its service, then rerun start.bat. For a non-default setup, set PGHOST, PGPORT, PGUSER and LANDSLIDEAI_DB_NAME."
    }

    $settings = Read-PostgresConnectionSettings `
        -DefaultHost $defaultHost `
        -DefaultPort $defaultPort `
        -DefaultUser $defaultUser `
        -DefaultDatabase $defaultDatabase `
        -EnvironmentPassword $environmentPassword

    $candidate = New-PostgresUrl -User $settings.User -Password $settings.Password -DbHost $settings.Host -Port $settings.Port -Database $settings.Database

    for ($attempt = 1; $attempt -le 3; $attempt++) {
        if ($attempt -gt 1) {
            $settings.Password = Read-PostgresPassword -User $settings.User
            $candidate = New-PostgresUrl -User $settings.User -Password $settings.Password -DbHost $settings.Host -Port $settings.Port -Database $settings.Database
        }

        if (Invoke-DbTool -VenvPython $VenvPython -Command "ping-server" -Url $candidate) {
            Set-EnvValue -Key "DATABASE_URL" -Value $candidate
            Set-EnvValue -Key "LANDSLIDEAI_POSTGRES_URL" -Value $candidate
            Write-Ok "Connected to PostgreSQL; connection details saved in backend/.env."
            return $candidate
        }

        Write-Warn "Could not authenticate with those details (attempt $attempt of 3)."
    }

    Stop-Setup "Could not connect to PostgreSQL. Check the password, then rerun start.bat. For a different host, port, user or database, set PGHOST, PGPORT, PGUSER and LANDSLIDEAI_DB_NAME."
}

function Initialize-Database {
    param([string]$VenvPython)
    $tool = Join-Path $script:ScriptsDir "db_tools.py"
    Push-Location $script:BackendDir
    try {
        Write-Step "Preparing the database..."
        $code = Invoke-Native -FilePath $VenvPython -Arguments @($tool, "ensure")
        if ($code -ne 0) {
            Stop-Setup "Database preparation failed. Check backend/.env and the PostgreSQL service."
        }
    } finally {
        Pop-Location
    }
}

function Update-DatabaseSchema {
    param([string]$VenvPython)
    Push-Location $script:BackendDir
    try {
        Write-Step "Applying database migrations..."
        $migration = Invoke-NativeCapture -FilePath $VenvPython -Arguments @("-m", "alembic", "upgrade", "head")
        if ($migration.ExitCode -ne 0) {
            foreach ($line in $migration.Output) { Write-Host $line }
            Stop-Setup "Database migration failed. See the Alembic output above."
        }

        Write-Step "Seeding sample data (safe to run again)..."
        $seed = Invoke-NativeCapture -FilePath $VenvPython -Arguments @("-m", "seed.seed")
        if ($seed.ExitCode -ne 0) {
            foreach ($line in $seed.Output) { Write-Host $line }
            Stop-Setup "Sample-data seeding failed. See the output above."
        }
        foreach ($line in $seed.Output) {
            if ($line -match '(?i)password') { Write-Host $line }
        }
        Write-Ok "Database is ready."
    } finally {
        Pop-Location
    }
}

function Get-DatabaseLabel {
    param([string]$Url)
    if ([string]::IsNullOrWhiteSpace($Url)) { return "not configured" }
    if ($Url -match '^sqlite') {
        $sqliteInfo = ConvertFrom-DatabaseUrl -Url $Url
        if ($sqliteInfo -and $sqliteInfo.Database) {
            return "SQLite ($($sqliteInfo.Database))"
        }
        return "SQLite"
    }
    $info = ConvertFrom-DatabaseUrl -Url $Url
    if ($info) {
        return "PostgreSQL '$($info.Database)' at $($info.Host):$($info.Port)"
    }
    return "configured database"
}
