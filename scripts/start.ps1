param(
    [ValidateSet("auto", "postgres", "sqlite")]
    [string]$Database = "auto",
    [switch]$NoBrowser,
    [switch]$NoFrontend
)

. (Join-Path $PSScriptRoot "common.ps1")

try {
    Write-Host ""
    Write-Host "  LandslideAI quick start" -ForegroundColor White
    Write-Host "  -----------------------" -ForegroundColor DarkGray

    $vpy = Ensure-Venv
    Ensure-BackendEnv
    $dbUrl = Resolve-Database -Mode $Database -VenvPython $vpy

    Initialize-Database -VenvPython $vpy
    Update-DatabaseSchema -VenvPython $vpy

    if (-not $NoFrontend) {
        $node = Ensure-FrontendDeps
        if ($node) { $env:Path = (Split-Path -Parent $node.Exe) + ";" + $env:Path }
        Ensure-FrontendEnv
    }

    $webUrl = "http://localhost:5173"

    if (Test-TcpPort -TargetHost "127.0.0.1" -Port 8000) {
        Write-Step "Port 8000 is already in use; checking the API..."
        if (-not (Wait-LoopbackHttp -Port 8000 -Path "/api/health" -Seconds 5)) {
            Stop-Setup "Port 8000 is in use by another program. Close it and rerun start.bat."
        }
        Write-Ok "API is already running."
    } else {
        Write-Step "Starting the API in a new terminal..."
        $apiRunner = Join-Path $script:ScriptsDir "run-api.bat"
        Start-Process -FilePath "cmd.exe" -ArgumentList @("/c", "`"$apiRunner`"") -WorkingDirectory $script:BackendDir -WindowStyle Normal
        if (-not (Wait-LoopbackHttp -Port 8000 -Path "/api/health" -Seconds 60)) {
            Write-Warn "The API did not respond within 60 seconds. Check the 'LandslideAI API' terminal for errors."
        } else {
            Write-Ok "API is up: http://localhost:8000"
        }
    }

    if (-not $NoFrontend) {
        if (Test-LoopbackHttp -Port 5173) {
            if (-not (Wait-LoopbackHttp -Port 5173 -Seconds 5)) {
                Stop-Setup "Port 5173 is in use by another program. Close it and rerun start.bat."
            }
            Write-Ok "Frontend is already running."
        } else {
            Write-Step "Starting the frontend in a new terminal..."
            $webRunner = Join-Path $script:ScriptsDir "run-web.bat"
            Start-Process -FilePath "cmd.exe" -ArgumentList @("/c", "`"$webRunner`"") -WorkingDirectory $script:FrontendDir -WindowStyle Normal
            if (-not (Wait-LoopbackHttp -Port 5173 -Seconds 60)) {
                Write-Warn "The frontend did not respond within 60 seconds. Check the 'LandslideAI Web' terminal for errors."
            } else {
                Write-Ok "Frontend is up: $webUrl"
            }
        }

        if (-not $NoBrowser) {
            try {
                Start-Process $webUrl
            } catch {
                Write-Warn "Could not open the browser automatically."
            }
        }
    }

    $envMap = Get-EnvMap -Path $script:BackendEnv
    $adminPassword = $envMap["SEED_ADMIN_PASSWORD"]
    if ([string]::IsNullOrWhiteSpace($adminPassword)) { $adminPassword = "(see backend/.env)" }
    $demoPassword = $envMap["SEED_DEMO_PASSWORD"]
    if ([string]::IsNullOrWhiteSpace($demoPassword)) { $demoPassword = "(see backend/.env)" }

    Write-Host ""
    Write-Host "  ============================================================" -ForegroundColor DarkGray
    Write-Host "   LandslideAI is ready" -ForegroundColor Green
    Write-Host "  ============================================================" -ForegroundColor DarkGray
    if (-not $NoFrontend) {
        Write-Host "   Web:      $webUrl"
    }
    Write-Host "   API:      http://localhost:8000"
    Write-Host "   API docs: http://localhost:8000/docs"
    Write-Host "   Login:    admin / $adminPassword"
    Write-Host "             demo  / $demoPassword"
    Write-Host "   Database: $(Get-DatabaseLabel -Url $dbUrl)"
    Write-Host "  ============================================================" -ForegroundColor DarkGray
    Write-Host ""
    if ($NoFrontend) {
        Write-Host "  The API runs in a separate terminal. Close it to stop the API."
    } else {
        Write-Host "  API and web run in separate terminals. Close them to stop the app."
    }
    Write-Host "  This window closes in 3 seconds."
    Start-Sleep -Seconds 3
    exit 0
} catch {
    Write-Host ""
    Write-Host "Setup stopped: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    exit 1
}
