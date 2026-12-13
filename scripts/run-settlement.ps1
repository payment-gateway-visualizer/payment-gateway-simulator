# Starts the settlement service. Reads its secrets from the repo's .env at run time.
$root = Split-Path -Parent $PSScriptRoot

function Read-Env($name) {
    $line = Get-Content "$root\.env" | Where-Object { $_ -match "^$name=" }
    return ($line -replace "^$name=", '').Trim()
}

$env:SETTLEMENT_DB_PASSWORD = Read-Env 'SETTLEMENT_DB_PASSWORD'
Set-Location "$root\settlement-services"
.\mvnw.cmd spring-boot:run