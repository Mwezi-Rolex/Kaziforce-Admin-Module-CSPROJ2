# Redeploy to the PamojaView address

Written 24 November 2026, updated the same day with where to run each step. This
is a runbook for the owner to run. The agent that wrote it cannot reach Azure or
the VM (`AGENTS.md`: no cloud provisioning, no credentials), so **nothing in
sections 2 to 8 has been run by the agent**. The only things observed were
read-only probes from the laptop on 24 November: DNS lookups, TCP connects to
ports 22, 80 and 443, and the certificate the site presents (section 9). Every
result that comes from inside the VM is marked **U** until you paste the output
back.

## Where each command runs

Four places appear in this runbook. Every block below starts with a line that
says which one to use.

| Label | What it is | How to open it |
|---|---|---|
| **Computer terminal** | A PowerShell window you open yourself, outside Kiro. Your SSH key and passwords stay here and never pass through Kiro. | Start menu > type `PowerShell` > Enter. Then run `cd "C:\Users\smmwe\Documents\OpenCode Projects\CS Project II v2"` |
| **Kiro terminal** | The terminal panel inside Kiro. It opens in the project folder. The agent can run commands here. | In Kiro: Terminal > New Terminal |
| **VM (over SSH)** | Commands typed on the Azure VM. You get there by running the `ssh` command in the computer terminal. The prompt changes to `azureuser@...:~$`. Same window, different machine. | Section 3, second command |
| **Browser** | The Azure portal or the website. | Any browser |

Rule of thumb: **use the computer terminal for everything that has a terminal**,
and the browser for the portal. Three reasons:

- `scp` and `ssh` read your SSH key file. The agent must not handle keys or
  passwords, so those never run in Kiro.
- Several steps ask you to type something (accept a host key, an e-mail address
  for certbot, passwords at a `Read-Host` prompt). Interactive prompts do not work
  reliably in Kiro's terminal.
- Kiro's terminal swallowed or garbled command output several times on
  24 November; a plain PowerShell window does not.

The one exception is section 1, which only reads the repository and writes two
files on this machine. It works in either terminal. If you want the agent to run
it for you, say so and it will run it in the **Kiro terminal**. The agent will
not run sections 3 to 8.

### At a glance

| Section | What | Run in |
|---|---|---|
| 1 | Test and build the bundles | Computer terminal (or Kiro terminal, if you ask the agent to do it) |
| 2 | Check SSH reaches the VM, then change the DNS name label | Computer terminal (SSH test), Browser (firewall and label) |
| 9 | Troubleshooting and the fallback | Browser and computer terminal |
| 3 | Upload, then open the SSH session | Computer terminal |
| 4 | Install and move Nginx and the certificate | VM (over SSH) |
| 5 | Smoke test and checks | VM (over SSH), then Browser |
| 6 | Paste results back | Computer terminal (`exit` first), then chat |
| 7 | Roll back | Browser, then VM (over SSH) |
| 8 | Screenshots of the live site | Computer terminal |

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
  and disk are new resources. Portal path (Browser): VM > Disks > OS disk > Create
  snapshot; Snapshot > Create disk; Disk > Create VM. Then continue from section 2
  with the new VM. Not drafted further here because nothing about it can be
  tested from the laptop.

## 1. Build and package

**Run in: Computer terminal** (or Kiro terminal if you ask the agent to run it).
Start from the project folder. Use the branch you want live:
`feat/visual-upgrade`, or `master` after you merge it.

Node: the build worked under the laptop's default Node 20.15.1 on 24 November,
with a Vite warning that it prefers 20.19+ or 22.12+. For a clean build, put
Node 22 first: `npx -y node@22 --version` downloads and prints it.

The server tests need PostgreSQL on port 5433. If it is not running, start it
first with the command in `docs/HANDOVER.md` section 6.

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
Keep those values for step 4.1.

## 2. Check SSH, then change the address (Option A)

**Do 2.1 before 2.3.** Changing the address first, then finding out SSH is
blocked, leaves the site on a name whose certificate does not match until you get
in. That is exactly what happened on the first attempt (see the status note).

> **Status from the first attempt, read from the laptop:** the DNS label was
> already changed (`pamojaview.spaincentral.cloudapp.azure.com` resolves to
> `158.158.162.247`; the old `kaziforce-demo...` name no longer exists). Ports 80
> and 443 answer, but the site still serves the **old certificate**
> (`CN=kaziforce-demo...`, expires 2027-02-19), so browsers warn on the new name.
> Port 22 does not answer, so `scp` timed out. If that is still true, skip 2.3 and
> 2.4, do 2.1 and 2.2, then go on to section 3. If you cannot get SSH working
> before the panel, use the fallback in section 9.

> **Status update, 27 November (owner):** SSH is blocked again because the
> laptop's public IP changed to **196.96.11.100** while the inbound port-22 rule
> is still scoped to the old address. The VM itself is healthy: `http://` on the
> new name returns 404 and `https://158.158.162.247` with the old `Host` header
> returns 200, so Nginx is serving and only the NSG rule and the not-yet-set
> `server_name` stand in the way. Fix: VM `kaziforce-vm` > **Networking** > inbound
> rule for port 22 > **Source** = **My IP address** (becomes `196.96.11.100/32`)
> then **Save**, then rerun 2.1 and the two commands in section 3. Until 4.6 issues
> the certificate for `pamojaview.spaincentral.cloudapp.azure.com`, that address
> shows a name-mismatch warning; the installer's own checks use the loopback
> `Host` header and are unaffected.

### 2.1 Can you reach the VM over SSH?

**Run in: Computer terminal.**

```powershell
Test-NetConnection 158.158.162.247 -Port 22
```

`TcpTestSucceeded : True` means SSH is open; go to 2.3 (or section 3 if the label
is already changed). `False` means something blocks port 22; do 2.2.

### 2.2 Let your current IP address through the firewall

**Run in: Browser.** The network security group allows port 22 from one IP
address only, and your laptop's public IP changes when you change network
(home, hotspot, campus). A timeout, not an error message, is the usual sign.

1. Find your current public IP: in the Azure portal rule editor, **Source** =
   **My IP address** fills it in for you. Or search the web for "what is my IP".
   On 27 November the current address is `196.96.11.100` and the rule still holds
   the previous one; select **My IP address** to replace it.
2. Azure portal > the VM > **Networking** > **Network settings** > the inbound
   rule for port 22 > **Source** = **IP Addresses** > paste your current IP > Save.
3. Wait about a minute. **Computer terminal:** run the 2.1 command again.
   It should say `True`.

If it is still `False`, open the VM's **Overview** page in the portal. A status of
**Stopped (deallocated)** means the nightly auto-shutdown ran (recommended for
23:00 Nairobi time). Press **Start**, wait two minutes, and retry 2.1. Check
`158.158.162.247` again afterwards: a dynamic IP can change on restart.

### 2.3 Change the DNS label (skip if already done)

**Run in: Browser.**

1. Azure portal > the VM > **Networking** > the public IP > **Configuration**.
2. Set **DNS name label** to `pamojaview`. Save.
3. Confirm the full name reads `pamojaview.spaincentral.cloudapp.azure.com` and
   the IP address is unchanged (`158.158.162.247` before the change). If the IP
   is dynamic and changed, note the new one.

### 2.4 Check the new name resolves

**Run in: Computer terminal.**

```powershell
nslookup pamojaview.spaincentral.cloudapp.azure.com
```

It should return that IP. Wait a few minutes and retry if it does not.

The other NSG rules stay as they are (80 and 443 from anywhere).

## 3. Upload and open the SSH session

**Run in: Computer terminal**, from the project folder. The second command logs
you in to the VM. After it, your prompt changes and everything you type runs on
the VM, so keep the same window open for sections 4 and 5.

```powershell
scp -i "$env:USERPROFILE\.ssh\kaziforce-vm-key.pem" deploy-out\pamojaview-src.tgz deploy-out\pamojaview-dist.tgz azureuser@pamojaview.spaincentral.cloudapp.azure.com:~/
ssh -i "$env:USERPROFILE\.ssh\kaziforce-vm-key.pem" azureuser@pamojaview.spaincentral.cloudapp.azure.com
```

The first connection to the new name asks you to accept the host key. Check the
fingerprint against the one you saw on 21 November before you answer yes.

You are on the VM when the prompt looks like `azureuser@kaziforce-vm:~$`.

## 4. Install on the VM

**Run in: VM (over SSH).** Type these in the window you opened in section 3.
Do not run them in Kiro or in a fresh PowerShell window.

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
(it prints a note). That file still names the old address, so move it by hand.
**Expected on this path:** the installer's final `API through Nginx` and
`SPA through Nginx` checks fail and it exits 1, while `API on loopback` and
`model service loopback` are OK. The checks send `Host: pamojaview…`, but
certbot's port-80 block still belongs to the old name and answers 404 — the
same 404 seen in the laptop probe. This is not a service fault: §4.5 and §4.6
fix the name, and the §5 smoke test over HTTPS is the real gate.
Still **VM (over SSH)**:

```bash
# 4.5 Let the same server block answer to both names, then reload
OLD=kaziforce-demo.spaincentral.cloudapp.azure.com
NEW=pamojaview.spaincentral.cloudapp.azure.com
sudo sed -i "s/server_name ${OLD};/server_name ${OLD} ${NEW};/" /etc/nginx/sites-available/kaziforce
sudo nginx -t && sudo systemctl reload nginx

# 4.6 Certificate for the new name; certbot rewrites the HTTPS block
sudo certbot --nginx -d pamojaview.spaincentral.cloudapp.azure.com --redirect --agree-tos -m samuel.mwesigwa@strathmore.edu

# 4.7 Drop the old name and its certificate once the new one answers
sudo sed -i "s/server_name ${OLD} ${NEW};/server_name ${NEW};/" /etc/nginx/sites-available/kaziforce
sudo nginx -t && sudo systemctl reload nginx
sudo certbot delete --cert-name ${OLD}
```

The `-m` address in 4.6 is the **Let's Encrypt contact** for expiry and renewal
notices: `samuel.mwesigwa@strathmore.edu` (owner decision, 27 November). It is
not an Azure login and is not used for DNS validation. The `-d` name is
`pamojaview.spaincentral.cloudapp.azure.com` — never the old `kaziforce-demo...`
name.

If `nginx -t` fails at any step, stop. Do not reload. Paste the error back.
The merge of the security-header include and the edge rate limits
(`deploy/nginx/kaziforce.conf`, see `docs/OPERATIONS.md`) is still a manual step
and is not part of this runbook.

## 5. Smoke test and checks

**Run in: VM (over SSH)** for the four commands, then **Browser** for the last
paragraph.

```bash
sudo bash -c 'set -a; . /root/kaziforce-operator-passwords.txt; set +a; BASE_URL=https://pamojaview.spaincentral.cloudapp.azure.com /opt/kaziforce/deploy/smoke-test.sh'
systemctl status kaziforce-api kaziforce-model --no-pager | head -20
curl -sI https://pamojaview.spaincentral.cloudapp.azure.com/ | head -5
sudo certbot certificates | grep -E 'Certificate Name|Expiry'
```

Expected: **13 passed, 0 failed, 0 skipped** (the count from 21 November, **D**).

**Browser:** open `https://pamojaview.spaincentral.cloudapp.azure.com`, hard-refresh
(Ctrl+F5), sign in as each tier and confirm the new landing page and console look.
`https://kaziforce-demo...` should no longer load.

## 6. Paste back

**Run in: Computer terminal.** Type `exit` to leave the VM and return to your own
prompt. Then copy the output of 4.1, 4.4 (the last 30 lines of `~/install.log`),
4.6, and all of section 5 from the window, and paste it into the chat with the
agent. Do not paste anything from `/root/kaziforce-operator-passwords.txt`.
The agent then records the result in `docs/draft/evidence/` with the label **D**
and updates the report's address.

## 7. Roll back

- **Browser:** Azure portal > public IP > set the DNS label back to `kaziforce-demo`.
- **VM (over SSH):**

  ```bash
  mv ~/kaziforce-bundle ~/kaziforce-bundle.new
  mv ~/kaziforce-bundle.prev ~/kaziforce-bundle
  sudo DOMAIN=kaziforce-demo.spaincentral.cloudapp.azure.com bash ~/kaziforce-bundle/deploy/azure-vm-install.sh 2>&1 | tee ~/rollback.log
  ```

- Database: migrations are additive; no data is removed. A backup exists only if
  `kaziforce-backup.timer` has run (**U**): on the VM, check `ls /var/backups`
  before you rely on it.

## 8. Screenshots from the deployed site

After section 5 passes, capture the figures from the live address so the report
shows what is deployed.

**Run in: Computer terminal**, from the project folder, in a **new** PowerShell
window (not the SSH one). The `Read-Host` lines ask you to type the three
operator passwords; they live only in this window and are removed at the end.
Get them on the VM with `sudo cat /root/kaziforce-operator-passwords.txt`
(**VM**), and do not paste them into chat.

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
unless you changed them (`CAPTURE_*_EMAIL` overrides exist). The screenshots land
in `docs/draft/screenshots/` and replace the local-stack ones, so commit them or
copy the old ones aside first if you want to keep both.

## 9. Troubleshooting and the fallback

### What went wrong on the first attempt (24 November, from the laptop)

| What you saw | What it meant | What to do |
|---|---|---|
| `package-bundle.ps1` stopped with "CRLF found in deploy/azure-vm-install.sh inside the archive" | **A fault in the check, not in the archive.** The old check piped `tar` output through PowerShell, which rejoins lines with CRLF, so it always failed. A byte-level read of the same archive showed 0 carriage returns in all five files. The check is fixed in the commit "fix(deploy): byte-level CRLF check". | In the **computer terminal**, run only the last command of section 1 again. The tests already passed (typecheck, Vitest 16 of 16, Jest 133 of 133). If the message ever returns after the fix, treat it as real. |
| `scp`: "Connection timed out" on port 22 | The new name resolves to `158.158.162.247` and ports 80 and 443 answer, so the VM is running. Port 22 gets no answer: the firewall allows SSH from one IP address only, and your laptop's public IP has most likely changed. | Section 2.2 (Browser), then the 2.1 test again. |
| Browser warning on `https://pamojaview...` | **Expected until step 4.6.** The site still serves the old certificate, issued to `kaziforce-demo...`, which no longer matches the address. | Finish section 4. |
| `https://kaziforce-demo...` does not load | **Expected.** The DNS label was changed, so the old name no longer exists. | Nothing, or see the fallback below. |

### Other symptoms

| Symptom | Likely cause | What to do |
|---|---|---|
| `scp` or `ssh`: "Could not resolve hostname" | The label is not changed yet, or the name has a typo | 2.3 and 2.4 |
| Timeout, and ports 80 and 443 also fail | The VM is stopped (nightly auto-shutdown) | Portal > the VM > **Start**; wait two minutes; recheck the IP in case it changed |
| "Permission denied (publickey)" | Wrong key file or user name | Check the path `$env:USERPROFILE\.ssh\kaziforce-vm-key.pem` exists and the user is `azureuser` |
| "UNPROTECTED PRIVATE KEY FILE" | Windows OpenSSH wants the key readable by you alone | In the **computer terminal**: `icacls "$env:USERPROFILE\.ssh\kaziforce-vm-key.pem" /inheritance:r /grant:r "$($env:USERNAME):R"` |
| `nginx -t` fails in section 4 | A mistyped edit in `/etc/nginx/sites-available/kaziforce` | Stop. Do not reload. Paste the error back |
| `certbot` fails to issue a certificate | Port 80 blocked, or the name not resolving from the internet yet | Check 2.4, check the NSG allows port 80, wait five minutes, retry |

### Fallback if SSH cannot be fixed before the panel

The panel runs 23 to 27 November and the address is already changed, so a visitor
to `https://pamojaview...` sees a certificate warning right now. Pick one:

1. **Put the old address back (Browser).** Portal > the public IP > **Configuration**
   > **DNS name label** = `kaziforce-demo` > Save. The old certificate matches
   again and the previous build serves normally, with the old design. Redeploy
   after the panel. Azure releases a label as soon as it is changed, so another
   customer could in theory take `kaziforce-demo` in the gap. That is unlikely
   but not impossible, and it is **U** until you save it.
2. **Demo from the laptop.** In the **computer terminal**, from the project folder,
   run `npm run dev:all` and open `http://localhost:8443`. This shows the new
   design with the seeded demo data, needs PostgreSQL running (`docs/HANDOVER.md`
   section 6), and does not depend on Azure. The model service shows "Suggestion
   unavailable" if its Python environment is not running, which is a designed
   fail-safe, not a fault.

Either choice leaves the redeploy for a quieter time: do sections 2.1, 2.2, 3, 4
and 5 once SSH works.

## 10. Verified outcome (27 November)

The owner ran sections 1–5 after the NSG rule was refreshed to `196.96.11.100/32`
and pasted the output back. The result is verified from that output (D-117):

- Installer reached 11/11; migrations 001–010 were already applied, the audit-log
  grants were re-checked (`select=t`, `insert=t`, update/delete/truncate=`f`), and
  the existing secrets and seed were kept.
- The installer's `API through Nginx` check failed and it exited 1 before §4.5/§4.6
  ran, as described in section 4. Both loopback checks were OK.
- §4.5 added `pamojaview.spaincentral.cloudapp.azure.com` to `server_name`;
  `nginx -t` passed before and after.
- certbot issued a certificate for the new name (expires 2027-02-25) and deployed
  it through Nginx; the old `kaziforce-demo` certificate was deleted.
- Smoke test: **13 passed, 0 failed, 0 skipped**. Both services are active,
  `curl -sI https://pamojaview.spaincentral.cloudapp.azure.com/` returns 200,
  and `certbot certificates` lists only the pamojaview certificate.

The manual merge of the security-header include and `limit_req` rules
(`docs/OPERATIONS.md` §Abuse) was applied on 27 November. Because the terminal
mangled a long heredoc paste, the config was prepared and checked locally (134
lines, balanced braces, LF endings) and uploaded with `scp` instead of pasted;
the backup is `/etc/nginx/sites-available/kaziforce.bak-20261127`. `nginx -t`
passed, `nginx -T` shows both `limit_req_zone` tables, the JSON log format and
six header includes, `curl -sI` on `/api/v1/health` returns all five security
headers, and the access log now emits JSON lines with `corr_id` and `latency_s`.
Recorded as D-118. Still outstanding: the browser sign-in check and the §8
screenshots from the deployed address if the report needs them.
