import {
  getStatusLabel,
  formatAreaMm2,
  type CableSizeResult,
} from '../domain/cable'

interface ComparisonTableProps {
  results: CableSizeResult[]
}

export function ComparisonTable({ results }: ComparisonTableProps) {
  return (
    <section className="comparison-section" aria-labelledby="comparison-title">
      <h2 id="comparison-title">常用线径对比</h2>
      <p className="comparison-note">
        推荐线径是满足当前损耗上限的最小规格；每行按实际计算的损耗比判断。
      </p>
      <div className="table-frame" aria-label="线径对比表">
        <table>
          <thead>
            <tr>
              <th scope="col">线径</th>
              <th scope="col">AWG 约值</th>
              <th scope="col">回路电阻</th>
              <th scope="col">损耗比</th>
              <th scope="col">线缆耗散</th>
              <th scope="col">选择建议</th>
            </tr>
          </thead>
          <tbody>
            {results.map((result) => (
              <tr key={result.areaMm2} className={`status-${result.status}`}>
                <th scope="row">
                  {formatAreaMm2(result.areaMm2)} mm²
                  {result.usesDcrOverride && <small>厂商 DCR</small>}
                </th>
                <td data-label="AWG">{result.approximateAwg} AWG</td>
                <td data-label="回路电阻">{result.loopResistanceOhm.toFixed(3)} Ω</td>
                <td data-label="损耗">{(result.lossRatio * 100).toFixed(2)}%</td>
                <td data-label="耗散">{result.cablePowerLossW.toFixed(1)} W</td>
                <td data-label="建议">
                  <span className="status-label">{getStatusLabel(result.status)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
