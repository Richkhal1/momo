#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════════════════
# MoMo Global — Security Hardening Script
# ═══════════════════════════════════════════════════════════
# Run once on fresh server before deploying.
# ═══════════════════════════════════════════════════════════

log() { echo "[$(date '+%H:%M:%S')] $*"; }

# ── 1. System updates ─────────────────────────────────────
log "Updating system packages..."
apt-get update -qq && apt-get upgrade -y -qq

# ── 2. Firewall (UFW) ─────────────────────────────────────
log "Configuring UFW firewall..."
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment "SSH"
ufw allow 80/tcp comment "HTTP"
ufw allow 443/tcp comment "HTTPS"
ufw allow in on docker0 to any port 2375 proto tcp comment "Docker internal" || true
ufw --force enable
log "UFW enabled: $(ufw status verbose)"

# ── 3. Fail2ban ────────────────────────────────────────────
if command -v fail2ban-client &>/dev/null; then
  log "Configuring fail2ban..."
  cat > /etc/fail2ban/jail.local << 'FAIL2BAN'
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port = 22
logpath = %(sshd_log)s

[nginx-http-auth]
enabled = true
port = http,https
logpath = /var/log/nginx/error.log

[nginx-botsearch]
enabled = true
logpath = /var/log/nginx/error.log
FAIL2BAN
  systemctl restart fail2ban
  log "fail2ban configured."
fi

# ── 4. SSH hardening ───────────────────────────────────────
log "Hardening SSH config..."
sed -i 's/^#*PermitRootLogin.*/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config
sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^#*PubkeyAuthentication.*/PubkeyAuthentication yes/' /etc/ssh/sshd_config
sed -i 's/^#*X11Forwarding.*/X11Forwarding no/' /etc/ssh/sshd_config
sed -i 's/^#*MaxAuthTries.*/MaxAuthTries 3/' /etc/ssh/sshd_config
sed -i 's/^#*ClientAliveInterval.*/ClientAliveInterval 300/' /etc/ssh/sshd_config
sed -i 's/^#*ClientAliveCountMax.*/ClientAliveCountMax 2/' /etc/ssh/sshd_config
systemctl restart sshd
log "SSH hardened."

# ── 5. Docker daemon security ──────────────────────────────
log "Configuring Docker daemon security..."
mkdir -p /etc/docker
if [ -f /etc/docker/daemon.json ]; then
  cp /etc/docker/daemon.json /etc/docker/daemon.json.bak
fi
cat > /etc/docker/daemon.json << 'DOCKER'
{
  "icc": false,
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  },
  "userland-proxy": false,
  "ip-forward": true,
  "iptables": true,
  "live-restore": true
}
DOCKER
systemctl restart docker || true
log "Docker daemon configured."

# ── 6. Kernel hardening (sysctl) ───────────────────────────
log "Applying kernel hardening..."
cat >> /etc/sysctl.d/99-momoglobal.conf << 'SYSCTL'
# IP spoofing protection
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1

# Ignore ICMP redirects
net.ipv4.conf.all.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv4.conf.all.secure_redirects = 0

# Ignore ICMP pings
net.ipv4.icmp_echo_ignore_all = 0
net.ipv4.icmp_echo_ignore_broadcasts = 1

# Disable source packet routing
net.ipv4.conf.all.accept_source_route = 0
net.ipv6.conf.all.accept_source_route = 0

# SYN flood protection
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_syn_retries = 2
net.ipv4.tcp_synack_retries = 2

# TCP hardening
net.ipv4.tcp_rfc1337 = 1
net.ipv4.tcp_fin_timeout = 15
net.ipv4.tcp_keepalive_time = 300
net.ipv4.tcp_keepalive_probes = 5
net.ipv4.tcp_keepalive_intvl = 15

# Increase network buffer sizes
net.core.rmem_max = 134217728
net.core.wmem_max = 134217728

# Reduce swappiness
vm.swappiness = 10

# OOM handling
vm.panic_on_oom = 0
kernel.panic = 10
SYSCTL
sysctl --system > /dev/null 2>&1
log "Kernel parameters applied."

# ── 7. Disable unused filesystems ─────────────────────────
log "Disabling unused filesystems..."
cat > /etc/modprobe.d/momoglobal-blacklist.conf << 'MODPROBE'
blacklist dccp
blacklist sctp
blacklist rds
blacklist tipc
blacklist cramfs
blacklist freevxfs
blacklist jffs2
blacklist hfs
blacklist hfsplus
blacklist squashfs
blacklist udf
blacklist vfat
MODPROBE
log "Unused filesystems blacklisted."

# ── 8. Automatic security updates ────────────────────────
log "Configuring automatic security updates..."
cat > /etc/apt/apt.conf.d/20auto-upgrades << 'AUTO'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Download-Upgradeable-Packages "1";
APT::Periodic::AutocleanInterval "7";
APT::Periodic::Unattended-Upgrade "1";
AUTO

cat > /etc/apt/apt.conf.d/50unattended-upgrades << 'UNATTENDED'
Unattended-Upgrade::Allowed-Origins {
  "${distro_id}:${distro_codename}-security";
};
Unattended-Upgrade::AutoFixInterruptedApps "true";
Unattended-Upgrade::MinimalSteps "true";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "false";
UNATTENDED
log "Automatic security updates configured."

# ── 9. Swap disabling (optional, comment to keep) ────────
# swapoff -a && sed -i '/swap/d' /etc/fstab
# log "Swap disabled."

# ── 10. Check for common vulnerabilities ─────────────────
log "Running security checks..."

# Check for root SSH login
if grep -q "^PermitRootLogin yes" /etc/ssh/sshd_config 2>/dev/null; then
  log "WARNING: Root SSH login is enabled. Disable with: sed -i 's/^PermitRootLogin yes/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config"
fi

# Check for password auth
if grep -q "^PasswordAuthentication yes" /etc/ssh/sshd_config 2>/dev/null; then
  log "WARNING: Password authentication is enabled. Disable with ssh-key-based auth only."
fi

# Check if Docker socket is exposed
if [ -S /var/run/docker.sock ]; then
  log "Docker socket exists at /var/run/docker.sock (expected)."
fi

log "══════════════════════════════════════════════"
log "  Security hardening complete."
log "  Reboot recommended to apply all changes."
log "══════════════════════════════════════════════"
