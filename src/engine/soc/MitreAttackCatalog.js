/**
 * MitreAttackCatalog — Educational MITRE ATT&CK reference mapping
 * Tactics, Techniques, Observable Evidence, Detection Methods, and Defensive Responses.
 */

export const MITRE_TECHNIQUES = {
  T1110: {
    id: 'T1110',
    tactic: 'Credential Access',
    name: 'Brute Force',
    observableEvidence: 'Repeated "Failed password" / "Invalid user" entries in /var/log/auth.log from a single source IP.',
    detectionMethod: 'Aggregate auth.log failures by source IP (`grep "Failed password" /var/log/auth.log | awk ... | uniq -c`).',
    defensiveResponse: 'Block attacking IP via UFW/iptables (`sudo ufw deny from <IP>`) and enforce key-based SSH auth.',
  },
  T1078: {
    id: 'T1078',
    tactic: 'Initial Access / Persistence',
    name: 'Valid Accounts (Suspicious Login)',
    observableEvidence: 'Accepted SSH login from an unexpected external IP address in /var/log/auth.log.',
    detectionMethod: 'Audit `last` and `grep "Accepted" /var/log/auth.log` against known corporate IP ranges.',
    defensiveResponse: 'Lock compromised account (`sudo usermod -L <user>`), kill active sessions, and block source IP.',
  },
  T1136: {
    id: 'T1136.001',
    tactic: 'Persistence',
    name: 'Create Account: Local Account',
    observableEvidence: 'New unexpected UID/shell entry in /etc/passwd and sudoers group in /etc/group.',
    detectionMethod: 'Inspect `/etc/passwd` for `/bin/bash` shells and `/etc/group` for `sudo` membership.',
    defensiveResponse: 'Remove or lock unauthorized user (`sudo userdel -r <user>` or `sudo usermod -L <user>`).',
  },
  T1548: {
    id: 'T1548.001',
    tactic: 'Privilege Escalation',
    name: 'Abuse Elevation Control: Setuid and Setgid',
    observableEvidence: 'Unexpected binary with SUID bit (`4755`) discovered via `find /usr -perm /4000`.',
    detectionMethod: 'Periodic `find /usr -perm /4000` audit compared against baseline.',
    defensiveResponse: 'Strip SUID bit (`sudo chmod 755 <file>`) and audit sudoers.',
  },
  T1059: {
    id: 'T1059.004',
    tactic: 'Execution',
    name: 'Command and Scripting Interpreter: Unix Shell',
    observableEvidence: 'Hidden or `/tmp`-resident executable running in `ps aux`.',
    detectionMethod: 'Inspect `ps aux` / `top` for processes running from `/tmp` or `/var/tmp`.',
    defensiveResponse: 'Terminate PID (`sudo kill -9 <PID>`) and delete dropped payload.',
  },
  T1071: {
    id: 'T1071',
    tactic: 'Command and Control',
    name: 'Application Layer Protocol (Unexpected Outbound/C2)',
    observableEvidence: 'Unauthorized listening or outbound socket in `ss -tulnp` on non-standard ports (e.g., 4444).',
    detectionMethod: 'Run `ss -tulnp` and correlate port to PID and remote C2 IP.',
    defensiveResponse: 'Kill C2 process and block C2 IP in UFW/iptables.',
  },
  T1505: {
    id: 'T1505.003',
    tactic: 'Persistence',
    name: 'Server Software Component: Web Shell',
    observableEvidence: 'HTTP 200 POST requests to `/uploads/cmd.php` in `/var/log/nginx/access.log` and staged archive in `/tmp`.',
    detectionMethod: 'Inspect web access logs (`grep cmd.php /var/log/nginx/access.log`) and `/tmp` directory.',
    defensiveResponse: 'Remove staged files/web shell, block attacker IP, and restart web service.',
  },
  T1565: {
    id: 'T1565.001',
    tactic: 'Impact',
    name: 'Data Manipulation: Stored Data Manipulation',
    observableEvidence: 'Unauthorized modification to `/etc/hosts` or application config files.',
    detectionMethod: 'Compare file contents/hashes (`sha256sum`) against known-good baseline.',
    defensiveResponse: 'Restore clean file contents and lock down file permissions.',
  },
  T1496: {
    id: 'T1496',
    tactic: 'Impact',
    name: 'Resource Hijacking (Malware Indicator)',
    observableEvidence: 'High-CPU miner binary in `/var/tmp` matching known malware SHA256 IOC.',
    detectionMethod: 'Check `top` / `ps aux` and compute `sha256sum` of suspicious binary.',
    defensiveResponse: 'Kill malware process and remove binary from disk.',
  },
  T1053: {
    id: 'T1053.003',
    tactic: 'Persistence',
    name: 'Scheduled Task/Job: Cron',
    observableEvidence: 'Malicious cron entry in `/etc/cron.d/` across compromised hosts.',
    detectionMethod: 'Inspect `/etc/cron.d/` and `crontab -l` across all servers.',
    defensiveResponse: 'Delete malicious cron files, block attacker IP, and verify all nodes.',
  },
}
