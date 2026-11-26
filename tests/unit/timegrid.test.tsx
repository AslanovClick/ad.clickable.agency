import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  SCHEDULE_PRESETS,
  TimeGrid,
  countGridHours,
  presetOf,
} from '@/features/adblocks/form/TimeGrid'
import { renderWithProviders } from './helpers/render'

function Harness({ initial, spy }: { initial?: boolean[][]; spy?: (g: boolean[][]) => void }) {
  const [grid, setGrid] = useState(initial ?? SCHEDULE_PRESETS.allTime())
  return (
    <TimeGrid
      value={grid}
      onChange={(g) => {
        setGrid(g)
        spy?.(g)
      }}
    />
  )
}

const cell = (day: string, hour: number) =>
  screen.getByRole('gridcell', {
    name: `${day}, ${String(hour).padStart(2, '0')}:00–${String((hour + 1) % 24).padStart(2, '0')}:00`,
  })

describe('TimeGrid', () => {
  test('drag from an on cell turns cells off', () => {
    const spy = vi.fn()
    renderWithProviders(<Harness spy={spy} />)
    fireEvent.mouseDown(cell('Monday', 0), { button: 0 })
    fireEvent.mouseEnter(cell('Monday', 1))
    fireEvent.mouseEnter(cell('Monday', 2))
    fireEvent.mouseUp(window)
    const grid: boolean[][] = spy.mock.lastCall![0]
    expect(grid[0].slice(0, 3)).toEqual([false, false, false])
    expect(grid[0][3]).toBe(true)
    expect(grid[1][0]).toBe(true)
    expect(cell('Monday', 1)).toHaveAttribute('aria-selected', 'false')
    // after mouseup, entering other cells paints nothing
    fireEvent.mouseEnter(cell('Monday', 5))
    expect(cell('Monday', 5)).toHaveAttribute('aria-selected', 'true')
  })

  test('drag from an off cell turns cells on', () => {
    const spy = vi.fn()
    renderWithProviders(<Harness initial={SCHEDULE_PRESETS.clear()} spy={spy} />)
    fireEvent.mouseDown(cell('Tuesday', 4), { button: 0 })
    fireEvent.mouseEnter(cell('Tuesday', 5))
    fireEvent.mouseUp(window)
    const grid: boolean[][] = spy.mock.lastCall![0]
    expect(grid[1].slice(4, 6)).toEqual([true, true])
    expect(countGridHours(grid)).toBe(2)
  })

  test('business hours preset: Mon..Fri 9..17 on, the rest off, label shows 45', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    renderWithProviders(<Harness spy={spy} />)
    expect(screen.getByTestId('schedule-total')).toHaveTextContent('168 hours per week')
    await user.click(screen.getByRole('button', { name: /Business hours/ }))
    const grid: boolean[][] = spy.mock.lastCall![0]
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        expect(grid[d][h], `day ${d} hour ${h}`).toBe(d < 5 && h >= 9 && h <= 17)
      }
    }
    expect(screen.getByTestId('schedule-total')).toHaveTextContent('45')
    expect(presetOf(grid)).toBe('business')
  })

  test('clear and all-time presets; clicking a day header toggles the row', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    renderWithProviders(<Harness spy={spy} />)
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByTestId('schedule-total')).toHaveTextContent('0 hours per week')
    await user.click(screen.getByRole('button', { name: 'Toggle all hours on Wednesday' }))
    expect(countGridHours(spy.mock.lastCall![0])).toBe(24)
    await user.click(screen.getByRole('button', { name: 'Toggle 03:00 on all days' }))
    expect(countGridHours(spy.mock.lastCall![0])).toBe(24 + 6)
    await user.click(screen.getByRole('button', { name: 'All time' }))
    expect(screen.getByTestId('schedule-total')).toHaveTextContent('168')
  })

  test('keyboard: Space toggles the focused cell', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Harness />)
    act(() => cell('Monday', 0).focus())
    await user.keyboard(' ')
    expect(cell('Monday', 0)).toHaveAttribute('aria-selected', 'false')
    await user.keyboard('{ArrowRight} ')
    expect(cell('Monday', 1)).toHaveAttribute('aria-selected', 'false')
  })

  test('preset helpers', () => {
    expect(countGridHours(SCHEDULE_PRESETS.weekdays())).toBe(120)
    expect(countGridHours(SCHEDULE_PRESETS.business())).toBe(45)
    expect(presetOf(SCHEDULE_PRESETS.allTime())).toBe('allTime')
    const custom = SCHEDULE_PRESETS.allTime()
    custom[3][3] = false
    expect(presetOf(custom)).toBeNull()
  })
})
