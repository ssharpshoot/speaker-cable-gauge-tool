import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

describe('App', () => {
  it('shows the correct default recommendation', () => {
    render(<App />)
    expect(
      screen.getByText('2.5 mm²', { selector: '.recommendation-block strong' }),
    ).toBeInTheDocument()
    expect(screen.getByText('上限 ≤ 5%')).toBeInTheDocument()
  })

  it('updates the recommendation when the loss target changes', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /3%/ }))
    expect(
      screen.getByText('4.0 mm²', { selector: '.recommendation-block strong' }),
    ).toBeInTheDocument()
    expect(screen.getByText('上限 ≤ 3%')).toBeInTheDocument()
  })

  it('reveals professional inputs and can reset to defaults', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('tab', { name: '专业参数' }))
    expect(screen.getByText('实际线材参数')).toBeInTheDocument()
    await user.click(screen.getByLabelText('使用厂商单导体 DCR'))
    expect(screen.getByText('单导体 DCR')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重置' }))
    expect(screen.queryByText('实际线材参数')).not.toBeInTheDocument()
    expect(
      screen.getByText('2.5 mm²', { selector: '.recommendation-block strong' }),
    ).toBeInTheDocument()
  })

  it('shows validation feedback for an invalid number', async () => {
    const user = userEvent.setup()
    render(<App />)
    const lengthInput = screen.getByLabelText('单程长度')
    await user.clear(lengthInput)
    await user.type(lengthInput, '0')
    expect(screen.getByRole('alert')).toHaveTextContent('单程长度需在 0.1–100 范围内')
    expect(screen.getByText('请先修正输入参数')).toBeInTheDocument()
  })

  it('shows expanded gauge choices and removes the formula disclosure', () => {
    render(<App />)
    expect(screen.getByText('0.75 mm²')).toBeInTheDocument()
    expect(screen.getByText('70 mm²')).toBeInTheDocument()
    expect(screen.queryByText('查看公式、假设与 AWG 换算')).not.toBeInTheDocument()
  })

  it('collapses parameters into a summary and expands them again', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /收起/ }))
    expect(screen.getByText('12 m · 4 Ω · 300 W · 5% · 铜')).toBeInTheDocument()
    expect(screen.queryByLabelText('单程长度')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /展开参数/ }))
    expect(screen.getByLabelText('单程长度')).toBeInTheDocument()
  })

  it('uses plain-language selection labels and removes the decorative length scale', () => {
    render(<App />)
    expect(screen.getByText('推荐线径', { selector: '.status-label' })).toBeInTheDocument()
    expect(screen.getAllByText('不建议', { selector: '.status-label' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('更低损耗', { selector: '.status-label' }).length).toBeGreaterThan(0)
    expect(document.querySelector('.cable-run-scale')).not.toBeInTheDocument()
  })

  it('opens the export menu and triggers browser printing', async () => {
    const user = userEvent.setup()
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    render(<App />)
    await user.click(screen.getByText('导出摘要', { exact: true }))
    await user.click(screen.getByRole('button', { name: '打印 / 保存 PDF' }))
    expect(printSpy).toHaveBeenCalledOnce()
    printSpy.mockRestore()
  })
})
