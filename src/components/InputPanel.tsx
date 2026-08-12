import {
  COPPER_RESISTIVITY_20C,
  DEFAULT_CANDIDATE_AREAS,
  formatAreaMm2,
  type CableInput,
} from '../domain/cable'
import { Icon } from './Icon'

export type AppMode = 'quick' | 'expert'

interface ParameterControlProps {
  id: string
  label: string
  value: number
  unit: string
  min: number
  max: number
  sliderMax: number
  step: number
  onChange: (value: number) => void
  hint?: string
}

function ParameterControl({
  id,
  label,
  value,
  unit,
  min,
  max,
  sliderMax,
  step,
  onChange,
  hint,
}: ParameterControlProps) {
  return (
    <div className="parameter-control">
      <div className="parameter-heading">
        <label htmlFor={`${id}-number`}>{label}</label>
        <div className="number-field">
          <input
            id={`${id}-number`}
            type="number"
            min={min}
            max={max}
            step={step}
            value={Number.isFinite(value) ? value : ''}
            onChange={(event) => onChange(event.target.valueAsNumber)}
          />
          <span>{unit}</span>
        </div>
      </div>
      <input
        id={`${id}-range`}
        className="range-input"
        type="range"
        aria-label={`${label}滑块`}
        min={min}
        max={sliderMax}
        step={step}
        value={Math.min(Math.max(value || min, min), sliderMax)}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      {hint && <p className="control-hint">{hint}</p>}
    </div>
  )
}

interface InputPanelProps {
  mode: AppMode
  input: CableInput
  issues: string[]
  collapsed: boolean
  onModeChange: (mode: AppMode) => void
  onChange: (patch: Partial<CableInput>) => void
  onCollapsedChange: (collapsed: boolean) => void
}

const lossTargets = [
  { value: 0.03, label: '3%', caption: '低损耗' },
  { value: 0.05, label: '5%', caption: '平衡' },
  { value: 0.1, label: '10%', caption: '宽松' },
]

export function InputPanel({
  mode,
  input,
  issues,
  collapsed,
  onModeChange,
  onChange,
  onCollapsedChange,
}: InputPanelProps) {
  const overrideEnabled = Boolean(input.dcrOverride)
  const summary = `${input.oneWayLengthM} m · ${input.loadImpedanceOhm} Ω · ${input.continuousPowerW} W · ${(input.targetLossRatio * 100).toFixed(0)}% · 铜`

  if (collapsed) {
    return (
      <aside className="input-panel collapsed" aria-label="计算参数（已收起）">
        <button
          type="button"
          className="panel-summary"
          aria-expanded="false"
          onClick={() => onCollapsedChange(false)}
        >
          <span className="panel-summary-action">
            <Icon name="chevron" />
            展开参数
          </span>
          <span className="panel-summary-values">{summary}</span>
        </button>
      </aside>
    )
  }

  return (
    <aside className="input-panel" aria-label="计算参数">
      <div className="panel-toolbar">
        <div className="mode-switch" role="tablist" aria-label="参数模式">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'quick'}
            className={mode === 'quick' ? 'active' : ''}
            onClick={() => onModeChange('quick')}
          >
            快速选择
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'expert'}
            className={mode === 'expert' ? 'active' : ''}
            onClick={() => onModeChange('expert')}
          >
            专业参数
          </button>
        </div>
        <button
          type="button"
          className="panel-collapse-button"
          aria-expanded="true"
          onClick={() => onCollapsedChange(true)}
        >
          收起
          <Icon name="chevron" />
        </button>
      </div>

      <div className="parameter-stack">
        <ParameterControl
          id="length"
          label="单程长度"
          value={input.oneWayLengthM}
          unit="m"
          min={0.1}
          max={100}
          sliderMax={100}
          step={0.1}
          onChange={(value) => onChange({ oneWayLengthM: value })}
        />
        <ParameterControl
          id="impedance"
          label="音箱最低阻抗"
          value={input.loadImpedanceOhm}
          unit="Ω"
          min={1}
          max={32}
          sliderMax={16}
          step={0.1}
          onChange={(value) => onChange({ loadImpedanceOhm: value })}
          hint="没有最低阻抗数据时，再使用标称阻抗。"
        />
        <ParameterControl
          id="power"
          label="目标连续功率"
          value={input.continuousPowerW}
          unit="W"
          min={1}
          max={10000}
          sliderMax={10000}
          step={1}
          onChange={(value) => onChange({ continuousPowerW: value })}
          hint="用于估算电流和线缆发热。"
        />

        <p className="material-note">默认：铜导体 · 20°C</p>

        <fieldset className="loss-targets">
          <legend>允许损耗上限</legend>
          <div className="target-options">
            {lossTargets.map((target) => (
              <button
                key={target.value}
                type="button"
                className={input.targetLossRatio === target.value ? 'active' : ''}
                aria-pressed={input.targetLossRatio === target.value}
                onClick={() => onChange({ targetLossRatio: target.value })}
              >
                <strong>{target.label}</strong>
                <span>{target.caption}</span>
              </button>
            ))}
          </div>
          <p className="control-hint">
            损耗上限越低，推荐线径越粗。
          </p>
        </fieldset>
      </div>

      {mode === 'expert' && (
        <section className="expert-inputs" aria-label="专业参数输入">
          <div className="expert-section-title">实际线材参数</div>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={overrideEnabled}
              onChange={(event) =>
                onChange({
                  dcrOverride: event.target.checked
                    ? {
                        areaMm2: 2.5,
                        ohmPerKm: Number(
                          ((COPPER_RESISTIVITY_20C * 1000) / 2.5).toFixed(4),
                        ),
                      }
                    : null,
                })
              }
            />
            使用厂商单导体 DCR
          </label>
          {input.dcrOverride && (
            <div className="expert-field-grid">
              <label>
                对应线径
                <select
                  value={input.dcrOverride.areaMm2}
                  onChange={(event) =>
                    onChange({
                      dcrOverride: {
                        ...input.dcrOverride!,
                        areaMm2: Number(event.target.value),
                      },
                    })
                  }
                >
                  {DEFAULT_CANDIDATE_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {formatAreaMm2(area)} mm²
                    </option>
                  ))}
                </select>
              </label>
              <label>
                单导体 DCR
                <span className="inline-unit-field">
                  <input
                    type="number"
                    min="0.1"
                    max="100"
                    step="0.0001"
                    value={input.dcrOverride.ohmPerKm}
                    onChange={(event) =>
                      onChange({
                        dcrOverride: {
                          ...input.dcrOverride!,
                          ohmPerKm: event.target.valueAsNumber,
                        },
                      })
                    }
                  />
                  <span>Ω/km</span>
                </span>
              </label>
            </div>
          )}
          <label className="expert-current-field">
            线材 / 连接器额定电流（可选）
            <span className="inline-unit-field">
              <input
                type="number"
                min="0.1"
                max="500"
                step="0.1"
                placeholder="未提供"
                value={input.ratedCurrentA ?? ''}
                onChange={(event) =>
                  onChange({
                    ratedCurrentA:
                      event.target.value === '' ? null : event.target.valueAsNumber,
                  })
                }
              />
              <span>A</span>
            </span>
          </label>
        </section>
      )}

      {issues.length > 0 && (
        <div className="validation-box" role="alert">
          {issues.map((issue) => (
            <p key={issue}>{issue}</p>
          ))}
        </div>
      )}

      <div className="input-footnote">
        <p>默认按铜导体估算；实际线材、端子、敷设与厂商要求优先。</p>
      </div>
    </aside>
  )
}
