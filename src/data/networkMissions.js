import { applyPortStateToCluster } from '../engine/network/PhysicalNetworkTopology.js'

export const NETWORK_MISSIONS = [
  {
    id: 'net-mission-a',
    code: 'Mission A',
    title: 'Disconnected Workstation Cable',
    description: 'WORKSTATION-01 cannot reach the network because its patch cable (SW-P5) is unplugged. Inspect and reconnect SW-P5.',
    hint: 'Open the Network Topology panel on NET-2B and connect port SW-P5, or run `sudo ip link set eth0 up` on workstation-01.',
    setup(cluster, setPortConnection) {
      setPortConnection?.('SW-P5', false)
      applyPortStateToCluster(cluster, 'SW-P5', false)
    },
    validate(cluster, portConnections = {}) {
      const ws = cluster.getMachine('workstation-01')
      const eth0 = ws.network.getInterfaces().find((i) => i.name === 'eth0')
      return (portConnections['SW-P5'] ?? true) && eth0?.state === 'UP'
    },
  },
  {
    id: 'net-mission-b',
    code: 'Mission B',
    title: 'Incorrect Server IP Configuration',
    description: 'SERVER-02 (10.10.20.20) was misconfigured with IP 10.10.99.20/24. Fix its eth0 IP address.',
    hint: 'On SERVER-02 terminal, run `sudo ip addr add 10.10.20.20/24 dev eth0`.',
    setup(cluster) {
      cluster.getMachine('server-02').network.setInterfaceIp('eth0', '10.10.99.20/24')
    },
    validate(cluster) {
      const eth0 = cluster.getMachine('server-02').network.getInterfaces().find((i) => i.name === 'eth0')
      return eth0?.ipv4 === '10.10.20.20/24'
    },
  },
  {
    id: 'net-mission-c',
    code: 'Mission C',
    title: 'Default Gateway Unavailable',
    description: 'The default gateway (10.10.20.1) is unreachable due to a disconnected Fiber WAN link (GW-WAN). Restore the gateway link and verify with traceroute.',
    hint: 'Reconnect Fiber port GW-WAN in the Network Topology panel and run `traceroute 8.8.8.8`.',
    setup(cluster, setPortConnection) {
      setPortConnection?.('GW-WAN', false)
      applyPortStateToCluster(cluster, 'GW-WAN', false)
    },
    validate(cluster, portConnections = {}) {
      const gwOk = portConnections['GW-WAN'] ?? true
      const tr = cluster.getMachine('workstation-01').network.traceroute('8.8.8.8')
      return gwOk && tr.reachable
    },
  },
  {
    id: 'net-mission-d',
    code: 'Mission D',
    title: 'Firewall Blocking Application Port',
    description: 'A UFW DENY rule on SERVER-01 is blocking HTTP port 80/tcp. Inspect UFW and allow port 80/tcp.',
    hint: 'On SERVER-01, run `sudo ufw status`, delete the DENY rule (`sudo ufw delete 1`), and run `sudo ufw allow 80/tcp`.',
    setup(cluster) {
      const srv1 = cluster.getMachine('server-01')
      srv1.network.ufwEnable()
      srv1.network.ufwAddRule({ action: 'DENY', port: '80', proto: 'tcp', from: 'Anywhere' })
    },
    validate(cluster) {
      const srv1 = cluster.getMachine('server-01')
      return srv1.network.isPortAllowed(80, 'tcp', '10.10.20.101')
    },
  },
  {
    id: 'net-mission-e',
    code: 'Mission E',
    title: 'DNS / Hosts Misdirection',
    description: 'portal.cybertech.local resolves to the wrong IP (10.10.20.99) on WORKSTATION-01 instead of SERVER-01 (10.10.20.10).',
    hint: 'Use `dig portal.cybertech.local` or `cat /etc/hosts`, then update `/etc/hosts` so `portal.cybertech.local` points to `10.10.20.10`.',
    setup(cluster) {
      const ws = cluster.getMachine('workstation-01')
      ws.network.dnsRecords['portal.cybertech.local'] = { A: ['10.10.20.99'] }
      ws.vfs.writeFile('/etc/hosts', '127.0.0.1\tlocalhost\n10.10.20.99\tportal.cybertech.local\n', {
        bypassPerms: true,
      })
    },
    validate(cluster) {
      const ws = cluster.getMachine('workstation-01')
      return ws.network.resolveHost('portal.cybertech.local') === '10.10.20.10'
    },
  },
]
