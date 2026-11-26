import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  DataTable,
  DateRangePicker,
  Modal,
  MultiSelect,
  TreeChecklist,
  type DataTableColumn,
  type DateRangeValue,
  type TreeNode,
} from '@/components/ui'
import { COUNTRIES } from '@/lib/data/reference'
import { renderWithProviders } from './helpers/render'

// ---------- MultiSelect ----------

const COUNTRY_OPTIONS = COUNTRIES.map((c) => ({ value: c.code, label: c.title }))

function MultiHarness({ onChange }: { onChange?: (v: string[]) => void }) {
  const [value, setValue] = useState<string[]>([])
  return (
    <MultiSelect
      aria-label="Countries"
      options={COUNTRY_OPTIONS}
      value={value}
      onChange={(v) => {
        setValue(v)
        onChange?.(v)
      }}
    />
  )
}

describe('MultiSelect', () => {
  test('typing "ger" filters to Germany, Enter adds a chip, Backspace on empty search removes it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderWithProviders(<MultiHarness onChange={onChange} />)
    const input = screen.getByRole('combobox')
    await user.click(input)
    await user.type(input, 'ger')

    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(1)
    expect(options[0]).toHaveTextContent('Germany')

    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(['DE'])
    expect(screen.getByRole('button', { name: 'Remove Germany' })).toBeInTheDocument()

    // search was cleared by the selection; Backspace now removes the last chip
    expect(input).toHaveValue('')
    await user.keyboard('{Backspace}')
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.queryByRole('button', { name: 'Remove Germany' })).not.toBeInTheDocument()
  })

  test('option click works with the mouse and shows no results for a miss', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MultiHarness />)
    const input = screen.getByRole('combobox')
    await user.click(input)
    await user.type(input, 'zzzz')
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.getByText('No results')).toBeInTheDocument()
    await user.clear(input)
    await user.type(input, 'ger')
    await user.click(screen.getByRole('option', { name: /Germany/ }))
    expect(screen.getByRole('button', { name: 'Remove Germany' })).toBeInTheDocument()
  })
})

// ---------- TreeChecklist ----------

const CIS = COUNTRIES.filter((c) => c.region === 'CIS')
const TREE: TreeNode[] = [
  { id: 'CIS', label: 'CIS', children: CIS.map((c) => ({ id: c.code, label: c.title })) },
  {
    id: 'Europe',
    label: 'Europe',
    children: COUNTRIES.filter((c) => c.region === 'Europe')
      .slice(0, 3)
      .map((c) => ({ id: c.code, label: c.title })),
  },
]

function TreeHarness({ spy }: { spy?: (v: string[]) => void }) {
  const [value, setValue] = useState<string[]>([])
  return (
    <TreeChecklist
      tree={TREE}
      value={value}
      onChange={(v) => {
        setValue(v)
        spy?.(v)
      }}
    />
  )
}

describe('TreeChecklist', () => {
  test('clicking CIS checks all 9 countries; unchecking one makes CIS indeterminate', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    renderWithProviders(<TreeHarness spy={spy} />)
    const parent = screen.getByRole('checkbox', { name: 'CIS' })
    await user.click(parent)
    expect(spy).toHaveBeenLastCalledWith(expect.arrayContaining(CIS.map((c) => c.code)))
    expect(spy.mock.lastCall![0]).toHaveLength(9)
    expect(parent).toBeChecked()

    await user.click(screen.getByRole('checkbox', { name: CIS[0].title }))
    expect(spy.mock.lastCall![0]).toHaveLength(8)
    expect(parent).not.toBeChecked()
    expect((parent as HTMLInputElement).indeterminate).toBe(true)
  })

  test('toolbar: select all and clear', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    renderWithProviders(<TreeHarness spy={spy} />)
    await user.click(screen.getByRole('button', { name: 'Select all' }))
    expect(spy.mock.lastCall![0]).toHaveLength(12)
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(spy.mock.lastCall![0]).toEqual([])
  })
})

// ---------- DateRangePicker ----------

describe('DateRangePicker', () => {
  test('preset "Last 30 days" applies immediately', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const today = new Date('2026-11-26T12:00:00')
    function Harness() {
      const [v, setV] = useState<DateRangeValue>({ from: '2026-11-26', to: '2026-11-26', preset: 'today' })
      return (
        <DateRangePicker
          value={v}
          today={today}
          aria-label="Period"
          onChange={(x) => {
            setV(x)
            onChange(x)
          }}
        />
      )
    }
    renderWithProviders(<Harness />)
    await user.click(screen.getByRole('button', { name: /Period/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Last 30 days' }))
    expect(onChange).toHaveBeenCalledWith({ from: '2026-10-28', to: '2026-11-26', preset: 'last30' })
  })

  test('custom range: two day clicks then Apply', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const today = new Date('2026-11-26T12:00:00')
    renderWithProviders(
      <DateRangePicker
        value={{ from: '2026-11-26', to: '2026-11-26', preset: 'today' }}
        today={today}
        aria-label="Period"
        onChange={onChange}
      />,
    )
    await user.click(screen.getByRole('button', { name: /Period/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /November 10, 2026/ }))
    await user.click(within(dialog).getByRole('button', { name: /November 12, 2026/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenCalledWith({ from: '2026-11-10', to: '2026-11-12', preset: 'custom' })
  })
})

// ---------- DataTable ----------

interface Row {
  id: number
  name: string
}
const COLUMNS: DataTableColumn<Row>[] = [
  { key: 'id', header: 'ID', render: (r) => r.id },
  { key: 'name', header: 'Name', sortable: true, render: (r) => r.name },
]
const ROWS: Row[] = [
  { id: 1, name: 'Charlie' },
  { id: 2, name: 'Alice' },
  { id: 3, name: 'Bob' },
]
const names = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[1].textContent)

describe('DataTable', () => {
  test('clicking a sortable header sorts ascending, then descending', async () => {
    const user = userEvent.setup()
    renderWithProviders(<DataTable columns={COLUMNS} rows={ROWS} empty="Nothing here" />)
    expect(names()).toEqual(['Charlie', 'Alice', 'Bob'])
    const header = screen.getByRole('button', { name: /Name/ })
    await user.click(header)
    expect(names()).toEqual(['Alice', 'Bob', 'Charlie'])
    await user.click(header)
    expect(names()).toEqual(['Charlie', 'Bob', 'Alice'])
  })

  test('renders the empty node when rows is []', () => {
    renderWithProviders(<DataTable columns={COLUMNS} rows={[]} empty={<span>Nothing here</span>} />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })

  test('paginates beyond 10 rows', async () => {
    const user = userEvent.setup()
    const many = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }))
    renderWithProviders(<DataTable columns={COLUMNS} rows={many} empty="x" />)
    expect(screen.getAllByRole('row')).toHaveLength(11)
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText('Row 11')).toBeInTheDocument()
  })
})

// ---------- Modal ----------

describe('Modal', () => {
  test('Esc calls onClose', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithProviders(
      <Modal open onClose={onClose} title="Hello">
        body
      </Modal>,
    )
    expect(await screen.findByRole('dialog', { name: 'Hello' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('onBeforeClose returning false prevents onClose', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const before = vi.fn(() => false)
    renderWithProviders(
      <Modal open onClose={onClose} onBeforeClose={before} title="Hello">
        body
      </Modal>,
    )
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    expect(before).toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).not.toHaveBeenCalled()
  })

  test('close button calls onClose when allowed', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithProviders(
      <Modal open onClose={onClose} title="Hello">
        body
      </Modal>,
    )
    await user.click(await screen.findByRole('button', { name: 'Close' }))
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })
})
