import { formatAreaMm2, type CableInput, type CableSizeResult } from '../domain/cable'

interface ResultHeaderProps {
  input: CableInput
  result: CableSizeResult | null
}

export function ResultHeader({ input, result }: ResultHeaderProps) {
  if (!result) {
    return (
      <section className="result-header result-empty" aria-live="polite">
        <div>
          <span className="result-label">当前结论</span>
          <strong>没有内置线径达到目标</strong>
          <p>请缩短线路，或核对更大线径与端子兼容性。</p>
        </div>
      </section>
    )
  }

  const currentCheck =
    input.ratedCurrentA == null
      ? '需核对线材与端子额定电流'
      : result.currentA <= input.ratedCurrentA
        ? `未超过已填 ${input.ratedCurrentA.toFixed(1)} A`
        : `超过已填 ${input.ratedCurrentA.toFixed(1)} A`

  return (
    <section className="result-header" aria-live="polite">
      <div className="recommendation-block">
        <span className="result-label">损耗条件下推荐</span>
        <strong>{formatAreaMm2(result.areaMm2)} mm²</strong>
        <span>约 {result.approximateAwg} AWG</span>
      </div>
      <dl className="result-metrics">
        <div>
          <dt>回路电阻</dt>
          <dd>{result.loopResistanceOhm.toFixed(3)} Ω</dd>
        </div>
        <div>
          <dt>线缆损耗比</dt>
          <dd>{(result.lossRatio * 100).toFixed(2)}%</dd>
          <small>上限 ≤ {(input.targetLossRatio * 100).toFixed(0)}%</small>
        </div>
        <div>
          <dt>线缆耗散</dt>
          <dd>约 {result.cablePowerLossW.toFixed(1)} W</dd>
        </div>
        <div className={input.ratedCurrentA == null || result.currentA > input.ratedCurrentA ? 'metric-warning' : ''}>
          <dt>估算电流</dt>
          <dd>{result.currentA.toFixed(1)} A</dd>
          <small>{currentCheck}</small>
        </div>
      </dl>
    </section>
  )
}
