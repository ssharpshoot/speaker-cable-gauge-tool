import { describe, expect, it } from 'vitest'
import {
  areaToApproximateAwg,
  calculateCableRun,
  formatSummary,
  getStatusLabel,
  selectRecommendedGauge,
  validateCableInput,
  type CableInput,
} from './cable'

const baseInput: CableInput = {
  oneWayLengthM: 12,
  loadImpedanceOhm: 4,
  continuousPowerW: 300,
  targetLossRatio: 0.05,
}

describe('cable calculation', () => {
  it('matches the 2.5 mm² reference case', () => {
    const result = calculateCableRun(baseInput, 2.5)
    expect(result.loopResistanceOhm).toBeCloseTo(0.1655136, 7)
    expect(result.lossRatio).toBeCloseTo(0.0413784, 7)
    expect(result.cablePowerLossW).toBeCloseTo(12.41352, 5)
  })

  it('matches the 4.0 mm² reference case', () => {
    const result = calculateCableRun(baseInput, 4)
    expect(result.loopResistanceOhm).toBeCloseTo(0.103446, 6)
    expect(result.lossRatio).toBeCloseTo(0.0258615, 7)
    expect(result.cablePowerLossW).toBeCloseTo(7.75845, 5)
  })

  it('selects 2.5 mm² at 5% and 4.0 mm² at 3%', () => {
    expect(selectRecommendedGauge(baseInput).recommendedAreaMm2).toBe(2.5)
    expect(
      selectRecommendedGauge({ ...baseInput, targetLossRatio: 0.03 })
        .recommendedAreaMm2,
    ).toBe(4)
  })

  it('uses DCR override only for its associated area', () => {
    const input: CableInput = {
      ...baseInput,
      dcrOverride: { areaMm2: 2.5, ohmPerKm: 8 },
    }
    const overridden = calculateCableRun(input, 2.5)
    const theoretical = calculateCableRun(input, 4)
    expect(overridden.loopResistanceOhm).toBeCloseTo(0.192, 6)
    expect(overridden.usesDcrOverride).toBe(true)
    expect(theoretical.loopResistanceOhm).toBeCloseTo(0.103446, 6)
    expect(theoretical.usesDcrOverride).toBe(false)
  })

  it('does not mark a larger gauge above the limit as lower loss', () => {
    const selection = selectRecommendedGauge({
      ...baseInput,
      oneWayLengthM: 20,
      continuousPowerW: 100,
      dcrOverride: { areaMm2: 6, ohmPerKm: 20 },
    })
    const gauge4 = selection.results.find((result) => result.areaMm2 === 4)!
    const gauge6 = selection.results.find((result) => result.areaMm2 === 6)!
    expect(selection.recommendedAreaMm2).toBe(4)
    expect(gauge4.lossRatio).toBeCloseTo(0.0431025, 7)
    expect(gauge4.status).toBe('recommended')
    expect(gauge6.lossRatio).toBeCloseTo(0.20, 7)
    expect(gauge6.status).toBe('high-loss')
    expect(getStatusLabel(gauge6.status)).toBe('不建议')
  })

  it('distinguishes a compliant override from a genuinely lower loss', () => {
    const selection = selectRecommendedGauge({
      ...baseInput,
      oneWayLengthM: 20,
      continuousPowerW: 100,
      dcrOverride: { areaMm2: 6, ohmPerKm: 4.8 },
    })
    const gauge6 = selection.results.find((result) => result.areaMm2 === 6)!
    const gauge10 = selection.results.find((result) => result.areaMm2 === 10)!
    expect(selection.recommendedAreaMm2).toBe(4)
    expect(gauge6.lossRatio).toBeCloseTo(0.048, 7)
    expect(getStatusLabel(gauge6.status)).toBe('达到损耗目标')
    expect(getStatusLabel(gauge10.status)).toBe('更低损耗')
  })

  it('returns no recommendation when every candidate misses the target', () => {
    const selection = selectRecommendedGauge(
      { ...baseInput, oneWayLengthM: 100, targetLossRatio: 0.01 },
      [1, 1.5],
    )
    expect(selection.recommendedAreaMm2).toBeNull()
  })

  it('accepts a result exactly on the threshold', () => {
    const threshold = calculateCableRun(baseInput, 2.5).lossRatio
    const selection = selectRecommendedGauge(
      { ...baseInput, targetLossRatio: threshold },
      [1.5, 2.5, 4],
    )
    expect(selection.recommendedAreaMm2).toBe(2.5)
  })

  it('validates non-positive and out-of-range input', () => {
    expect(
      validateCableInput({
        ...baseInput,
        oneWayLengthM: 0,
        loadImpedanceOhm: -1,
        continuousPowerW: 20000,
      }),
    ).toHaveLength(3)
    expect(() => calculateCableRun(baseInput, 0)).toThrow(RangeError)
  })

  it('converts metric areas to nearest AWG', () => {
    expect(areaToApproximateAwg(1.5)).toBe('15')
    expect(areaToApproximateAwg(2.5)).toBe('13')
    expect(areaToApproximateAwg(4)).toBe('11')
    expect(areaToApproximateAwg(6)).toBe('9')
    expect(areaToApproximateAwg(50)).toBe('1/0')
    expect(areaToApproximateAwg(70)).toBe('2/0')
  })

  it('supports the 100 m and 10000 W boundary', () => {
    const input: CableInput = {
      ...baseInput,
      oneWayLengthM: 100,
      continuousPowerW: 10000,
    }
    const selection = selectRecommendedGauge(input)
    const recommended = selection.results.find(
      (result) => result.areaMm2 === selection.recommendedAreaMm2,
    )
    expect(selection.recommendedAreaMm2).toBe(25)
    expect(recommended?.currentA).toBe(50)
    expect(recommended?.lossRatio).toBeCloseTo(0.034482, 6)
  })

  it('formats an export summary with the recommendation and boundary', () => {
    const summary = formatSummary(baseInput, selectRecommendedGauge(baseInput))
    expect(summary).toContain('损耗条件下最小线径：2.5 mm²（约 13 AWG）')
    expect(summary).toContain('线缆损耗比：4.14%')
    expect(summary).toContain('不替代厂商手册、额定电流与温升验证或建筑电气规范')
  })
})
