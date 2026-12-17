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
    cargo build --release --locked --target x86_64-pc-windows-msvc --target-dir target
    if ($LASTEXITCODE -ne 0) { throw 'Hushpop build failed.' }
    New-Item -ItemType Directory -Force dist | Out-Null
    Copy-Item -LiteralPath target/x86_64-pc-windows-msvc/release/Hushpop.exe -Destination dist/Hushpop.exe
    Get-FileHash -LiteralPath dist/Hushpop.exe -Algorithm SHA256
} finally {
    $env:CARGO_ENCODED_RUSTFLAGS = $previousFlags
    Pop-Location
}
