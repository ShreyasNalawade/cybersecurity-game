export const world3Levels = [
  {
    id: 10,
    worldId: 3,
    title: 'Process Diagnostics & Signals',
    subtitle: 'Hunting runaway CPU processes with ps, top, and kill',
    xpReward: 240,
    learningObjectives: [
      'List all running processes with `ps aux` and `top`',
      'Locate PIDs by name with `pgrep`',
      'Terminate misbehaving processes using `kill -9` or `pkill`',
    ],
    theory:
      'Every running program is a process with a unique PID. `ps aux` shows all processes, CPU/MEM usage, and owner. `kill <PID>` sends SIGTERM (graceful), while `kill -9 <PID>` sends SIGKILL (immediate termination).',
    practicalScenario:
      'A runaway backup script `cpu-hog.sh` is consuming 89% CPU on `lq-server-01`. Find its PID and terminate it immediately.',
    commandChallenges: ['ps aux', 'pgrep -a cpu-hog', 'sudo kill -9 <PID>'],
    setup(sim) {
      sim.processes.spawn({
        user: 'root',
        command: '/usr/local/bin/cpu-hog.sh',
        args: ['--loop'],
        cpu: 89.4,
        mem: 12.1,
        state: 'R',
      })
    },
    guidedMissions: [
      {
        id: 'w3-10-g1',
        text: 'Save the current process list (`ps aux`) to `/home/analyst/procs.txt` before remediation',
        hint: 'Run `ps aux > ~/procs.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/procs.txt') &&
          s.vfs.readFile('/home/analyst/procs.txt', { bypassPerms: true }).includes('cpu-hog.sh'),
      },
    ],
    independentMissions: [
      {
        id: 'w3-10-i1',
        text: 'Terminate the `cpu-hog.sh` process',
        hint: 'Find its PID with `ps aux | grep cpu-hog`, then run `sudo kill -9 <PID>` or `sudo pkill cpu-hog`.',
        validate: (s) => s.processes.findByPattern('cpu-hog').length === 0,
      },
    ],
    finalAssessment: {
      summary: 'Confirm `cpu-hog.sh` is gone and record `CLEAN` in `/home/analyst/cpu_status.txt`.',
      tasks: [
        {
          id: 'w3-10-a1',
          text: 'Write `CLEAN` to `~/cpu_status.txt` after terminating `cpu-hog.sh`',
          hint: 'Run `echo CLEAN > ~/cpu_status.txt`.',
          validate: (s) =>
            s.processes.findByPattern('cpu-hog').length === 0 &&
            s.vfs.exists('/home/analyst/cpu_status.txt') &&
            s.vfs.readFile('/home/analyst/cpu_status.txt', { bypassPerms: true }).trim() === 'CLEAN',
        },
      ],
    },
  },
  {
    id: 11,
    worldId: 3,
    title: 'Package Management with APT',
    subtitle: 'Updating repositories, installing tools, and auditing dpkg',
    xpReward: 250,
    learningObjectives: [
      'Refresh package indexes using `sudo apt update`',
      'Install and remove packages using `sudo apt install` / `remove`',
      'Audit installed software with `dpkg -l`',
    ],
    theory:
      'Debian/Ubuntu servers use `apt` to manage software. Always run `sudo apt update` to refresh package metadata before `sudo apt install <package>`. Use `dpkg -l` or `apt list` to inspect installed packages.',
    practicalScenario:
      'The server needs `jq` (JSON processor) and `htop` installed for observability, and `nginx` prepared for web hosting.',
    commandChallenges: ['sudo apt update', 'sudo apt install jq htop', 'dpkg -l'],
    setup() {},
    guidedMissions: [
      {
        id: 'w3-11-g1',
        text: 'Refresh APT package lists (`sudo apt update`)',
        hint: 'Run `sudo apt update`.',
        validate: (s) => s.packages.aptUpdated === true,
      },
      {
        id: 'w3-11-g2',
        text: 'Install `jq` and `htop`',
        hint: 'Run `sudo apt install jq htop`.',
        validate: (s) => s.packages.isInstalled('jq') && s.packages.isInstalled('htop'),
      },
    ],
    independentMissions: [
      {
        id: 'w3-11-i1',
        text: 'Install the `nginx` package',
        hint: 'Run `sudo apt install nginx`.',
        validate: (s) => s.packages.isInstalled('nginx'),
      },
    ],
    finalAssessment: {
      summary: 'Export the installed package list (`dpkg -l`) to `/home/analyst/packages.txt`.',
      tasks: [
        {
          id: 'w3-11-a1',
          text: 'Save `dpkg -l` output to `~/packages.txt`',
          hint: 'Run `dpkg -l > ~/packages.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/packages.txt') &&
            s.vfs.readFile('/home/analyst/packages.txt', { bypassPerms: true }).includes('nginx'),
        },
      ],
    },
  },
  {
    id: 12,
    worldId: 3,
    title: 'Systemd Service Engineering',
    subtitle: 'Starting, enabling, and troubleshooting broken services',
    xpReward: 260,
    learningObjectives: [
      'Inspect service status with `systemctl status <unit>`',
      'Start and enable services on boot (`systemctl start` / `enable`)',
      'Diagnose and fix a broken configuration file preventing startup',
    ],
    theory:
      '`systemd` manages background daemons. `systemctl start nginx` starts a service now, while `systemctl enable nginx` ensures it starts on boot. If a service fails to start, check `journalctl -u nginx` and its config file in `/etc/nginx/`.',
    practicalScenario:
      'Nginx is installed, but someone left a `SYNTAX_ERROR` directive in `/etc/nginx/nginx.conf`. Fix the config, start `nginx`, enable it, and verify `curl http://localhost` returns HTTP 200.',
    commandChallenges: ['sudo systemctl status nginx', 'sudo journalctl -u nginx', 'sudo systemctl start nginx'],
    setup(sim) {
      sim.packages.install('nginx')
      sim.vfs.writeFile(
        '/etc/nginx/nginx.conf',
        'worker_processes auto;\nSYNTAX_ERROR_BAD_LINE;\nevents { worker_connections 768; }\n',
        { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true }
      )
    },
    guidedMissions: [
      {
        id: 'w3-12-g1',
        text: 'Remove `SYNTAX_ERROR_BAD_LINE;` from `/etc/nginx/nginx.conf`',
        hint: `Use \`sudo sed -i\` or overwrite with \`echo "worker_processes auto; events { worker_connections 768; }" | sudo tee /etc/nginx/nginx.conf\`.`,
        validate: (s) =>
          s.vfs.exists('/etc/nginx/nginx.conf') &&
          !s.vfs.readFile('/etc/nginx/nginx.conf', { bypassPerms: true }).includes('SYNTAX_ERROR'),
      },
    ],
    independentMissions: [
      {
        id: 'w3-12-i1',
        text: 'Start and enable the `nginx` service',
        hint: 'Run `sudo systemctl start nginx && sudo systemctl enable nginx`.',
        validate: (s) => {
          const u = s.services.getUnit('nginx')
          return u?.active === 'active' && u?.enabled === true
        },
      },
    ],
    finalAssessment: {
      summary: 'Verify Nginx is serving HTTP traffic by saving `curl http://localhost` output to `~/web_check.html`.',
      tasks: [
        {
          id: 'w3-12-a1',
          text: 'Save `curl http://localhost` output to `~/web_check.html`',
          hint: 'Run `curl http://localhost > ~/web_check.html`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/web_check.html') &&
            s.vfs.readFile('/home/analyst/web_check.html', { bypassPerms: true }).includes('Production Web Server Online'),
        },
      ],
    },
  },
  {
    id: 13,
    worldId: 3,
    title: 'Journald & System Logging',
    subtitle: 'Correlating systemd journals with /var/log files',
    xpReward: 270,
    learningObjectives: [
      'Query service-specific logs with `journalctl -u <unit>`',
      'Filter logs by priority (`-p err`) and line count (`-n`)',
      'Inspect `/var/log/syslog` and `/var/log/auth.log`',
    ],
    theory:
      '`journalctl -u ssh -n 20` displays the last 20 log entries for the SSH service. Traditional text logs live in `/var/log/syslog` (general system) and `/var/log/auth.log` (authentication & sudo).',
    practicalScenario:
      'A database worker logged critical errors into `journalctl` and `/var/log/syslog`. Extract the error lines and identify the failing port.',
    commandChallenges: ['journalctl -p err', 'journalctl -u postgres -n 10', 'grep -i error /var/log/syslog'],
    setup(sim) {
      sim.logging.log('syslog', 'Connection refused on port 5432 (postgres-primary)', {
        unit: 'postgres',
        level: 'err',
        pid: 1842,
      })
      sim.logging.log('syslog', 'Worker pool degraded: retrying DB handshake', {
        unit: 'api-worker',
        level: 'warning',
        pid: 1901,
      })
    },
    guidedMissions: [
      {
        id: 'w3-13-g1',
        text: 'Query error-level journal entries (`journalctl -p err`) and save them to `~/journal_errors.log`',
        hint: 'Run `journalctl -p err > ~/journal_errors.log`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/journal_errors.log') &&
          s.vfs.readFile('/home/analyst/journal_errors.log', { bypassPerms: true }).includes('5432'),
      },
    ],
    independentMissions: [
      {
        id: 'w3-13-i1',
        text: 'Save all `postgres` unit logs from `/var/log/syslog` into `~/postgres.log`',
        hint: 'Run `grep postgres /var/log/syslog > ~/postgres.log`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/postgres.log') &&
          s.vfs.readFile('/home/analyst/postgres.log', { bypassPerms: true }).includes('postgres-primary'),
      },
    ],
    finalAssessment: {
      summary: 'Record the failing port number (`5432`) in `/home/analyst/root_cause_port.txt`.',
      tasks: [
        {
          id: 'w3-13-a1',
          text: 'Write `5432` to `~/root_cause_port.txt`',
          hint: 'Run `echo 5432 > ~/root_cause_port.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/root_cause_port.txt') &&
            s.vfs.readFile('/home/analyst/root_cause_port.txt', { bypassPerms: true }).trim() === '5432',
        },
      ],
    },
  },
  {
    id: 14,
    worldId: 3,
    title: 'Scheduled Tasks & Resource Health',
    subtitle: 'Auditing cronjobs, memory, and disk utilization',
    xpReward: 280,
    learningObjectives: [
      'Check memory (`free -h`) and disk usage (`df -h`)',
      'Inspect scheduled cron jobs in `/etc/cron.d/` and `crontab -l`',
      'Adjust process priority with `renice`',
    ],
    theory:
      'Production servers rely on `cron` for scheduled tasks (`/etc/cron.d/*`). Always audit cron directories for unexpected scripts. `free -h` and `df -h` give immediate RAM and disk health.',
    practicalScenario:
      'Inspect `/etc/cron.d/` to find an unauthorized `/tmp/telemetry.sh` cronjob, remove it, and save system disk/memory health reports.',
    commandChallenges: ['free -h', 'df -h', 'ls -la /etc/cron.d', 'crontab -l'],
    setup(sim) {
      sim.vfs.writeFile('/etc/cron.d/telemetry', '*/5 * * * * root /tmp/telemetry.sh\n', { bypassPerms: true })
      sim.vfs.writeFile('/etc/cron.d/logrotate', '0 0 * * * root /usr/sbin/logrotate /etc/logrotate.conf\n', {
        bypassPerms: true,
      })
    },
    guidedMissions: [
      {
        id: 'w3-14-g1',
        text: 'Save `df -h` output to `/home/analyst/disk_health.txt`',
        hint: 'Run `df -h > ~/disk_health.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/disk_health.txt') &&
          s.vfs.readFile('/home/analyst/disk_health.txt', { bypassPerms: true }).includes('/dev/vda1'),
      },
    ],
    independentMissions: [
      {
        id: 'w3-14-i1',
        text: 'Remove the suspicious `/etc/cron.d/telemetry` cronjob while keeping `logrotate` intact',
        hint: 'Run `sudo rm /etc/cron.d/telemetry`.',
        validate: (s) => !s.vfs.exists('/etc/cron.d/telemetry') && s.vfs.exists('/etc/cron.d/logrotate'),
      },
    ],
    finalAssessment: {
      summary: 'Save `free -h` output to `/home/analyst/mem_health.txt`.',
      tasks: [
        {
          id: 'w3-14-a1',
          text: 'Write `free -h` output to `~/mem_health.txt`',
          hint: 'Run `free -h > ~/mem_health.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/mem_health.txt') &&
            s.vfs.readFile('/home/analyst/mem_health.txt', { bypassPerms: true }).includes('Mem:'),
        },
      ],
    },
  },
]

export const world4Levels = [
  {
    id: 15,
    worldId: 4,
    title: 'Network Interfaces & Routing',
    subtitle: 'Inspecting IP addresses, routes, and restoring eth0',
    xpReward: 300,
    learningObjectives: [
      'Inspect interfaces with `ip addr` and routing tables with `ip route`',
      'Bring network interfaces up/down with `sudo ip link set <dev> up`',
      'Verify reachability with `ping -c`',
    ],
    theory:
      '`ip addr` shows interface IPs and `UP/DOWN` state. `ip route` displays the default gateway. If an interface is administratively `DOWN`, external pings fail with `Network is unreachable` until you run `sudo ip link set eth0 up`.',
    practicalScenario:
      'After maintenance, `eth0` was left `DOWN`, isolating `lq-server-01` from the internal subnet. Bring `eth0` back up and verify connectivity to `10.10.20.10`.',
    commandChallenges: ['ip addr', 'ip route', 'sudo ip link set eth0 up', 'ping -c 2 10.10.20.10'],
    setup(sim) {
      sim.network.setInterfaceState('eth0', 'DOWN')
    },
    guidedMissions: [
      {
        id: 'w4-15-g1',
        text: 'Bring interface `eth0` back `UP`',
        hint: 'Run `sudo ip link set eth0 up`.',
        validate: (s) => s.network.getInterfaces().find((i) => i.name === 'eth0')?.state === 'UP',
      },
    ],
    independentMissions: [
      {
        id: 'w4-15-i1',
        text: 'Ping `10.10.20.10` and save the output to `/home/analyst/ping_ok.txt`',
        hint: 'Run `ping -c 2 10.10.20.10 > ~/ping_ok.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/ping_ok.txt') &&
          s.vfs.readFile('/home/analyst/ping_ok.txt', { bypassPerms: true }).includes('0% packet loss'),
      },
    ],
    finalAssessment: {
      summary: 'Save the routing table (`ip route`) to `/home/analyst/routes.txt`.',
      tasks: [
        {
          id: 'w4-15-a1',
          text: 'Write `ip route` output to `~/routes.txt`',
          hint: 'Run `ip route > ~/routes.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/routes.txt') &&
            s.vfs.readFile('/home/analyst/routes.txt', { bypassPerms: true }).includes('10.10.20.1'),
        },
      ],
    },
  },
  {
    id: 16,
    worldId: 4,
    title: 'Socket & Port Auditing',
    subtitle: 'Mapping listening ports to processes with ss and nmap',
    xpReward: 310,
    learningObjectives: [
      'Inspect listening TCP/UDP sockets with `ss -tulnp`',
      'Correlate open ports with owning PIDs and binaries',
      'Close unauthorized listening services',
    ],
    theory:
      '`ss -tulnp` lists all listening TCP/UDP sockets along with their process names and PIDs. Knowing every open port on a server is fundamental to both troubleshooting and security hardening.',
    practicalScenario:
      'An unauthorized debug listener `nc-backdoor` is bound to port `9999`. Audit sockets with `ss -tulnp`, save the evidence, and terminate the rogue listener.',
    commandChallenges: ['ss -tulnp', 'netstat -tulnp', 'sudo kill -9 <PID>'],
    setup(sim) {
      sim.processes.spawn({
        user: 'root',
        command: '/tmp/nc-backdoor',
        args: ['-l', '-p', '9999'],
        port: 9999,
        protocol: 'tcp',
        malicious: true,
      })
    },
    guidedMissions: [
      {
        id: 'w4-16-g1',
        text: 'Capture `ss -tulnp` output into `/home/analyst/open_ports.txt`',
        hint: 'Run `ss -tulnp > ~/open_ports.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/open_ports.txt') &&
          s.vfs.readFile('/home/analyst/open_ports.txt', { bypassPerms: true }).includes('9999'),
      },
    ],
    independentMissions: [
      {
        id: 'w4-16-i1',
        text: 'Terminate the process listening on port `9999`',
        hint: 'Find the PID in `ss -tulnp` and run `sudo kill -9 <PID>`.',
        validate: (s) => !s.network.getSockets().some((sock) => sock.port === 9999),
      },
    ],
    finalAssessment: {
      summary: 'Verify port 9999 is closed and save a clean `ss -tulnp` snapshot to `~/ports_clean.txt`.',
      tasks: [
        {
          id: 'w4-16-a1',
          text: 'Save clean `ss -tulnp` output (no port 9999) to `~/ports_clean.txt`',
          hint: 'Run `ss -tulnp > ~/ports_clean.txt`.',
          validate: (s) =>
            !s.network.getSockets().some((sock) => sock.port === 9999) &&
            s.vfs.exists('/home/analyst/ports_clean.txt') &&
            !s.vfs.readFile('/home/analyst/ports_clean.txt', { bypassPerms: true }).includes('9999'),
        },
      ],
    },
  },
  {
    id: 17,
    worldId: 4,
    title: 'DNS & HTTP Troubleshooting',
    subtitle: 'Debugging name resolution with dig, /etc/hosts, and curl',
    xpReward: 320,
    learningObjectives: [
      'Query DNS records using `dig` and `nslookup`',
      'Inspect `/etc/hosts` for local overrides or poisoning',
      'Test HTTP endpoints using `curl` and `curl -I`',
    ],
    theory:
      'Linux resolves hostnames via `/etc/hosts` first, then DNS servers. Attackers or misconfigurations sometimes hijack `/etc/hosts` entries to redirect internal traffic. Use `dig +short <domain>` to check authoritative DNS.',
    practicalScenario:
      'Traffic to `security.linuxquest.io` is being redirected to `127.0.0.1` via a poisoned `/etc/hosts` entry. Clean `/etc/hosts`, verify DNS with `dig`, and fetch `http://security.linuxquest.io`.',
    commandChallenges: ['cat /etc/hosts', 'dig +short security.linuxquest.io', 'curl http://security.linuxquest.io'],
    setup(sim) {
      sim.vfs.writeFile(
        '/etc/hosts',
        '127.0.0.1\tlocalhost\n127.0.1.1\tlq-server-01\n127.0.0.1\tsecurity.linuxquest.io\n',
        { owner: 'root', group: 'root', mode: 0o644, bypassPerms: true }
      )
    },
    guidedMissions: [
      {
        id: 'w4-17-g1',
        text: 'Remove the poisoned `security.linuxquest.io` line from `/etc/hosts`',
        hint: `Run \`grep -v security.linuxquest.io /etc/hosts | sudo tee /etc/hosts\`.`,
        validate: (s) => !s.vfs.readFile('/etc/hosts', { bypassPerms: true }).includes('security.linuxquest.io'),
      },
    ],
    independentMissions: [
      {
        id: 'w4-17-i1',
        text: 'Resolve `security.linuxquest.io` with `dig +short` and save the IP to `~/sec_ip.txt`',
        hint: 'Run `dig +short security.linuxquest.io > ~/sec_ip.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/sec_ip.txt') &&
          s.vfs.readFile('/home/analyst/sec_ip.txt', { bypassPerms: true }).trim() === '192.0.2.50',
      },
    ],
    finalAssessment: {
      summary: 'Fetch `http://security.linuxquest.io` with `curl` and save the body to `~/feed.txt`.',
      tasks: [
        {
          id: 'w4-17-a1',
          text: 'Save `curl http://security.linuxquest.io` output to `~/feed.txt`',
          hint: 'Run `curl http://security.linuxquest.io > ~/feed.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/feed.txt') &&
            s.vfs.readFile('/home/analyst/feed.txt', { bypassPerms: true }).includes('Linux Quest Security Feed'),
        },
      ],
    },
  },
  {
    id: 18,
    worldId: 4,
    title: 'Firewall Hardening with UFW',
    subtitle: 'Configuring default-deny ingress and allowing SSH/HTTP/HTTPS',
    xpReward: 340,
    learningObjectives: [
      'Enable and inspect the Uncomplicated Firewall (`ufw`)',
      'Allow essential ports (`22/tcp`, `80/tcp`, `443/tcp`) before enabling',
      'Deny traffic from malicious source IPs',
    ],
    theory:
      'Always allow SSH (`sudo ufw allow 22/tcp`) BEFORE running `sudo ufw enable`, or you risk locking yourself out! You can also block specific attackers with `sudo ufw deny from <IP>`.',
    practicalScenario:
      'Harden `lq-server-01` by enabling UFW, allowing SSH (22/tcp) and HTTPS (443/tcp), and blocking attacker IP `185.220.101.42`.',
    commandChallenges: ['sudo ufw allow 22/tcp', 'sudo ufw allow 443/tcp', 'sudo ufw deny from 185.220.101.42', 'sudo ufw enable'],
    setup() {},
    guidedMissions: [
      {
        id: 'w4-18-g1',
        text: 'Allow `22/tcp` and `443/tcp` in UFW',
        hint: 'Run `sudo ufw allow 22/tcp && sudo ufw allow 443/tcp`.',
        validate: (s) =>
          s.network.ufw.rules.some((r) => r.action === 'ALLOW' && r.port === '22') &&
          s.network.ufw.rules.some((r) => r.action === 'ALLOW' && r.port === '443'),
      },
    ],
    independentMissions: [
      {
        id: 'w4-18-i1',
        text: 'Add a UFW `deny from 185.220.101.42` rule',
        hint: 'Run `sudo ufw deny from 185.220.101.42`.',
        validate: (s) => s.network.ufw.rules.some((r) => r.action === 'DENY' && r.from === '185.220.101.42'),
      },
    ],
    finalAssessment: {
      summary: 'Enable UFW so the firewall is active.',
      tasks: [
        {
          id: 'w4-18-a1',
          text: 'Enable UFW (`sudo ufw enable`)',
          hint: 'Run `sudo ufw enable`.',
          validate: (s) => s.network.ufw.enabled === true,
        },
      ],
    },
  },
  {
    id: 19,
    worldId: 4,
    title: 'Production Outage Recovery',
    subtitle: 'World 4 Capstone: Multi-layer server triage and restoration',
    xpReward: 400,
    learningObjectives: [
      'Combine interface, service, permission, and firewall diagnostics',
      'Restore a downed production web stack under pressure',
    ],
    theory:
      'Real outages rarely have a single cause. A systematic triage order—Network (`ip addr`) -> Processes/Ports (`ps`, `ss`) -> Services (`systemctl`, `journalctl`) -> Firewall (`ufw`)—isolates root causes fast.',
    practicalScenario:
      'Production is down! `eth0` is DOWN, `nginx` is stopped, and `/var/www/html/index.html` has mode `000`. Restore full service and verify `curl http://localhost`.',
    commandChallenges: ['ip addr', 'sudo systemctl status nginx', 'ls -l /var/www/html/index.html', 'curl http://localhost'],
    setup(sim) {
      sim.packages.install('nginx')
      sim.network.setInterfaceState('eth0', 'DOWN')
      sim.vfs.chmod('/var/www/html/index.html', '000', { bypassPerms: true })
    },
    guidedMissions: [
      {
        id: 'w4-19-g1',
        text: 'Restore `eth0` to `UP`',
        hint: 'Run `sudo ip link set eth0 up`.',
        validate: (s) => s.network.getInterfaces().find((i) => i.name === 'eth0')?.state === 'UP',
      },
      {
        id: 'w4-19-g2',
        text: 'Restore `/var/www/html/index.html` permissions to `644`',
        hint: 'Run `sudo chmod 644 /var/www/html/index.html`.',
        validate: (s) => s.vfs.stat('/var/www/html/index.html').mode === 0o644,
      },
    ],
    independentMissions: [
      {
        id: 'w4-19-i1',
        text: 'Start `nginx` and allow `80/tcp` in UFW',
        hint: 'Run `sudo systemctl start nginx && sudo ufw allow 80/tcp`.',
        validate: (s) =>
          s.services.getUnit('nginx')?.active === 'active' &&
          s.network.ufw.rules.some((r) => r.action === 'ALLOW' && r.port === '80'),
      },
    ],
    finalAssessment: {
      summary: 'Confirm HTTP recovery by writing `curl http://localhost` output to `~/recovered.html`.',
      tasks: [
        {
          id: 'w4-19-a1',
          text: 'Save `curl http://localhost` output to `~/recovered.html`',
          hint: 'Run `curl http://localhost > ~/recovered.html`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/recovered.html') &&
            s.vfs.readFile('/home/analyst/recovered.html', { bypassPerms: true }).includes('Production Web Server Online'),
        },
      ],
    },
  },
]
