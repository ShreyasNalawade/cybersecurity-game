/**
 * MissionEngine — Evaluates level objectives (guided, independent, and final assessment)
 * strictly against the live virtual simulator state.
 */

export function evaluateObjectives(objectives = [], simState) {
  return objectives.map((obj) => {
    let completed = false
    try {
      completed = Boolean(obj.validate(simState))
    } catch {
      completed = false
    }
    return {
      ...obj,
      completed,
    }
  })
}

export function evaluateLevelCompletion(level, simState) {
  const guided = evaluateObjectives(level.guidedMissions || [], simState)
  const independent = evaluateObjectives(level.independentMissions || [], simState)
  const assessment = evaluateObjectives(level.finalAssessment?.tasks || [], simState)

  const allGuidedDone = guided.every((m) => m.completed)
  const allIndependentDone = independent.every((m) => m.completed)
  const allAssessmentDone = assessment.every((m) => m.completed)

  const totalTasks = guided.length + independent.length + assessment.length
  const completedTasks =
    guided.filter((m) => m.completed).length +
    independent.filter((m) => m.completed).length +
    assessment.filter((m) => m.completed).length

  return {
    guided,
    independent,
    assessment,
    allGuidedDone,
    allIndependentDone,
    allAssessmentDone,
    isLevelComplete: allGuidedDone && allIndependentDone && allAssessmentDone,
    totalTasks,
    completedTasks,
    progressPercent: totalTasks === 0 ? 100 : Math.round((completedTasks / totalTasks) * 100),
  }
}
