$ErrorActionPreference = 'Stop'
try {
    if (Get-Process 'Adobe Premiere Pro' -ErrorAction SilentlyContinue) { throw 'Tutup Premiere Pro dahulu.' }
    $destination = Join-Path $env:APPDATA 'Adobe\CEP\extensions\AutoSub_mrh_v11'
    if (Test-Path -LiteralPath $destination) {
        if ((Get-Item -LiteralPath $destination).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Tujuan berupa link; tidak dihapus.' }
        [xml]$xml = Get-Content -LiteralPath (Join-Path $destination 'CSXS\manifest.xml') -Raw
        if ($xml.ExtensionManifest.ExtensionBundleId -ne 'com.mrh.autosub.v11') { throw 'Folder bukan AutoSub mr.h v1.1; tidak dihapus.' }
        Remove-Item -LiteralPath $destination -Recurse -Force
    }
    $settings = Join-Path $env:APPDATA 'AutoSub mr.h v1.1'
    if (Test-Path -LiteralPath $settings) {
        if ((Get-Item -LiteralPath $settings).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Folder setting berupa link; tidak dihapus.' }
        Remove-Item -LiteralPath $settings -Recurse -Force
    }
    $tempRoot = Join-Path $env:TEMP 'AutoSub_mrh_v11'
    if (Test-Path -LiteralPath $tempRoot) {
        if (-not ((Get-Item -LiteralPath $tempRoot).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            Get-ChildItem -LiteralPath $tempRoot -Directory | Where-Object { $_.Name -match '^job_[a-f0-9]{24}$' -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) } | Remove-Item -Recurse -Force
        }
    }
    Write-Host 'v1.1, settings, key tersimpan, dan temporary job v1.1 dihapus.' -ForegroundColor Green
    Write-Host 'v1.0, caption project, dan backup extension tetap ada.'
    Write-Host 'PlayerDebugMode dibiarkan agar v1.0/extension lokal lain tetap bekerja.'
    exit 0
} catch { Write-Host ('Uninstall gagal: ' + $_.Exception.Message) -ForegroundColor Red; exit 1 }
