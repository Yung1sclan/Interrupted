param([switch]$LiteOnly)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
$previousFlags = $env:CARGO_ENCODED_RUSTFLAGS
try {
    # Keep the local Windows username out of Rust diagnostic strings.
    $env:CARGO_ENCODED_RUSTFLAGS = @(
        '-C', 'target-feature=+crt-static',
        "--remap-path-prefix=$PSScriptRoot=Hushpop",
        "--remap-path-prefix=$env:USERPROFILE=home"
    ) -join [char]31
    New-Item -ItemType Directory -Force dist | Out-Null
    function Build-HushpopPackage([string]$Name, [string[]]$Features) {
        cargo build --release --locked --target x86_64-pc-windows-msvc --target-dir target @Features
        if ($LASTEXITCODE -ne 0) { throw 'Hushpop build failed.' }
        Copy-Item -LiteralPath target/x86_64-pc-windows-msvc/release/Hushpop.exe -Destination "dist/$Name"
        Get-FileHash -LiteralPath "dist/$Name" -Algorithm SHA256
    }
    Build-HushpopPackage 'Hushpop-Lite.exe' @()
    if (-not $LiteOnly) {
        $cab = 'target/runtime.cab'
        $url = 'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/23187849-6448-4ddb-a795-f73e2e5381e5/Microsoft.WebView2.FixedVersionRuntime.159.0.4402.55.x64.cab'
        if (-not (Test-Path -LiteralPath $cab)) {
            curl.exe --fail --location --retry 2 $url --output "$cab.part"
            if ($LASTEXITCODE -ne 0) { throw 'Could not download WebView2.' }
            Move-Item -LiteralPath "$cab.part" -Destination $cab
        }
        if ((Get-FileHash $cab).Hash -ne '959CD7B6A485455E48C4434C8A91D41D35D2F46412AB4C9A75DEF82320BE3FE4') {
            throw 'WebView2 SHA-256 mismatch.'
        }
        $signature = Get-AuthenticodeSignature $cab
        if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notlike 'CN=Microsoft Corporation,*') {
            throw 'Invalid Microsoft signature on WebView2.'
        }
        Build-HushpopPackage 'Hushpop.exe' @('--features','bundled')
    }
} finally {
    $env:CARGO_ENCODED_RUSTFLAGS = $previousFlags
    Pop-Location
}
