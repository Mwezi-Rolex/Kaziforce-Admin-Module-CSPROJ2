# Redeploy to the PamojaView address

Written 24 November 2026. This is a runbook for the owner to run. The agent that
wrote it cannot reach Azure or the VM (`AGENTS.md`: no cloud provisioning, no
credentials), so **nothing in sections 2 to 6 has been run**. Every result
below that comes from the VM is marked **U** until you paste the output back.

## 0. Read this first

| Question | Answer |
|---|---|
| Can the Azure VM be renamed? | **No.** An Azure resource keeps the name it was created with. `kaziforce-vm` stays the resource name unless you recreate the VM (option B). |
| Can the address be renamed? | **Yes.** The address is the DNS name label on the VM's public IP. Changing it to `pamojaview` gives `pamojaview.spaincentral.cloudapp.azure.com`. The old name stops resolving at once. |
| Is the new name free? | `pamojaview.spaincentral.cloudapp.azure.com` had no DNS record when checked from the laptop on 24 Nov. That suggests it is free but does not prove it. Azure rejects a taken label when you save; if it does, use `pamojaview-demo`. |
| Will the site be down? | Yes, for the minutes between saving the new label and finishing section 4. **The panel runs 23 to 27 November. Do this outside a live session**, or accept the gap. |
| What keeps the old name? | `/opt/kaziforce`, `/var/www/kaziforce`, `/etc/kaziforce`, the services `kaziforce-api` and `kaziforce-model`, the database roles `kaziforce_owner` and `kaziforce_app`, the SSH key file name, and the demo e-mail addresses (`viewer@kaziforce.local` and so on). These are backend identifiers (D-106). Renaming them touches grants and secrets and gains nothing a visitor sees. |

Choose one:

- **Option A (recommended).** Keep the VM resource. Change the DNS label, set the
  operating-system host name to `pamojaview-vm`, move Nginx and the certificate
  to the new name. About 15 minutes. Sections 1 to 6.
- **Option B (only if the resource name must read `pamojaview-vm`).** Recreate
  the VM from a snapshot of its OS disk under the new name, attach the DNS label
  to the new public IP, then delete the old VM after the smoke test passes.
  It costs a second VM's student credit while both exist, and the NSG, public IP
  and disk are new resources. Portal path: VM > Disks > OS disk > Create
  snapshot; Snapshot > Create disk; Disk > Create VM. Then continue from section 2
  with the new VM. Not drafted further here because nothing about it can be
  tested from the laptop.

## 1. On the laptop: build and package

Node 22 is required (`npx -y node@22`). From the repository root, on branch
`feat/visual-upgrade` merged or checked out as the version you want live:

```powershell
npx --yes pnpm@10.34.3 typecheck
npx --yes pnpm@10.34.3 test
cd server; npm test; cd ..
powershell -ExecutionPolicy Bypass -File deploy\package-bundle.ps1 -Domain pamojaview.spaincentral.cloudapp.azure.com
```

The script refuses to run with uncommitted changes in `src`, `server` or
`deploy`, builds `dist/`, writes `deploy-out\pamojaview-src.tgz` and
`deploy-out\pamojaview-dist.tgz`, checks that the shell and config files inside
the archive have no CRLF (the D-101 failure), and prints both SHA-256 values.
Keep those values for section 6.

## 2. Portal: change the address (Option A)

1. Azure portal > the VM > **Networking** > the public IP > **Configuration**.
2. Set **DNS name label** to `pamojaview`. Save.
3. Confirm the full name reads `pamojaview.spaincentral.cloudapp.azure.com` and
   the IP address is unchanged (`158.158.162.247` before the change). If the IP
   is dynamic and changed, note the new one.
4. From the laptop: `nslookup pamojaview.spaincentral.cloudapp.azure.com`
   should return that IP. Wait a few minutes if it does not.

The NSG rules stay as they are (22 from your IP, 80 and 443 from anywhere).

## 3. Upload

```powershell
scp -i "$env:USERPROFILE\.ssh\kaziforce-vm-key.pem" deploy-out\pamojaview-src.tgz deploy-out\pamojaview-dist.tgz azureuser@pamojaview.spaincentral.cloudapp.azure.com:~/
ssh -i "$env:USERPROFILE\.ssh\kaziforce-vm-key.pem" azureuser@pamojaview.spaincentral.cloudapp.azure.com
```

The first connection to the new name asks you to accept the host key. Check the
fingerprint against the one you saw on 21 November before you answer yes.

## 4. On the VM

```bash
# 4.1 Verify the upload matches what the laptop printed
sha256sum ~/pamojaview-src.tgz ~/pamojaview-dist.tgz

# 4.2 Keep the previous bundle for rollback, then unpack the new one
[ -d ~/kaziforce-bundle ] && mv ~/kaziforce-bundle ~/kaziforce-bundle.prev
mkdir ~/kaziforce-bundle && tar -xzf ~/pamojaview-src.tgz -C ~/kaziforce-bundle
mkdir ~/kaziforce-bundle/dist && tar -xzf ~/pamojaview-dist.tgz -C ~/kaziforce-bundle/dist

# 4.3 Host name inside the operating system
sudo hostnamectl set-hostname pamojaview-vm
sudo sed -i 's/kaziforce-vm/pamojaview-vm/g' /etc/hosts

# 4.4 Install: keeps passwords and data, applies migrations, rebuilds the API
sudo DOMAIN=pamojaview.spaincentral.cloudapp.azure.com bash ~/kaziforce-bundle/deploy/azure-vm-install.sh 2>&1 | tee ~/install.log
```

The installer leaves the existing Nginx file alone when certbot has edited it
(it prints a note). That file still names the old address, so move it by hand:

```bash
# 4.5 Let the same server block answer to both names, then reload
OLD=kaziforce-demo.spaincentral.cloudapp.azure.com
NEW=pamojaview.spaincentral.cloudapp.azure.com
sudo sed -i "s/server_name ${OLD};/server_name ${OLD} ${NEW};/" /etc/nginx/sites-available/kaziforce
sudo nginx -t && sudo systemctl reload nginx

# 4.6 Certificate for the new name; certbot rewrites the HTTPS block
sudo certbot --nginx -d ${NEW} --redirect --agree-tos -m <your-email>

# 4.7 Drop the old name and its certificate once the new one answers
sudo sed -i "s/server_name ${OLD} ${NEW};/server_name ${NEW};/" /etc/nginx/sites-available/kaziforce
sudo nginx -t && sudo systemctl reload nginx
sudo certbot delete --cert-name ${OLD}
```

If `nginx -t` fails at any step, stop. Do not reload. Paste the error back.
The merge of the security-header include and the edge rate limits
(`deploy/nginx/kaziforce.conf`, see `docs/OPERATIONS.md`) is still a manual step
and is not part of this runbook.

## 5. Smoke test and checks

```bash
sudo bash -c 'set -a; . /root/kaziforce-operator-passwords.txt; set +a; BASE_URL=https://pamojaview.spaincentral.cloudapp.azure.com /opt/kaziforce/deploy/smoke-test.sh'
systemctl status kaziforce-api kaziforce-model --no-pager | head -20
curl -sI https://pamojaview.spaincentral.cloudapp.azure.com/ | head -5
sudo certbot certificates | grep -E 'Certificate Name|Expiry'
```

Expected: **13 passed, 0 failed, 0 skipped** (the count from 21 November, **D**).
In a browser, hard-refresh (Ctrl+F5), sign in as each tier and confirm the new
landing page and console look. `https://kaziforce-demo...` should no longer load.

## 6. Paste back

Paste the output of 4.1, 4.4 (the last 30 lines of `~/install.log`), 4.6, and
all of section 5. Do not paste anything from `/root/kaziforce-operator-passwords.txt`.
The agent then records the result in `docs/draft/evidence/` with the label **D**
and updates the report's address.

## 7. Roll back

- Address: portal > public IP > set the DNS label back to `kaziforce-demo`.
- Code: `mv ~/kaziforce-bundle ~/kaziforce-bundle.new; mv ~/kaziforce-bundle.prev ~/kaziforce-bundle`,
  then run the installer again with `DOMAIN=kaziforce-demo.spaincentral.cloudapp.azure.com`.
- Database: migrations are additive; no data is removed. A backup exists only if
  `kaziforce-backup.timer` has run (**U**): check `ls /var/backups` before you
  rely on it.

## 8. Screenshots from the deployed site

After section 5 passes, capture the figures from the live address so the report
shows what is deployed. In PowerShell, set the passwords for this one shell only:

```powershell
$env:BASE_URL = 'https://pamojaview.spaincentral.cloudapp.azure.com'
$env:CAPTURE_VIEWER_PASSWORD = Read-Host 'viewer password'
$env:CAPTURE_MODERATOR_PASSWORD = Read-Host 'moderator password'
$env:CAPTURE_SUPERADMIN_PASSWORD = Read-Host 'superadmin password'
$env:CAPTURE_DEPS = "$env:TEMP\ch5-capture"
node docs\draft\evidence\capture-screenshots.mjs
Remove-Item Env:CAPTURE_*PASSWORD
```

The script submits no decision, sanction or setting; it only reads and opens
panels. The production account e-mails are the same `@kaziforce.local` addresses
unless you changed them (`CAPTURE_*_EMAIL` overrides exist).
