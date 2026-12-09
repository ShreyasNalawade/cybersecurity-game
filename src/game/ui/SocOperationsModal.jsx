import { useState } from 'react'
import { Activity, BookOpen, CheckCircle2, Network, Play, ShieldAlert, Terminal, X } from 'lucide-react'
import { useWorld3dStore } from '../../store/world3dStore.js'
import { useGameStore } from '../../store/gameStore.js'
import { BLUE_TEAM_INCIDENTS } from '../../engine/soc/BlueTeamIncidents.js'
import { MITRE_TECHNIQUES } from '../../engine/soc/MitreAttackCatalog.js'
import { verifyIncidentInvestigation } from '../../engine/soc/RedTeamLabEngine.js'
import { saveProfile } from '../../storage/ProgressStorage.js'
import { Badge, Button } from '../../components/ui/Primitives.jsx'

export function SocOperationsModal() {
  const [tab, setTab] = useState('incidents')
  const [selectedId, setSelectedId] = useState('INC-01')
  const [iocInput, setIocInput] = useState('')
  const [severityInput, setSeverityInput] = useState('HIGH')
  const [feedback, setFeedback] = useState(null)

  const cyberOps = useWorld3dStore((s) => s.cyberOps)
  const closeSocOperations = useWorld3dStore((s) => s.closeSocOperations)
  const triggerCyberIncident = useWorld3dStore((s) => s.triggerCyberIncident)
  const markCyberIncidentResolved = useWorld3dStore((s) => s.markCyberIncidentResolved)
  const openTerminalInteraction = useWorld3dStore((s) => s.openTerminalInteraction)

  const cluster = useGameStore((s) => s.cluster)
  const profile = useGameStore((s) => s.profile)
  const simVersion = useGameStore((s) => s.simVersion)
  void simVersion

  if (!cyberOps.isSocOpen) return null

  const selectedIncident = BLUE_TEAM_INCIDENTS.find((i) => i.id === selectedId) || BLUE_TEAM_INCIDENTS[0]
  const isResolved = cyberOps.resolvedIncidents.includes(selectedIncident.id)
  const isActive = cyberOps.activeIncidents.includes(selectedIncident.id)

  const handleTrigger = (incId) => {
    triggerCyberIncident(incId, cluster, 'SOC_DRILL')
    setFeedback({ ok: true, msg: `Simulated incident ${incId} injected into ${selectedIncident.machineId.toUpperCase()} logs/processes.` })
  }

  const handleVerify = async () => {
    const res = verifyIncidentInvestigation(selectedIncident, cluster, iocInput, severityInput)
    if (!res.iocMatch) {
      setFeedback({ ok: false, msg: 'Evidence mismatch: Submitted IOC does not match simulated logs/artifacts. Inspect the target machine first!' })
      return
    }
    if (!res.severityMatch) {
      setFeedback({ ok: false, msg: 'Severity mismatch: Re-evaluate the threat severity based on impact.' })
      return
    }
    if (!res.contained) {
      setFeedback({ ok: false, msg: 'Containment incomplete: Remediate the threat on the target machine before closing.' })
      return
    }

    markCyberIncidentResolved(selectedIncident.id)
    const updatedProfile = { ...profile, xp: (profile.xp || 0) + 300 }
    useGameStore.setState({ profile: updatedProfile })
    await saveProfile(updatedProfile)
    setFeedback({ ok: true, msg: `Incident ${selectedIncident.id} verified & closed! (+300 XP)` })
    setIocInput('')
  }

  const targetSim = cluster.getMachine(selectedIncident.machineId)
  const authLog = targetSim.vfs.readFile('/var/log/auth.log', { bypassPerms: true }).split('\n').filter(Boolean).slice(-10)

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6">
      <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-rose-500/30 bg-[#070b14] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-rose-400" />
            <div>
              <h2 className="font-display text-base font-bold text-white">3F SOC Operations SIEM Console</h2>
              <p className="font-mono text-[11px] text-slate-400">
                Active Incidents: {cyberOps.activeIncidents.length} • Resolved: {cyberOps.resolvedIncidents.length}/10
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                closeSocOperations()
                openTerminalInteraction({
                  id: 'f3-soc-cmd',
                  machineId: selectedIncident.machineId,
                  title: `${selectedIncident.machineId.toUpperCase()} Console`,
                  position: [-7, 13.5, -8],
                  levelId: 20,
                })
              }}
            >
              <Terminal className="h-3.5 w-3.5" />
              Open {selectedIncident.machineId.toUpperCase()} Shell
            </Button>
            <button
              type="button"
              onClick={closeSocOperations}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800 bg-slate-900/60 px-4 py-2">
          {[
            { id: 'incidents', label: 'Incident Queue (10)', icon: ShieldAlert },
            { id: 'timeline', label: 'SIEM Event Timeline', icon: Activity },
            { id: 'network', label: 'Network & Threat Intel', icon: Network },
            { id: 'mitre', label: 'MITRE ATT&CK', icon: BookOpen },
          ].map((t) => {
            const Icon = t.icon
            return (
              <Button key={t.id} size="sm" variant={tab === t.id ? 'primary' : 'secondary'} onClick={() => setTab(t.id)}>
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </Button>
            )
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'incidents' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Queue List */}
              <div className="lg:col-span-5 space-y-2 max-h-[65vh] overflow-y-auto pr-1">
                {BLUE_TEAM_INCIDENTS.map((inc) => {
                  const active = cyberOps.activeIncidents.includes(inc.id)
                  const done = cyberOps.resolvedIncidents.includes(inc.id)
                  return (
                    <div
                      key={inc.id}
                      onClick={() => {
                        setSelectedId(inc.id)
                        setFeedback(null)
                      }}
                      className={`rounded-xl border p-3 cursor-pointer transition ${
                        selectedId === inc.id
                          ? 'border-rose-500 bg-rose-500/10'
                          : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-slate-300">{inc.id} • {inc.machineId.toUpperCase()}</span>
                        {done ? (
                          <Badge variant="emerald">RESOLVED</Badge>
                        ) : active ? (
                          <Badge variant="rose">{inc.severity}</Badge>
                        ) : (
                          <Badge>STANDBY</Badge>
                        )}
                      </div>
                      <div className="mt-1 text-xs font-semibold text-white">{inc.title}</div>
                    </div>
                  )
                })}
              </div>

              {/* Incident Investigation Pane */}
              <div className="lg:col-span-7 space-y-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <div className="font-mono text-xs text-rose-400">{selectedIncident.id} • {selectedIncident.mitre.id} ({selectedIncident.mitre.tactic})</div>
                    <h3 className="font-display text-lg font-bold text-white">{selectedIncident.title}</h3>
                  </div>
                  {!isActive && !isResolved && (
                    <Button size="sm" onClick={() => handleTrigger(selectedIncident.id)}>
                      <Play className="h-3.5 w-3.5" />
                      Simulate Incident
                    </Button>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{selectedIncident.summary}</p>

                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 font-mono text-[11px] space-y-1">
                  <div className="text-cyan-400 font-semibold">MITRE ATT&amp;CK Detection Guidance:</div>
                  <div className="text-slate-300">Evidence: {selectedIncident.mitre.observableEvidence}</div>
                  <div className="text-slate-400">Method: {selectedIncident.mitre.detectionMethod}</div>
                </div>

                {/* Live auth.log preview */}
                <div>
                  <div className="font-mono text-[11px] text-slate-400 mb-1">
                    Live Telemetry ({selectedIncident.machineId} /var/log/auth.log):
                  </div>
                  <pre className="max-h-28 overflow-auto rounded-lg bg-[#050811] p-2.5 font-mono text-[10px] text-slate-300 border border-slate-800">
                    {authLog.join('\n') || '(no entries)'}
                  </pre>
                </div>

                {/* Findings Submission Form */}
                {!isResolved ? (
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-3.5">
                    <div className="text-xs font-semibold text-white">Submit Investigation &amp; Verify Containment</div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Observed IOC (IP, user, file, or port)"
                        value={iocInput}
                        onChange={(e) => setIocInput(e.target.value)}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-white"
                      />
                      <select
                        value={severityInput}
                        onChange={(e) => setSeverityInput(e.target.value)}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-white"
                      >
                        <option value="MEDIUM">Severity: MEDIUM</option>
                        <option value="HIGH">Severity: HIGH</option>
                        <option value="CRITICAL">Severity: CRITICAL</option>
                      </select>
                    </div>
                    <Button size="sm" onClick={handleVerify}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verify Findings &amp; Close Incident
                    </Button>
                    {feedback && (
                      <div className={`text-xs font-mono ${feedback.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {feedback.msg}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Incident verified contained and documented!
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'timeline' && (
            <div className="space-y-2 font-mono text-xs">
              {cyberOps.eventTimeline.map((evt) => (
                <div key={evt.id} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                  <span className="text-slate-200">
                    <span className="text-slate-500 mr-2">{evt.timestamp}</span>
                    {evt.message}
                  </span>
                  <Badge variant={evt.severity === 'CRITICAL' ? 'rose' : evt.severity === 'HIGH' ? 'amber' : 'cyan'}>
                    {evt.source}
                  </Badge>
                </div>
              ))}
            </div>
          )}

          {tab === 'network' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 font-mono text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2">
                <div className="font-semibold text-cyan-400">Active Listening Sockets (SERVER-01..03)</div>
                {['server-01', 'server-02', 'server-03'].map((mId) => (
                  <div key={mId} className="space-y-1">
                    <div className="text-slate-400 font-bold">{mId.toUpperCase()}</div>
                    {cluster.getMachine(mId).network.getSockets().map((s, idx) => (
                      <div key={idx} className="flex justify-between rounded bg-slate-900 px-2.5 py-1">
                        <span>:{s.port}/{s.proto}</span>
                        <span className="text-emerald-400">{s.program}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2">
                <div className="font-semibold text-rose-400">Threat Intelligence IOC Feed</div>
                <div className="text-slate-300">• 45.155.205.99 — Known SSH Brute-Force Scanner</div>
                <div className="text-slate-300">• 185.220.101.42 — Suspicious Tor Exit / C2</div>
                <div className="text-slate-300">• 198.51.100.77 — Web Shell Staging Host</div>
                <div className="text-slate-300">• 203.0.113.77 — Lateral Movement Adversary</div>
              </div>
            </div>
          )}

          {tab === 'mitre' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 font-mono text-xs">
              {Object.values(MITRE_TECHNIQUES).map((t) => (
                <div key={t.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-400">{t.id} — {t.name}</span>
                    <Badge variant="violet">{t.tactic}</Badge>
                  </div>
                  <div className="text-[11px] text-slate-300"><strong>Evidence:</strong> {t.observableEvidence}</div>
                  <div className="text-[11px] text-slate-400"><strong>Detection:</strong> {t.detectionMethod}</div>
                  <div className="text-[11px] text-emerald-300"><strong>Response:</strong> {t.defensiveResponse}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
