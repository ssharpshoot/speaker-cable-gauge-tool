import { useEffect, useMemo, useRef, useState } from 'react'
import { ComparisonTable } from './components/ComparisonTable'
import { Explanation } from './components/Explanation'
import { Icon } from './components/Icon'
import { InputPanel, type AppMode } from './components/InputPanel'
import { ResultHeader } from './components/ResultHeader'
import {
  formatSummary,
  selectRecommendedGauge,
  validateCableInput,
  type CableInput,
} from './domain/cable'

const DEFAULT_INPUT: CableInput = {
  oneWayLengthM: 12,
  loadImpedanceOhm: 4,
  continuousPowerW: 300,
  targetLossRatio: 0.05,
  dcrOverride: null,
  ratedCurrentA: null,
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  textarea.remove()
  if (!copied) throw new Error('浏览器未允许复制')
}

function App() {
  const [mode, setMode] = useState<AppMode>('quick')
  const [input, setInput] = useState<CableInput>(DEFAULT_INPUT)
  const [parametersCollapsed, setParametersCollapsed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const exportMenuRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 2400)
    return () => window.clearTimeout(timer)
  }, [notice])

  const issues = useMemo(() => validateCableInput(input), [input])
  const selection = useMemo(
    () => (issues.length === 0 ? selectRecommendedGauge(input) : null),
    [input, issues.length],
  )
  const recommended =
    selection?.results.find(
      (result) => result.areaMm2 === selection.recommendedAreaMm2,
    ) ?? null

  const updateInput = (patch: Partial<CableInput>) => {
    setInput((current) => ({ ...current, ...patch }))
    setNotice(null)
  }

  const reset = () => {
    setInput(DEFAULT_INPUT)
    setMode('quick')
    setParametersCollapsed(false)
    setNotice('已恢复默认参数')
  }

  const handleCopy = async () => {
    if (!selection) return
    try {
      await copyText(formatSummary(input, selection))
      setNotice('摘要已复制')
    } catch {
      setNotice('复制失败，请检查浏览器剪贴板权限')
    }
    exportMenuRef.current?.removeAttribute('open')
  }

  const handlePrint = () => {
    exportMenuRef.current?.removeAttribute('open')
    window.print()
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup">
          <Icon name="cable" />
          <h1>音箱线径选择工具</h1>
        </div>
        <div className="header-actions">
          <button type="button" className="secondary-action" onClick={reset}>
            <Icon name="reset" />
            重置
          </button>
          <details className="export-menu" ref={exportMenuRef}>
            <summary>
              <Icon name="download" />
              导出摘要
            </summary>
            <div className="export-options">
              <button type="button" onClick={handleCopy} disabled={!selection}>
                <Icon name="copy" />
                复制文字摘要
              </button>
              <button type="button" onClick={handlePrint} disabled={!selection}>
                <Icon name="print" />
                打印 / 保存 PDF
              </button>
            </div>
          </details>
        </div>
      </header>

      <main className={`workspace${parametersCollapsed ? ' parameters-collapsed' : ''}`}>
        <InputPanel
          mode={mode}
          input={input}
          issues={issues.map((issue) => issue.message)}
          collapsed={parametersCollapsed}
          onModeChange={setMode}
          onChange={updateInput}
          onCollapsedChange={setParametersCollapsed}
        />

        <div className="result-workspace">
          {selection ? (
            <>
              <ResultHeader input={input} result={recommended} />
              <ComparisonTable results={selection.results} />
              <Explanation />
            </>
          ) : (
            <section className="invalid-state" role="status">
              <strong>请先修正输入参数</strong>
              <p>结果会在参数恢复有效后自动更新。</p>
            </section>
          )}
        </div>
      </main>
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
    </div>
  )
}

export default App
