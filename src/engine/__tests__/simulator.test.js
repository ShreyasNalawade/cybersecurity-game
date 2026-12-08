import { describe, it, expect, beforeEach } from 'vitest'
import { VirtualSimulatorAdapter } from '../SimulatorAdapter.js'
import { parseCommandLine } from '../parser/CommandParser.js'

describe('CommandParser', () => {
  it('parses pipelines, logical chaining, and redirections', () => {
    const ast = parseCommandLine('cat /etc/passwd | grep analyst > out.txt && echo "done"', { USER: 'analyst' })
    expect(ast).toHaveLength(1)
    expect(ast[0].entries).toHaveLength(2)
    expect(ast[0].entries[0].pipeline).toHaveLength(2)
    expect(ast[0].entries[0].pipeline[1].redirects).toEqual([{ op: '>', target: 'out.txt' }])
    expect(ast[0].entries[1].op).toBe('&&')
    expect(ast[0].entries[1].pipeline[0].args).toEqual(['echo', 'done'])
  })

  it('expands environment variables in double quotes but not single quotes', () => {
    const ast = parseCommandLine(`echo "$USER" '$USER'`, { USER: 'analyst' })
    expect(ast[0].entries[0].pipeline[0].args).toEqual(['echo', 'analyst', '$USER'])
  })
})

describe('VirtualSimulatorAdapter & Shell Integration', () => {
  let sim

  beforeEach(() => {
    sim = new VirtualSimulatorAdapter()
  })

  it('persists created files and enforces real Linux permissions', async () => {
    await sim.execute('mkdir -p ~/lab && echo "secret-token" > ~/lab/secret.txt')
    const catRes = await sim.execute('cat ~/lab/secret.txt')
    expect(catRes.exitCode).toBe(0)
    expect(catRes.stdout.trim()).toBe('secret-token')

    // Remove read permission and verify cat fails with Permission denied
    await sim.execute('chmod 000 ~/lab/secret.txt')
    const denied = await sim.execute('cat ~/lab/secret.txt')
    expect(denied.exitCode).toBe(1)
    expect(denied.stderr).toContain('Permission denied')

    // Restore read permission
    await sim.execute('chmod 600 ~/lab/secret.txt')
    const restored = await sim.execute('cat ~/lab/secret.txt')
    expect(restored.exitCode).toBe(0)
    expect(restored.stdout.trim()).toBe('secret-token')
  })

  it('supports pipelines and text processing commands', async () => {
    const res = await sim.execute('cat /etc/passwd | grep analyst | cut -d: -f1')
    expect(res.exitCode).toBe(0)
    expect(res.stdout.trim()).toBe('analyst')
  })

  it('requires sudo for privileged operations and creates real users', async () => {
    const failRes = await sim.execute('useradd -m bob')
    expect(failRes.exitCode).toBe(1)
    expect(failRes.stderr).toContain('Permission denied')

    const okRes = await sim.execute('sudo useradd -m bob')
    expect(okRes.exitCode).toBe(0)

    const check = await sim.execute('grep bob /etc/passwd')
    expect(check.exitCode).toBe(0)
    expect(check.stdout).toContain('/home/bob')
  })

  it('starts services, binds ports, serves curl, and logs to journalctl', async () => {
    // Before nginx starts, curl localhost should fail with connection refused
    const beforeCurl = await sim.execute('curl http://localhost')
    expect(beforeCurl.exitCode).toBe(1)
    expect(beforeCurl.stderr).toContain('Connection refused')

    // Install & start nginx
    await sim.execute('sudo apt install nginx')
    const startRes = await sim.execute('sudo systemctl start nginx')
    expect(startRes.exitCode).toBe(0)

    const ssRes = await sim.execute('ss -tulnp')
    expect(ssRes.stdout).toContain(':80')
    expect(ssRes.stdout).toContain('nginx')

    const afterCurl = await sim.execute('curl http://localhost')
    expect(afterCurl.exitCode).toBe(0)
    expect(afterCurl.stdout).toContain('Production Web Server Online')

    const journalRes = await sim.execute('journalctl -u nginx')
    expect(journalRes.stdout).toContain('Started')
  })

  it('manages UFW firewall rules and network diagnostics', async () => {
    await sim.execute('sudo ufw allow 22/tcp')
    await sim.execute('sudo ufw enable')
    const status = await sim.execute('ufw status')
    expect(status.stdout).toContain('Status: active')
    expect(status.stdout).toContain('22/tcp')
    expect(status.stdout).toContain('ALLOW')

    const pingRes = await sim.execute('ping -c 2 10.10.20.10')
    expect(pingRes.exitCode).toBe(0)
    expect(pingRes.stdout).toContain('0% packet loss')

    const digRes = await sim.execute('dig +short security.linuxquest.io')
    expect(digRes.stdout.trim()).toBe('192.0.2.50')
  })

  it('serializes and restores full simulator snapshots', async () => {
    await sim.execute('echo "persisted-data" > ~/note.txt')
    await sim.execute('sudo ufw enable')
    const snap = sim.getSnapshot()

    const sim2 = new VirtualSimulatorAdapter(snap)
    const res = await sim2.execute('cat ~/note.txt')
    expect(res.stdout.trim()).toBe('persisted-data')
    const ufw = await sim2.execute('ufw status')
    expect(ufw.stdout).toContain('Status: active')
  })
})
