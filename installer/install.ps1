param([ValidateSet('Install','Update')][string]$Mode = 'Install')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$source = Join-Path $root 'extension'
$parent = Join-Path $env:APPDATA 'Adobe\CEP\extensions'
$destination = Join-Path $parent 'AutoSub_mrh_v11'
$stage = Join-Path $parent ('AutoSub_mrh_v11_stage_' + [Guid]::NewGuid().ToString('N'))
$backupRoot = Join-Path $env:LOCALAPPDATA 'AutoSub_mrh_Backups\v1.1'
$backup = Join-Path $backupRoot ((Get-Date -Format 'yyyyMMdd_HHmmss') + '_' + [Guid]::NewGuid().ToString('N'))
$settingsRoot = Join-Path $env:APPDATA 'AutoSub mr.h v1.1'
$legacySettings = Join-Path $env:APPDATA 'AutoSub mr.h'
$movedOld = $false
$installedNew = $false
$createdSettings = $false
$registryChanges = @()
try {
    if (Get-Process 'Adobe Premiere Pro' -ErrorAction SilentlyContinue) { throw 'Tutup Premiere Pro sebelum install/update, lalu jalankan lagi.' }
    $manifest = Join-Path $source 'CSXS\manifest.xml'
    if (-not (Test-Path -LiteralPath $manifest)) { throw 'Source tidak lengkap. Extract seluruh ZIP dahulu.' }
    [xml]$xml = Get-Content -LiteralPath $manifest -Raw
    if ($xml.ExtensionManifest.ExtensionBundleId -ne 'com.mrh.autosub.v11' -or $xml.ExtensionManifest.ExtensionBundleVersion -ne '1.1.0') { throw 'Manifest bukan AutoSub mr.h v1.1.' }
    $hashFile = Join-Path $root 'SHA256SUMS.json'
    if (-not (Test-Path -LiteralPath $hashFile)) { throw 'Daftar validasi file hilang. Extract ulang ZIP.' }
    $hashes = Get-Content -LiteralPath $hashFile -Raw | ConvertFrom-Json
    foreach ($entry in $hashes.PSObject.Properties) {
        $relative = $entry.Name.Replace('/', '\')
        if ($relative.Contains('..') -or [IO.Path]::IsPathRooted($relative)) { throw 'Daftar file tidak valid.' }
        $file = Join-Path $root $relative
        if (-not (Test-Path -LiteralPath $file)) { throw ('File paket hilang: ' + $relative) }
        if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $entry.Value) { throw ('File paket berubah/rusak: ' + $relative) }
    }
    foreach ($folder in @($parent,$settingsRoot,$backupRoot)) {
        if ((Test-Path -LiteralPath $folder) -and ((Get-Item -LiteralPath $folder).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw ('Folder berupa link: ' + $folder) }
    }
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
    New-Item -ItemType Directory -Path $stage | Out-Null
    Copy-Item -Path (Join-Path $source '*') -Destination $stage -Recurse -Force
    if (Test-Path -LiteralPath $destination) {
        if ((Get-Item -LiteralPath $destination).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Tujuan berupa link; tidak diubah.' }
        [xml]$old = Get-Content -LiteralPath (Join-Path $destination 'CSXS\manifest.xml') -Raw
        if ($old.ExtensionManifest.ExtensionBundleId -ne 'com.mrh.autosub.v11') { throw 'Folder tujuan milik extension lain; tidak diubah.' }
        New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
        Move-Item -LiteralPath $destination -Destination $backup
        $movedOld = $true
    }
    Move-Item -LiteralPath $stage -Destination $destination
    $installedNew = $true
    # Read/copy legacy preferences once; never alter the v1.0 files or auto-reload a forgotten key.
    if (-not (Test-Path -LiteralPath $settingsRoot)) {
        New-Item -ItemType Directory -Path $settingsRoot | Out-Null
        $createdSettings = $true
        foreach ($name in @('settings.json','groq.dpapi')) {
            $legacy = Join-Path $legacySettings $name
            if (Test-Path -LiteralPath $legacy -PathType Leaf) { Copy-Item -LiteralPath $legacy -Destination (Join-Path $settingsRoot $name) }
        }
    }
    # Only per-user CEP flags; do not modify machine-wide policy or other CSXS versions.
    foreach ($version in @(11,12)) {
        $key = 'HKCU:\Software\Adobe\CSXS.' + $version
        $keyExisted = Test-Path $key
        $item = Get-ItemProperty -Path $key -Name PlayerDebugMode -ErrorAction SilentlyContinue
        $oldProperty = if ($item) { $item.PSObject.Properties['PlayerDebugMode'] } else { $null }
        if ($oldProperty -and [string]$oldProperty.Value -eq '1') { continue }
        $oldKind = if ($oldProperty) { (Get-Item -Path $key).GetValueKind('PlayerDebugMode').ToString() } else { $null }
        $registryChanges += [PSCustomObject]@{Path=$key;KeyExisted=$keyExisted;HadProperty=($null -ne $oldProperty);Value=if ($oldProperty) {$oldProperty.Value} else {$null};Kind=$oldKind}
        New-Item -Path $key -Force | Out-Null
        New-ItemProperty -Path $key -Name PlayerDebugMode -PropertyType String -Value '1' -Force | Out-Null
    }
    Write-Host ''
    Write-Host 'AutoSub mr.h v1.1 berhasil dipasang.' -ForegroundColor Green
    Write-Host 'Premiere > Window > Extensions (Legacy) > AutoSub mr.h v1.1'
    Write-Host 'v1.0 tetap terpasang; file, key, dan settings v1.0 tidak diubah.'
    if ($movedOld) { Write-Host ('Backup v1.1 sebelumnya disimpan: ' + $backup) }
    Write-Host 'Output: Native Captions; Progressive Words tersedia. Graphic Text/animasi/warna kata belum didukung.'
    exit 0
} catch {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
    if ($installedNew -and (Test-Path -LiteralPath $destination)) { Remove-Item -LiteralPath $destination -Recurse -Force -ErrorAction SilentlyContinue }
    if ($movedOld -and (Test-Path -LiteralPath $backup)) { Move-Item -LiteralPath $backup -Destination $destination -ErrorAction SilentlyContinue }
    if ($createdSettings -and (Test-Path -LiteralPath $settingsRoot)) { Remove-Item -LiteralPath $settingsRoot -Recurse -Force -ErrorAction SilentlyContinue }
    foreach ($change in $registryChanges) {
        if ($change.HadProperty) {
            New-ItemProperty -Path $change.Path -Name PlayerDebugMode -Value $change.Value -PropertyType $change.Kind -Force -ErrorAction SilentlyContinue | Out-Null
        } else {
            Remove-ItemProperty -Path $change.Path -Name PlayerDebugMode -ErrorAction SilentlyContinue
        }
    }
    Write-Host ('Install gagal: ' + $_.Exception.Message) -ForegroundColor Red
    Write-Host 'v1.0 tidak diubah. Jika rollback gagal, backup v1.1 tetap berada di AutoSub_mrh_Backups.'
    exit 1
}
