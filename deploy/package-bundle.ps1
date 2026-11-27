# Builds the two upload bundles for a redeploy and prints the exact commands to
# run next. Safe to run: it only reads the repository and writes two .tgz files
# into .\deploy-out\ (gitignored). It does not connect to Azure, does not read
# any key, and does not store any password.
#
#   powershell -ExecutionPolicy Bypass -File deploy\package-bundle.ps1 `
#       -Domain pamojaview.spaincentral.cloudapp.azure.com
#
# Run it from the repository root, in your own PowerShell window (see
# docs/REDEPLOY_PAMOJAVIEW.md, "Where each command runs"). It uses whichever
# Node is first on PATH; Vite 8 prefers 20.19+ or 22.12+, and the laptop's
# default 20.15.1 built it with a warning on 24 November.
param(
  [Parameter(Mandatory = $true)][string]$Domain,
  [string]$SshUser = 'azureuser',
  [string]$KeyPath = "$env:USERPROFILE\.ssh\kaziforce-vm-key.pem"
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot\..").Path
Set-Location $root
if ($Domain -notmatch '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9-]+)+$') { throw "Domain '$Domain' is not a valid host name." }

$dirty = git status --porcelain -- src server deploy package.json
if ($dirty) { throw "Uncommitted changes in src/server/deploy. Commit first so the archive matches what you tested:`n$dirty" }

$out = Join-Path $root 'deploy-out'
New-Item -ItemType Directory -Force $out | Out-Null

Write-Host '1/4 Build the frontend (dist/) on this machine'
& npx --yes pnpm@10.34.3 install --frozen-lockfile
& npx --yes pnpm@10.34.3 build
if (-not (Test-Path "$root\dist\index.html")) { throw 'dist/index.html missing after build.' }

Write-Host '2/4 Package the source (LF line endings are enforced by .gitattributes, D-101)'
$src = Join-Path $out 'pamojaview-src.tgz'
git archive --format=tar.gz -o $src HEAD
Write-Host '3/4 Package dist/'
$dist = Join-Path $out 'pamojaview-dist.tgz'
tar --force-local -czf $dist -C "$root\dist" .

Write-Host '4/4 Verify no CRLF in the shell and config files inside the archive'
# Check the bytes of the extracted files. Piping tar's output through PowerShell
# splits it into lines and Out-String rejoins them with CRLF, which made an
# earlier version of this check fail on a correct archive (24 November).
$probe = Join-Path $out 'crlf-check'
if (Test-Path $probe) { Remove-Item $probe -Recurse -Force }
New-Item -ItemType Directory $probe | Out-Null
$files = 'deploy/azure-vm-install.sh', 'deploy/smoke-test.sh', 'deploy/systemd/kaziforce-api.service', 'deploy/nginx/kaziforce.conf', 'deploy/sql/02_grants.sql'
& tar --force-local -xzf $src -C $probe @files
foreach ($p in $files) {
  $bytes = [IO.File]::ReadAllBytes((Join-Path $probe ($p -replace '/', '\')))
  if ($bytes -contains 13) { throw "CRLF found in $p inside the archive. Stop and fix .gitattributes." }
}
Remove-Item $probe -Recurse -Force
$h1 = (Get-FileHash $src -Algorithm SHA256).Hash
$h2 = (Get-FileHash $dist -Algorithm SHA256).Hash
Write-Host ''
Write-Host "Bundles ready in $out"
Write-Host "  pamojaview-src.tgz   sha256 $h1"
Write-Host "  pamojaview-dist.tgz  sha256 $h2"
Write-Host ''
Write-Host 'Next, run these yourself (they use your SSH key; nothing here reads it):'
Write-Host "  scp -i `"$KeyPath`" `"$src`" `"$dist`" ${SshUser}@${Domain}:~/"
Write-Host "  ssh -i `"$KeyPath`" ${SshUser}@${Domain}"
Write-Host 'Then on the VM, follow docs/REDEPLOY_PAMOJAVIEW.md section 4.'
