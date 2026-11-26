import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AdBlockAddPage, AdBlockEditPage } from '@/features/adblocks/form/AdBlockForm'
import {
  blockToDraft,
  defaultDraft,
  draftToInput,
  validateDraft,
  validatePrice,
} from '@/features/adblocks/form/useAdBlockDraft'
import { useDemo } from '@/lib/data/store'
import { msg, renderWithProviders } from './helpers/render'
import { nav, resetNav, setNav } from './helpers/nav'
import { resetStore } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)

beforeEach(async () => {
  resetNav()
  await resetStore()
})

const input = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!
const select = (name: string) => document.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!
const saveButton = () => screen.getByRole('button', { name: 'Save' })

async function formReady(format: 'clickunder' | 'mobile-banner' | 'video' | 'brand-logo' = 'clickunder') {
  renderWithProviders(<AdBlockAddPage format={format} />)
  await screen.findByRole('form', { name: 'New ad block' })
}

describe('add form (Task 12)', () => {
  test('Save on an empty form shows errors on Title, Campaign, Click URL and Price', async () => {
    const user = userEvent.setup()
    await formReady()
    await user.click(saveButton())
    const required = msg('validation.required')
    const invalid = Array.from(document.querySelectorAll('[aria-invalid="true"]'))
    expect(invalid.map((el) => (el as HTMLElement).getAttribute('name'))).toEqual(
      expect.arrayContaining(['title', 'campaign', 'price']),
    )
    expect(screen.getAllByText(required).length).toBeGreaterThanOrEqual(4)
    expect(screen.getByText('2 sections need attention')).toBeInTheDocument()
    expect(useDemo.getState().adBlocks).toHaveLength(20)
    expect(nav.push).not.toHaveBeenCalled()
  })

  test('Browse, click "CIS": Summary shows "9 countries"', async () => {
    const user = userEvent.setup()
    await formReady()
    expect(screen.getAllByText('All countries').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Browse' }))
    const dialog = await screen.findByRole('dialog', { name: 'Countries by region' })
    await user.click(within(dialog).getByRole('checkbox', { name: 'CIS' }))
    expect(screen.getByText('9 countries')).toBeInTheDocument()
    expect(within(dialog).getByText('9 selected')).toBeInTheDocument()
  })

  test('clickunder limit tabs are Clicks and Budget, without Shows', async () => {
    await formReady('clickunder')
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent)
    expect(tabs).toContain('Clicks')
    expect(tabs).toContain('Budget')
    expect(tabs).not.toContain('Shows')
  })

  test('other formats have the Shows tab', async () => {
    await formReady('mobile-banner')
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toContain('Shows')
  })

  test('clickunder Work type offers "CPC (1000)" and "CPA"', async () => {
    await formReady('clickunder')
    const options = Array.from(select('workType').options).map((o) => o.textContent)
    expect(options).toEqual(['CPC (1000)', 'CPA'])
  })

  test('?campaign=2 prefills Campaign', async () => {
    setNav('/en/advertiser/clickunder/add/', '?campaign=2')
    await formReady()
    expect(select('campaign').value).toBe('2')
  })

  test('a ?campaign= that does not exist leaves Campaign empty', async () => {
    setNav('/en/advertiser/clickunder/add/', '?campaign=999')
    await formReady()
    expect(select('campaign').value).toBe('')
  })

  test('Cancel on a pristine form goes straight to the list; a dirty form asks first', async () => {
    const user = userEvent.setup()
    await formReady()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(nav.push).toHaveBeenCalledWith('/advertiser/clickunder/list/')
    nav.push.mockClear()

    await user.type(input('title'), 'dirty')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    const dialog = await screen.findByRole('dialog', { name: 'Discard changes?' })
    expect(nav.push).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Discard' }))
    expect(nav.push).toHaveBeenCalledWith('/advertiser/clickunder/list/')
  })

  test('a valid clickunder form saves a block in REVIEW and goes to the list', async () => {
    const user = userEvent.setup()
    await formReady()
    await user.type(input('title'), 'My clickunder')
    await user.selectOptions(select('campaign'), '1')
    await user.click(screen.getByRole('textbox', { name: /Click URL/ }))
    await user.paste('https://site.com/?cid={click_id}')
    await user.type(input('price'), '25')
    await user.click(saveButton())
    const created = useDemo.getState().adBlocks.find((b) => b.title === 'My clickunder')!
    expect(created).toMatchObject({ format: 'clickunder', campaignId: 1, price: 25, status: 'REVIEW' })
    expect(created.id).toBeGreaterThanOrEqual(1000)
    expect(nav.push).toHaveBeenCalledWith('/advertiser/clickunder/list/')
    expect(await screen.findByText('Sent to review')).toBeInTheDocument()
  })

  test('review focus 4: price "1,5" in uk is saved as 1.5', async () => {
    const user = userEvent.setup()
    renderWithProviders(<AdBlockAddPage format="clickunder" />, { locale: 'uk' })
    await screen.findByRole('form', { name: msg('adblocks.addTitle', 'uk') })
    await user.type(input('title'), 'Блок UK')
    await user.selectOptions(select('campaign'), '1')
    await user.type(screen.getByRole('textbox', { name: new RegExp(msg('form.clickUrl', 'uk')) }), 'https://site.com/')
    await user.type(input('price'), '1,5')
    await user.click(screen.getByRole('button', { name: msg('form.save', 'uk') }))
    const created = useDemo.getState().adBlocks.find((b) => b.title === 'Блок UK')!
    expect(created.price).toBe(1.5)
  })

  test('review focus 4: a negative or non-numeric price is rejected, a negative limit too', async () => {
    const user = userEvent.setup()
    await formReady()
    await user.type(input('title'), 'Bad numbers')
    await user.selectOptions(select('campaign'), '1')
    await user.type(screen.getByRole('textbox', { name: /Click URL/ }), 'https://site.com/')
    await user.type(input('price'), '-3')
    await user.click(saveButton())
    expect(useDemo.getState().adBlocks.some((b) => b.title === 'Bad numbers')).toBe(false)
    expect(input('price')).toHaveAttribute('aria-invalid', 'true')

    await user.clear(input('price'))
    await user.type(input('price'), 'abc')
    await user.click(saveButton())
    expect(screen.getByText(msg('validation.number'))).toBeInTheDocument()

    await user.clear(input('price'))
    await user.type(input('price'), '10')
    const daily = input('dailyClicks')
    await user.clear(daily)
    await user.type(daily, '-1')
    await user.click(saveButton())
    expect(useDemo.getState().adBlocks.some((b) => b.title === 'Bad numbers')).toBe(false)
    expect(daily).toHaveAttribute('aria-invalid', 'true')

    // an empty limit counts as 0 (no limit)
    await user.clear(daily)
    await user.click(saveButton())
    await waitFor(() => expect(useDemo.getState().adBlocks.some((b) => b.title === 'Bad numbers')).toBe(true))
    expect(useDemo.getState().adBlocks.find((b) => b.title === 'Bad numbers')?.limits.dailyClicks).toBe(0)
  })

  test('finish before start shows the dateOrder error and blocks saving', async () => {
    const user = userEvent.setup()
    await formReady()
    await user.type(input('title'), 'Dated')
    await user.selectOptions(select('campaign'), '1')
    await user.type(screen.getByRole('textbox', { name: /Click URL/ }), 'https://site.com/')
    await user.type(input('price'), '10')
    fireEvent.change(input('startAt'), { target: { value: '2026-12-01T10:00' } })
    fireEvent.change(input('finishAt'), { target: { value: '2026-11-01T10:00' } })
    expect(screen.getByText(msg('validation.dateOrder'))).toBeInTheDocument()
    await user.click(saveButton())
    expect(useDemo.getState().adBlocks.some((b) => b.title === 'Dated')).toBe(false)
  })
})

describe('edit form (Task 12, review focus 1)', () => {
  test('edit?id=999 shows adblocks.notFound with a link to the list', async () => {
    setNav('/en/advertiser/clickunder/edit/', '?id=999')
    renderWithProviders(<AdBlockEditPage format="clickunder" />)
    expect(await screen.findByText(msg('adblocks.notFound'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute(
      'href',
      '/advertiser/clickunder/list/',
    )
  })

  test('a bad id, a deleted id and a block of another format are all not found', async () => {
    const mobile = useDemo.getState().adBlocks.find((b) => b.format === 'mobile-banner')!
    for (const search of ['?id=abc', '', `?id=${mobile.id}`]) {
      setNav('/en/advertiser/clickunder/edit/', search)
      const { unmount } = renderWithProviders(<AdBlockEditPage format="clickunder" />)
      expect(await screen.findByText(msg('adblocks.notFound'))).toBeInTheDocument()
      unmount()
    }
    const victim = useDemo.getState().adBlocks.find((b) => b.format === 'clickunder')!
    useDemo.getState().deleteAdBlock(victim.id)
    setNav('/en/advertiser/clickunder/edit/', `?id=${victim.id}`)
    renderWithProviders(<AdBlockEditPage format="clickunder" />)
    expect(await screen.findByText(msg('adblocks.notFound'))).toBeInTheDocument()
  })

  test('editing an ACTIVE block keeps its status', async () => {
    const user = userEvent.setup()
    const b = useDemo.getState().adBlocks.find((x) => x.format === 'clickunder' && x.status === 'ACTIVE')!
    setNav('/en/advertiser/clickunder/edit/', `?id=${b.id}`)
    renderWithProviders(<AdBlockEditPage format="clickunder" />)
    const title = await waitFor(() => {
      const el = input('title')
      expect(el).toHaveValue(b.title)
      return el
    })
    await user.clear(title)
    await user.type(title, 'Edited title')
    await user.click(saveButton())
    const after = useDemo.getState().adBlocks.find((x) => x.id === b.id)!
    expect(after.title).toBe('Edited title')
    expect(after.status).toBe('ACTIVE')
    expect(await screen.findByText('Changes saved')).toBeInTheDocument()
  })

  test('saving a REJECT block sends it to review again', async () => {
    const user = userEvent.setup()
    const b = useDemo.getState().adBlocks.find((x) => x.status === 'REJECT')!
    setNav(`/en/advertiser/${b.format}/edit/`, `?id=${b.id}`)
    renderWithProviders(<AdBlockEditPage format={b.format} />)
    expect(await screen.findByText('Rejected by moderation')).toBeInTheDocument()
    await user.click(saveButton())
    expect(useDemo.getState().adBlocks.find((x) => x.id === b.id)?.status).toBe('REVIEW')
  })

  test('the reject reason of a seed block is translated in uk', async () => {
    const b = useDemo.getState().adBlocks.find((x) => x.id === 20)!
    expect(b.status).toBe('REJECT')
    setNav(`/uk/advertiser/${b.format}/edit/`, `?id=${b.id}`)
    renderWithProviders(<AdBlockEditPage format={b.format} />, { locale: 'uk' })
    expect(
      await screen.findByText(/Відео логотипа перевищує допустиму тривалість у 5 секунд\./),
    ).toBeInTheDocument()
    expect(screen.queryByText(new RegExp(b.rejectReason!))).not.toBeInTheDocument()
  })

  test('an ARCHIVE block opens read-only without a Save button', async () => {
    const b = useDemo.getState().adBlocks.find((x) => x.status === 'ARCHIVE')!
    setNav(`/en/advertiser/${b.format}/edit/`, `?id=${b.id}`)
    renderWithProviders(<AdBlockEditPage format={b.format} />)
    expect(await screen.findByText('This ad block is archived')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
    expect(input('title')).toBeDisabled()
  })
})

describe('draft helpers', () => {
  test('defaultDraft per format', () => {
    const d = defaultDraft('clickunder', 2)
    expect(d.campaignId).toBe(2)
    expect(d.workType).toBe('CPC_1000')
    expect(d.targeting.devices).toHaveLength(6)
    expect(defaultDraft('brand-logo').targeting.devices).toContain('CLOCK')
    expect(defaultDraft('mobile-banner').targeting.devices).toEqual(['TABLET', 'PHONE'])
  })

  test('validatePrice', () => {
    expect(validatePrice('')).toBe('required')
    expect(validatePrice('abc')).toBe('number')
    expect(validatePrice('0')).toBe('min')
    expect(validatePrice('-1')).toBe('min')
    expect(validatePrice('1,5')).toBeNull()
  })

  test('validateDraft flags the four required fields and an empty device list', () => {
    const campaigns = useDemo.getState().campaigns
    const errors = validateDraft('clickunder', { ...defaultDraft('clickunder'), targeting: { ...defaultDraft('clickunder').targeting, devices: [] } }, campaigns)
    expect(Object.keys(errors)).toEqual(expect.arrayContaining(['title', 'campaignId', 'clickUrl', 'price', 'devices']))
  })

  test('draftToInput trims, rounds and parses; blockToDraft round-trips', () => {
    const block = useDemo.getState().adBlocks[0]
    const draft = blockToDraft(block)
    const out = draftToInput({ ...draft, title: '  padded  ', priceRaw: '1,239' }, block.id)
    expect(out.title).toBe('padded')
    expect(out.price).toBe(1.24)
    expect(out.id).toBe(block.id)
    expect(out.limits).toEqual(block.limits)
  })
})
