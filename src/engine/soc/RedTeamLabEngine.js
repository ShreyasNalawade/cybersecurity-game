import { MITRE_TECHNIQUES } from './MitreAttackCatalog.js'
import { BLUE_TEAM_INCIDENTS } from './BlueTeamIncidents.js'

export const VULNERABLE_LAB_TARGETS = [
  {
    id: 'vuln-web-01',
    name: 'vuln-web-01 (Isolated Lab)',
    ip: '10.99.0.10',
    os: 'Ubuntu 20.04 (Lab Sandbox)',
    openPorts: [
      { port: 22, service: 'ssh', banner: 'OpenSSH 8.2p1' },
      { port: 80, service: 'http', banner: 'Apache/2.4.49 (CVE-2021-41773)' },
    ],
    misconfigs: ['Outdated Apache/2.4.49 path traversal', 'UFW firewall inactive'],
  },
  {
    id: 'vuln-ssh-02',
    name: 'vuln-ssh-02 (Isolated Lab)',
    ip: '10.99.0.20',
    os: 'Ubuntu 22.04 (Lab Sandbox)',
    openPorts: [
      { port: 22, service: 'ssh', banner: 'OpenSSH 8.9p1 (PermitRootLogin yes)' },
      { port: 3306, service: 'mysql', banner: 'MySQL 8.0.30' },
    ],
    misconfigs: ['Weak credentials on test account labuser', 'PermitRootLogin enabled'],
  },
  {
    id: 'vuln-app-03',
    name: 'vuln-app-03 (Isolated Lab)',
    ip: '10.99.0.30',
    os: 'Ubuntu 22.04 (Lab Sandbox)',
    openPorts: [
      { port: 8080, service: 'http-alt', banner: 'Node.js Express Debug' },
    ],
    misconfigs: ['SUID bit set on /usr/local/bin/lab_priv (4755)', 'World-writable /etc/lab_secret (777)'],
  },
]

export const RED_TEAM_EXERCISES = [
  {
    id: 'red-recon',
    title: '1. Network Reconnaissance',
    mitre: MITRE_TECHNIQUES.T1078,
    linkedIncidentId: null,
    description: 'Discover live hosts inside the isolated 10.99.0.0/24 training subnet.',
    run(target) {
      return [
        `[*] Sweeping isolated lab subnet 10.99.0.0/24...`,
        `[+] Host UP: ${target.ip} (${target.name}) — RTT 0.42ms`,
      ]
    },
  },
  {
    id: 'red-service-disc',
    title: '2. Service Discovery & Banner Grabbing',
    mitre: MITRE_TECHNIQUES.T1505,
    linkedIncidentId: null,
    description: 'Inspect service banners exposed by the selected isolated target.',
    run(target) {
      return [
        `[*] Probing service banners on ${target.ip}...`,
        ...target.openPorts.map((p) => `[+] ${p.port}/tcp (${p.service}) -> ${p.banner}`),
      ]
    },
  },
  {
    id: 'red-port-scan',
    title: '3. Port Scanning Simulation',
    mitre: MITRE_TECHNIQUES.T1071,
    linkedIncidentId: null,
    description: 'Simulate a TCP SYN port scan against the isolated target.',
    run(target) {
      return [
        `Nmap scan report for ${target.ip}`,
        `PORT     STATE SERVICE`,
        ...target.openPorts.map((p) => `${String(p.port + '/tcp').padEnd(8)} open  ${p.service}`),
      ]
    },
  },
  {
    id: 'red-weak-pass',
    title: '4. Weak Password Testing',
    mitre: MITRE_TECHNIQUES.T1110,
    linkedIncidentId: 'INC-01',
    description: 'Test authorized dictionary auth against labuser; generates auth.log events & SOC alert INC-01.',
    run(target) {
      return [
        `[*] Running controlled auth audit against ${target.ip}:22...`,
        `[!] Weak credential detected on test account: labuser`,
        `[!] Telemetry forwarded to 3F SOC SIEM (Alert INC-01 triggered).`,
      ]
    },
  },
  {
    id: 'red-perms',
    title: '5. Misconfigured Permissions Audit',
    mitre: MITRE_TECHNIQUES.T1548,
    linkedIncidentId: 'INC-04',
    description: 'Identify SUID escalation vectors; generates INC-04 evidence on WORKSTATION-01.',
    run(target) {
      return [
        `[*] Checking POSIX permissions & SUID binaries on ${target.name}...`,
        `[!] Found SUID binary (4755) -> Escalation vector flagged (INC-04).`,
      ]
    },
  },
  {
    id: 'red-vuln-id',
    title: '6. Vulnerability Identification',
    mitre: MITRE_TECHNIQUES.T1505,
    linkedIncidentId: 'INC-07',
    description: 'Identify outdated service versions and simulate web shell probe (triggers INC-07).',
    run(target) {
      return [
        `[*] Matching service banners against CVE database for ${target.name}...`,
        ...target.misconfigs.map((m) => `[!] FINDING: ${m}`),
        `[!] Simulated web probe logged to nginx/access.log (INC-07).`,
      ]
    },
  },
  {
    id: 'red-auth-attack',
    title: '7. Controlled Authentication Attack',
    mitre: MITRE_TECHNIQUES.T1110,
    linkedIncidentId: 'INC-02',
    description: 'Simulate external credential compromise; writes auth.log and triggers INC-02.',
    run(target) {
      return [
        `[*] Simulating controlled credential-stuffing burst from 185.220.101.42 -> ${target.ip}...`,
        `[+] Simulated login accepted for temp_contractor.`,
        `[!] Blue Team SIEM Alert INC-02 raised! Switch to SOC-01 to investigate.`,
      ]
    },
  },
  {
    id: 'red-sec-config',
    title: '8. Security Configuration Testing',
    mitre: MITRE_TECHNIQUES.T1565,
    linkedIncidentId: 'INC-08',
    description: 'Audit firewall & /etc/hosts integrity; triggers INC-08 tampering alert.',
    run(target) {
      return [
        `[*] Auditing host firewall & resolver integrity for ${target.name}...`,
        `[!] Detected /etc/hosts override (INC-08).`,
      ]
    },
  },
]

/**
 * Triggers a Blue Team incident + logs a Red-to-Blue SIEM timeline event.
 */
export function triggerIncidentInCluster(incidentId, cluster, source = 'SIMULATION') {
  const inc = BLUE_TEAM_INCIDENTS.find((i) => i.id === incidentId)
  if (!inc) return null
  inc.setup(cluster)
  cluster.syncTelemetry()
  return {
    id: `EVT-${Date.now()}-${inc.id}`,
    timestamp: new Date().toTimeString().slice(0, 8),
    source,
    incidentId: inc.id,
    machineId: inc.machineId,
    severity: inc.severity,
    mitreId: inc.mitre.id,
    message: `[${source}] ${inc.title} on ${inc.machineId.toUpperCase()} (${inc.mitre.id})`,
  }
}

/**
 * Evidence-verified SOC investigation check — prevents random guessing!
 */
export function verifyIncidentInvestigation(incident, cluster, submittedIoc, submittedSeverity) {
  const cleanIoc = String(submittedIoc || '').trim().toLowerCase()
  const expected = incident.expectedIoc.toLowerCase()
  const iocMatch = cleanIoc.length > 0 && (cleanIoc === expected || expected.includes(cleanIoc) && cleanIoc.length >= 4)
  const severityMatch = String(submittedSeverity || '').toUpperCase() === incident.severity
  const contained = Boolean(incident.validateContainment(cluster))

  return {
    iocMatch,
    severityMatch,
    contained,
    passed: iocMatch && severityMatch && contained,
  }
}
