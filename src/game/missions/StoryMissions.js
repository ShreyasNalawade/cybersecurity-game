import { applyPortStateToCluster } from '../../engine/network/PhysicalNetworkTopology.js'

/**
 * StoryMissions — Supports Tutorial, Main, Side, Timed, Incident, and Investigation missions.
 * Objectives validate directly against the live 6-machine MachineCluster + 3D world state.
 */
export const STORY_MISSIONS = [
  {
    id: 'story-tutorial-check',
    type: 'tutorial',
    title: 'First Shift Orientation',
    story: 'Samira at Helpdesk wants you to verify your terminal access on WORKSTATION-01 before taking IT tickets.',
    npcId: 'npc-helpdesk',
    npcName: 'Samira Patel (Helpdesk)',
    rewardXp: 120,
    targetLocation: { x: 6, y: 0, z: -9, label: 'G-03 Security Terminal' },
    dialogue: {
      offer: 'Hey! Before you head upstairs, can you jack into the Lobby Security Terminal and create ~/checkin.txt?',
      inProgress: 'The Lobby Security Terminal is just ahead in G-03. Press E to use it and run `whoami > ~/checkin.txt`.',
      ready: 'Awesome, your workstation credentials are verified! Go see David Morales on the 1st Floor.',
      completed: 'Great job on orientation!',
    },
    setup() {},
    objectives: [
      {
        id: 'tut-1',
        text: 'Create /home/analyst/checkin.txt on WORKSTATION-01',
        validate: (cluster) => cluster.getMachine('workstation-01').vfs.exists('/home/analyst/checkin.txt'),
      },
    ],
  },
  {
    id: 'story-main-onboarding',
    type: 'main',
    title: 'New Employee Onboarding',
    story: 'IT Manager David Morales needs a Linux account provisioned for new hire `maya` with sudo-less `adm` group access.',
    npcId: 'npc-it-manager',
    npcName: 'David Morales (IT Manager)',
    rewardXp: 250,
    targetLocation: { x: -8, y: 4.5, z: -8, label: '1-02 WORKSTATION-01' },
    dialogue: {
      offer: 'Good morning. We have a new employee joining the company. Please create a Linux account for `maya` with a home directory and add her to the `adm` group.',
      inProgress: 'Head to the IT Operations workstation in 1-02, open the terminal, and run `sudo useradd -m maya` and `sudo usermod -aG adm maya`.',
      ready: 'Account verified in /etc/passwd and /etc/group! Here is your XP reward.',
      completed: 'Maya is all set up. Thanks for handling onboarding!',
    },
    setup() {},
    objectives: [
      {
        id: 'onb-1',
        text: 'Create user `maya` with home directory `/home/maya` on WORKSTATION-01',
        validate: (cluster) => {
          const ws = cluster.getMachine('workstation-01')
          return Boolean(ws.users.getUser('maya')) && ws.vfs.exists('/home/maya')
        },
      },
      {
        id: 'onb-2',
        text: 'Add `maya` to the `adm` group',
        validate: (cluster) => cluster.getMachine('workstation-01').users.getUser('maya')?.groups.includes('adm'),
      },
    ],
  },
  {
    id: 'story-main-web-outage',
    type: 'main',
    title: 'Production Web Outage',
    story: 'SERVER-01 (Apache2) went offline! Restore the web service and clear the monitoring alert.',
    npcId: 'npc-senior-admin',
    npcName: 'Marcus Chen (Senior Linux Admin)',
    rewardXp: 320,
    triggersAlert: true,
    targetLocation: { x: 7, y: 9.0, z: -8, label: '2-02 SERVER-01' },
    dialogue: {
      offer: 'Urgent! SERVER-01 stopped serving HTTP on port 80 and SERVER-04 is firing critical alerts. Inspect RACK-2A and restart `apache2`.',
      inProgress: 'Connect to SERVER-01 in 2-02 Server Room and run `sudo systemctl start apache2`.',
      ready: 'Apache2 is back online and port 80 is listening! Monitoring alerts cleared.',
      completed: 'Production web portal is humming smoothly now.',
    },
    setup(cluster) {
      try {
        cluster.getMachine('server-01').services.stop('apache2')
      } catch {
        // ignore
      }
      cluster.syncTelemetry()
    },
    objectives: [
      {
        id: 'web-1',
        text: 'Start `apache2` service on SERVER-01',
        validate: (cluster) => cluster.getMachine('server-01').services.getUnit('apache2')?.active === 'active',
      },
    ],
  },
  {
    id: 'story-side-cable-fix',
    type: 'side',
    title: 'Dropped Workstation Link',
    story: 'A patch cable on Core Switch port SW-P5 came loose, isolating WORKSTATION-01.',
    npcId: 'npc-net-engineer',
    npcName: 'Priya Nair (Network Engineer)',
    rewardXp: 200,
    targetLocation: { x: -7, y: 9.0, z: 6, label: '2-03 NET-2B Switch' },
    dialogue: {
      offer: 'Someone bumped the patch panel in 2-03! Can you inspect NET-2B and reconnect port SW-P5?',
      inProgress: 'Open NET-2B -> Network Topology & Cables and reconnect port SW-P5.',
      ready: 'Link LED is solid green again! Nice troubleshooting.',
      completed: 'All switch ports are patched cleanly.',
    },
    setup(cluster, worldStore) {
      worldStore?.getState().setPortConnection('SW-P5', false)
      applyPortStateToCluster(cluster, 'SW-P5', false)
    },
    objectives: [
      {
        id: 'net-1',
        text: 'Reconnect SW-P5 so WORKSTATION-01 eth0 is UP',
        validate: (cluster, worldState) =>
          (worldState?.interaction?.portConnections?.['SW-P5'] ?? true) &&
          cluster.getMachine('workstation-01').network.interfaces.find((i) => i.name === 'eth0')?.state === 'UP',
      },
    ],
  },
  {
    id: 'story-timed-triage',
    type: 'timed',
    title: 'Rapid Log Triage (Timed)',
    story: 'Export the monitoring alerts from SERVER-04 to `/home/analyst/triage.log` before the 120s SLA expires!',
    npcId: 'npc-soc-analyst',
    npcName: 'Alex Rivera (SOC Analyst)',
    rewardXp: 350,
    timeLimitSec: 120,
    targetLocation: { x: 7, y: 13.5, z: -8, label: '3-02 SERVER-04' },
    dialogue: {
      offer: 'We have a 120-second SLA! Jump onto SERVER-04 in 3-02 and save `journalctl -n 10` to `~/triage.log`.',
      inProgress: 'Hurry! On SERVER-04, run `journalctl -n 10 > ~/triage.log`.',
      ready: 'Right under the SLA wire! Telemetry archived.',
      completed: 'SLA met with time to spare.',
    },
    setup() {},
    objectives: [
      {
        id: 'tim-1',
        text: 'Save `journalctl` output to `/home/analyst/triage.log` on SERVER-04',
        validate: (cluster) => cluster.getMachine('server-04').vfs.exists('/home/analyst/triage.log'),
      },
    ],
  },
  {
    id: 'story-incident-bruteforce',
    type: 'incident',
    title: 'SSH Brute-Force Containment',
    story: 'An external IP `45.155.205.99` is hammering SSH on SERVER-01. Block the attacker at the firewall!',
    npcId: 'npc-soc-lead',
    npcName: 'Director Elena Vance (SOC Lead)',
    rewardXp: 450,
    triggersAlert: true,
    targetLocation: { x: -7, y: 13.5, z: -8, label: '3-01 SOC-01' },
    dialogue: {
      offer: 'Red alert! `45.155.205.99` is brute-forcing SERVER-01. Inspect auth logs and block `45.155.205.99` on SERVER-01 with UFW!',
      inProgress: 'Jack into SERVER-01 (or attach serial console) and run `sudo ufw deny from 45.155.205.99 && sudo ufw enable`.',
      ready: 'Attacker IP dropped at the firewall! Threat neutralized.',
      completed: 'Perimeter hardened against the brute-force campaign.',
    },
    setup(cluster) {
      const srv1 = cluster.getMachine('server-01')
      srv1.logging.log('auth', 'Failed password for root from 45.155.205.99 port 52211 ssh2', { unit: 'sshd', level: 'warning', pid: 4122 })
    },
    objectives: [
      {
        id: 'inc-1',
        text: 'Block `45.155.205.99` on SERVER-01 using `ufw deny` or `iptables`',
        validate: (cluster) => {
          const net = cluster.getMachine('server-01').network
          return net.blockedIps.includes('45.155.205.99') || net.ufw.rules.some((r) => r.action === 'DENY' && r.from === '45.155.205.99')
        },
      },
    ],
  },
  {
    id: 'story-investigation-suid',
    type: 'investigation',
    title: 'SUID Backdoor Investigation',
    story: 'Cipher planted a suspicious SUID binary `/usr/local/bin/lab_suid` during the Red Team drill. Find it and strip its SUID bit.',
    npcId: 'npc-cyber-eng',
    npcName: 'Dr. Hannah Cho (Cybersecurity Eng)',
    rewardXp: 500,
    targetLocation: { x: -7, y: 18.0, z: -8, label: '4-01 CyberLab Node' },
    dialogue: {
      offer: 'Cipher left an unauthorized SUID binary somewhere in `/usr/local/bin` on WORKSTATION-01. Find it with `find` and set its permissions to `755`.',
      inProgress: 'On the CyberLab node (WORKSTATION-01), run `find /usr -perm /4000` and `sudo chmod 755 /usr/local/bin/lab_suid`.',
      ready: 'Privilege escalation vector eliminated! Outstanding forensic work.',
      completed: 'Lab audit complete.',
    },
    setup(cluster) {
      cluster.getMachine('workstation-01').vfs.writeFile('/usr/local/bin/lab_suid', '#!/bin/sh\nid\n', {
        owner: 'root',
        group: 'root',
        mode: 0o4755,
        bypassPerms: true,
      })
    },
    objectives: [
      {
        id: 'inv-1',
        text: 'Strip SUID bit from `/usr/local/bin/lab_suid` (mode `755`)',
        validate: (cluster) => {
          const vfs = cluster.getMachine('workstation-01').vfs
          return vfs.exists('/usr/local/bin/lab_suid') && (vfs.stat('/usr/local/bin/lab_suid').mode & 0o4000) === 0
        },
      },
    ],
  },
]

export function getStoryMissionById(id) {
  return STORY_MISSIONS.find((m) => m.id === id) || null
}
