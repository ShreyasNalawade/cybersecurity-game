/**
 * SocSimulator — Security Operations Center simulation engine.
 * Tracks security alerts, IOCs, attack timelines, and validates containment
 * against the live VirtualSimulatorAdapter state.
 */

export class SocSimulator {
  constructor(initialAlerts = []) {
    this.alerts = initialAlerts.map((a) => ({
      status: 'OPEN',
      ...a,
    }))
  }

  setAlerts(alerts = []) {
    this.alerts = alerts.map((a) => ({
      status: 'OPEN',
      ...a,
    }))
  }

  getAlerts() {
    return this.alerts
  }

  acknowledgeAlert(alertId) {
    const alert = this.alerts.find((a) => a.id === alertId)
    if (alert && alert.status === 'OPEN') {
      alert.status = 'INVESTIGATING'
    }
    return alert
  }

  /**
   * Evaluates each alert's remediation rule against live simulator state.
   */
  evaluateAlerts(simState) {
    for (const alert of this.alerts) {
      if (typeof alert.checkResolved === 'function') {
        if (alert.checkResolved(simState)) {
          alert.status = 'RESOLVED'
        } else if (alert.status === 'RESOLVED') {
          alert.status = 'INVESTIGATING'
        }
      }
    }
    return this.alerts
  }

  getMetrics(simState) {
    this.evaluateAlerts(simState)
    const total = this.alerts.length
    const open = this.alerts.filter((a) => a.status === 'OPEN').length
    const investigating = this.alerts.filter((a) => a.status === 'INVESTIGATING').length
    const resolved = this.alerts.filter((a) => a.status === 'RESOLVED').length
    const criticalOpen = this.alerts.filter((a) => a.severity === 'CRITICAL' && a.status !== 'RESOLVED').length
    const threatLevel =
      criticalOpen > 0 ? 'CRITICAL' : open > 0 ? 'ELEVATED' : investigating > 0 ? 'GUARDED' : 'NOMINAL'

    return {
      total,
      open,
      investigating,
      resolved,
      criticalOpen,
      threatLevel,
      blockedIps: simState.network.blockedIps.length + simState.network.ufw.rules.filter((r) => r.action === 'DENY').length,
    }
  }
}
