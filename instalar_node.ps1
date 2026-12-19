# Descarrega Node.js LTS portable a .\runtime (sense permisos d'administrador)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$tmp = Join-Path $env:TEMP ('node-' + [guid]::NewGuid())
try {
    $index = Invoke-RestMethod 'https://nodejs.org/dist/index.json'
    # LTS mas reciente con node:sqlite integrado (22.13 o superior); sqlite incluido: sin compilar nada nativo
    $version = ($index | Where-Object { $_.lts -and ([version]($_.version.TrimStart('v'))) -ge [version]'22.13.0' } | Select-Object -First 1).version
    if (-not $version) { throw 'No se ha encontrado una version LTS de Node 22.13 o superior.' }
    $name = "node-$version-win-x64"
    $base = "https://nodejs.org/dist/$version"
    New-Item -ItemType Directory $tmp | Out-Null
    $zip = Join-Path $tmp "$name.zip"
    Invoke-WebRequest "$base/$name.zip" -OutFile $zip -UseBasicParsing
    $sums = (Invoke-WebRequest "$base/SHASUMS256.txt" -UseBasicParsing).Content
    $hash = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
    if ($sums -notmatch "$hash\s+$([regex]::Escape("$name.zip"))") { throw 'La descarrega no coincideix amb la suma SHA256.' }
    Expand-Archive $zip -DestinationPath $tmp
    $dest = Join-Path $PSScriptRoot 'runtime'
    if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
    Move-Item (Join-Path $tmp $name) $dest
} catch {
    Write-Host "[ERROR] $($_.Exception.Message)"
    exit 1
} finally {
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
