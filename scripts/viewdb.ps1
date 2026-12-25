param(
    [ValidateSet("auto", "postgres", "sqlite")]
    [string]$Database = "auto"
)

. (Join-Path $PSScriptRoot "common.ps1")

try {
    $vpy = Ensure-Venv
    $hadEnv = Test-Path -LiteralPath $script:BackendEnv
    Ensure-BackendEnv

    $viewMode = $Database
    if ($Database -eq "auto" -and $hadEnv) {
        $configured = (Get-EnvMap -Path $script:BackendEnv)["DATABASE_URL"]
        if (-not [string]::IsNullOrWhiteSpace($configured) -and $configured -match '^postgres') {
            $viewMode = "postgres"
        }
    }

    $dbUrl = Resolve-Database -Mode $viewMode -VenvPython $vpy
    Initialize-Database -VenvPython $vpy

    Write-Host ""
    Write-Host "  LandslideAI database viewer" -ForegroundColor White
    Write-Host "  Database: $(Get-DatabaseLabel -Url $dbUrl)" -ForegroundColor DarkGray
    Write-Host ""

    Push-Location $script:BackendDir
    try {
        $exitCode = Invoke-NativeInteractive -FilePath $vpy -Arguments @((Join-Path $script:ScriptsDir "db_tools.py"), "view")
    } finally {
        Pop-Location
    }
    exit $exitCode
} catch {
    Write-Host ""
    Write-Host "Viewer stopped: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
