param([ValidateSet('protect','unprotect')][string]$Mode)
$ErrorActionPreference = 'Stop'
try {
    Add-Type -AssemblyName System.Security
    $payload = [Console]::In.ReadToEnd()
    $scope = [Security.Cryptography.DataProtectionScope]::CurrentUser
    if ($Mode -eq 'protect') {
        $bytes = [Text.Encoding]::UTF8.GetBytes($payload)
        $result = [Security.Cryptography.ProtectedData]::Protect($bytes, $null, $scope)
        [Console]::Out.Write([Convert]::ToBase64String($result))
    } else {
        $bytes = [Convert]::FromBase64String($payload)
        $result = [Security.Cryptography.ProtectedData]::Unprotect($bytes, $null, $scope)
        [Console]::Out.Write([Text.Encoding]::UTF8.GetString($result))
    }
    exit 0
} catch { exit 1 }
