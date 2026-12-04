export const COPPER_RESISTIVITY_20C = 0.017241
export const DEFAULT_CANDIDATE_AREAS = [
  0.75,
  1,
  1.5,
  2.5,
  4,
  6,
  10,
  16,
  25,
  35,
  50,
  70,
] as const

export interface DcrOverride {
  areaMm2: number
  ohmPerKm: number
}

export interface CableInput {
  oneWayLengthM: number
  loadImpedanceOhm: number
  continuousPowerW: number
  targetLossRatio: number
  dcrOverride?: DcrOverride | null
  ratedCurrentA?: number | null
}

export type EvaluationStatus =
  | 'high-loss'
  | 'not-meet'
  | 'recommended'
  | 'meets-target'
  | 'headroom'

export interface CableSizeResult {
  areaMm2: number
  approximateAwg: string
  conductorResistanceOhmPerKm: number
  usesDcrOverride: boolean
  loopResistanceOhm: number
  currentA: number
  loadVoltageV: number
  voltageDropV: number
  voltageDropRatio: number
  cablePowerLossW: number
  lossRatio: number
  powerTransferCoefficient: number
  status: EvaluationStatus
}

export interface CableSelection {
  recommendedAreaMm2: number | null
  results: CableSizeResult[]
}

export interface ValidationIssue {
  field: keyof CableInput | 'dcrOverride'
  message: string
}

const LIMITS = {
  oneWayLengthM: { min: 0.1, max: 100 },
  loadImpedanceOhm: { min: 1, max: 32 },
  continuousPowerW: { min: 1, max: 10000 },
  targetLossRatio: { min: 0.01, max: 0.2 },
  dcrOhmPerKm: { min: 0.1, max: 100 },
  ratedCurrentA: { min: 0.1, max: 500 },
} as const

function isFiniteNumber(value: number): boolean {
  return Number.isFinite(value)
}

export function validateCableInput(input: CableInput): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  const check = (
    field: 'oneWayLengthM' | 'loadImpedanceOhm' | 'continuousPowerW' | 'targetLossRatio',
    label: string,
  ) => {
    const value = input[field]
    const { min, max } = LIMITS[field]
    if (!isFiniteNumber(value) || value < min || value > max) {
      issues.push({ field, message: `${label}需在 ${min}–${max} 范围内` })
    }
  }

  check('oneWayLengthM', '单程长度')
  check('loadImpedanceOhm', '设计阻抗')
  check('continuousPowerW', '目标连续功率')
  check('targetLossRatio', '损耗目标')

  if (input.dcrOverride) {
    const { areaMm2, ohmPerKm } = input.dcrOverride
    if (!DEFAULT_CANDIDATE_AREAS.includes(areaMm2 as never)) {
      issues.push({ field: 'dcrOverride', message: 'DCR 对应线径必须是内置候选线径' })
    }
    if (
      !isFiniteNumber(ohmPerKm) ||
      ohmPerKm < LIMITS.dcrOhmPerKm.min ||
      ohmPerKm > LIMITS.dcrOhmPerKm.max
    ) {
      issues.push({ field: 'dcrOverride', message: '单导体 DCR 需在 0.1–100 Ω/km 范围内' })
    }
  }

  if (input.ratedCurrentA != null) {
    const value = input.ratedCurrentA
    if (
      !isFiniteNumber(value) ||
      value < LIMITS.ratedCurrentA.min ||
      value > LIMITS.ratedCurrentA.max
    ) {
      issues.push({ field: 'ratedCurrentA', message: '额定电流需在 0.1–500 A 范围内' })
    }
  }

  return issues
}

export function areaToApproximateAwg(areaMm2: number): string {
  if (!isFiniteNumber(areaMm2) || areaMm2 <= 0) {
    throw new RangeError('线径截面积必须大于 0')
  }

  let nearestAwg = 0
  let nearestDifference = Number.POSITIVE_INFINITY

  for (let awg = -3; awg <= 40; awg += 1) {
    const diameterMm = 0.127 * 92 ** ((36 - awg) / 39)
    const awgAreaMm2 = (Math.PI * diameterMm ** 2) / 4
    const difference = Math.abs(awgAreaMm2 - areaMm2)
    if (difference < nearestDifference) {
      nearestAwg = awg
      nearestDifference = difference
    }
  }

  return nearestAwg <= 0 ? `${1 - nearestAwg}/0` : String(nearestAwg)
}

export function formatAreaMm2(areaMm2: number): string {
  if (areaMm2 < 1) return areaMm2.toFixed(2)
  if (areaMm2 < 10) return areaMm2.toFixed(1)
  return areaMm2.toFixed(0)
}

function getConductorResistanceOhmPerKm(input: CableInput, areaMm2: number) {
  const override = input.dcrOverride
  if (override && Math.abs(override.areaMm2 - areaMm2) < 1e-9) {
    return { value: override.ohmPerKm, usesOverride: true }
  }
  return {
    value: (COPPER_RESISTIVITY_20C * 1000) / areaMm2,
    usesOverride: false,
  }
}

export function calculateCableRun(
  input: CableInput,
  areaMm2: number,
): CableSizeResult {
  const issues = validateCableInput(input)
  if (issues.length > 0) {
    throw new RangeError(issues.map((issue) => issue.message).join('；'))
  }
  if (!isFiniteNumber(areaMm2) || areaMm2 <= 0) {
    throw new RangeError('线径截面积必须大于 0')
  }

  const resistance = getConductorResistanceOhmPerKm(input, areaMm2)
  const loopResistanceOhm =
    (2 * input.oneWayLengthM * resistance.value) / 1000
  const currentA = Math.sqrt(input.continuousPowerW / input.loadImpedanceOhm)
  const loadVoltageV = currentA * input.loadImpedanceOhm
  const voltageDropV = currentA * loopResistanceOhm
  const voltageDropRatio = voltageDropV / (loadVoltageV + voltageDropV)
  const cablePowerLossW = currentA ** 2 * loopResistanceOhm
  const lossRatio = cablePowerLossW / input.continuousPowerW
  const powerTransferCoefficient =
    (input.loadImpedanceOhm /
      (input.loadImpedanceOhm + loopResistanceOhm)) ** 2

  return {
    areaMm2,
    approximateAwg: areaToApproximateAwg(areaMm2),
    conductorResistanceOhmPerKm: resistance.value,
    usesDcrOverride: resistance.usesOverride,
    loopResistanceOhm,
    currentA,
    loadVoltageV,
    voltageDropV,
    voltageDropRatio,
    cablePowerLossW,
    lossRatio,
    powerTransferCoefficient,
    status: 'not-meet',
  }
}

export function selectRecommendedGauge(
  input: CableInput,
  candidates: readonly number[] = DEFAULT_CANDIDATE_AREAS,
): CableSelection {
  const sortedCandidates = [...new Set(candidates)].sort((a, b) => a - b)
  if (sortedCandidates.length === 0) {
    throw new RangeError('至少需要一个候选线径')
  }

  const calculated = sortedCandidates.map((area) =>
    calculateCableRun(input, area),
  )
  const meetsTarget = (result: CableSizeResult) =>
    result.lossRatio <= input.targetLossRatio + Number.EPSILON
  const recommended = calculated.find(meetsTarget)

  const results = calculated.map((result): CableSizeResult => {
    let status: EvaluationStatus
    if (!meetsTarget(result)) {
      status =
        result.lossRatio > input.targetLossRatio * 2
          ? 'high-loss'
          : 'not-meet'
    } else if (result === recommended) {
      status = 'recommended'
    } else if (
      recommended &&
      result.lossRatio < recommended.lossRatio - Number.EPSILON
    ) {
      status = 'headroom'
    } else {
      // A manufacturer DCR override can make a larger gauge lose more.
      status = 'meets-target'
    }
    return { ...result, status }
  })

  return {
    recommendedAreaMm2: recommended?.areaMm2 ?? null,
    results,
  }
}

export function getStatusLabel(status: EvaluationStatus): string {
  return {
    'high-loss': '不建议',
    'not-meet': '不建议',
    recommended: '推荐线径',
    'meets-target': '达到损耗目标',
    headroom: '更低损耗',
  }[status]
}

export function formatSummary(input: CableInput, selection: CableSelection): string {
  const recommended = selection.results.find(
    (result) => result.areaMm2 === selection.recommendedAreaMm2,
  )
  if (!recommended) {
    return [
      '音箱线径选择摘要',
      `单程长度：${input.oneWayLengthM} m`,
      `设计阻抗：${input.loadImpedanceOhm} Ω`,
      `目标连续功率：${input.continuousPowerW} W`,
      `允许损耗上限：${(input.targetLossRatio * 100).toFixed(1)}%`,
      '结论：内置线径均未达到目标，请缩短线路或核对更大线径与端子兼容性。',
      '边界：默认按 20°C 铜导体估算；结果不替代厂商手册、额定电流与温升验证或建筑电气规范。',
    ].join('\n')
  }

  return [
    '音箱线径选择摘要',
    `单程长度：${input.oneWayLengthM} m`,
    `设计阻抗：${input.loadImpedanceOhm} Ω`,
    `目标连续功率：${input.continuousPowerW} W`,
    `允许损耗上限：${(input.targetLossRatio * 100).toFixed(1)}%`,
    `损耗条件下最小线径：${formatAreaMm2(recommended.areaMm2)} mm²（约 ${recommended.approximateAwg} AWG）`,
    `回路电阻：${recommended.loopResistanceOhm.toFixed(4)} Ω`,
    `线缆损耗比：${(recommended.lossRatio * 100).toFixed(2)}%`,
    `估算电流：${recommended.currentA.toFixed(2)} A`,
    `线缆耗散：${recommended.cablePowerLossW.toFixed(2)} W`,
    '边界：默认按 20°C 铜导体估算；结果不替代厂商手册、额定电流与温升验证或建筑电气规范。',
  ].join('\n')
}
