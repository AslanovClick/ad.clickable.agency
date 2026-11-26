import { beforeEach, describe, expect, test } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GeneralSettingsForm } from '@/features/general-settings/GeneralSettingsForm'
import { useDemo } from '@/lib/data/store'
import { msg, renderWithProviders } from './helpers/render'
import { resetStore } from './helpers/store'

beforeEach(async () => {
  await resetStore()
})

/** Campaign with the most non-archived ad blocks (at least 2 on the seed). */
function busiestCampaign() {
  const { campaigns, adBlocks } = useDemo.getState()
  const live = adBlocks.filter((b) => b.status !== 'ARCHIVE')
  const best = campaigns
    .map((c) => ({ c, blocks: live.filter((b) => b.campaignId === c.id) }))
    .sort((a, b) => b.blocks.length - a.blocks.length)[0]
  expect(best.blocks.length).toBeGreaterThanOrEqual(2)
  return best
}

async function ready() {
  renderWithProviders(<GeneralSettingsForm />)
  await screen.findByRole('button', { name: 'Save' })
}

const combo = (name: 'campaigns' | 'adBlocks') => screen.getByRole('combobox', { name: name === 'campaigns' ? 'Campaigns' : 'Ad blocks' })
const titleMatcher = (title: string) => new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
const optionIds = () =>
  screen
    .queryAllByRole('option')
    .map((o) => Number(/^#(\d+) /.exec(o.textContent ?? '')?.[1]))
    .sort((a, b) => a - b)

describe('general settings', () => {
  test('Save is disabled until ad blocks are chosen', async () => {
    await ready()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByText('No ad blocks selected')).toBeInTheDocument()
  })

  test('choosing campaign 1 narrows the ad block list to the blocks of campaign 1', async () => {
    const user = userEvent.setup()
    await ready()
    const { campaigns, adBlocks } = useDemo.getState()
    // all non-archived blocks are offered before narrowing
    await user.click(combo('adBlocks'))
    expect(optionIds()).toEqual(
      adBlocks
        .filter((b) => b.status !== 'ARCHIVE')
        .map((b) => b.id)
        .sort((a, b) => a - b),
    )
    await user.keyboard('{Escape}')

    const campaign1 = campaigns.find((c) => c.id === 1)!
    await user.click(combo('campaigns'))
    await user.click(await screen.findByRole('option', { name: titleMatcher(campaign1.title) }))
    await user.keyboard('{Escape}')
    await user.click(combo('adBlocks'))
    const expected = adBlocks
      .filter((b) => b.campaignId === 1 && b.status !== 'ARCHIVE')
      .map((b) => b.id)
      .sort((a, b) => a - b)
    expect(expected.length).toBeGreaterThan(0)
    expect(optionIds()).toEqual(expected)
  })

  test('Save with 2 blocks and a valid URL shows a toast with "2" and updates the click URLs', async () => {
    const user = userEvent.setup()
    await ready()
    const { c, blocks } = busiestCampaign()
    await user.click(combo('campaigns'))
    await user.click(await screen.findByRole('option', { name: titleMatcher(c.title) }))
    await user.keyboard('{Escape}')

    await user.click(combo('adBlocks'))
    const [first, second] = blocks.map((b) => b.id).sort((a, b) => a - b)
    await user.click(await screen.findByRole('option', { name: new RegExp(`^#${first} `) }))
    await user.click(await screen.findByRole('option', { name: new RegExp(`^#${second} `) }))
    await user.keyboard('{Escape}')
    expect(screen.getByText('2 ad blocks will be updated')).toBeInTheDocument()

    await user.click(screen.getByRole('textbox', { name: /Click URL/ }))
    await user.paste('https://bulk.example/landing')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Click URL updated for 2 ad blocks')).toBeInTheDocument()
    const after = useDemo.getState().adBlocks
    expect(after.find((b) => b.id === first)?.clickUrl).toBe('https://bulk.example/landing')
    expect(after.find((b) => b.id === second)?.clickUrl).toBe('https://bulk.example/landing')
    const untouched = after.filter((b) => b.id !== first && b.id !== second)
    expect(untouched.some((b) => b.clickUrl === 'https://bulk.example/landing')).toBe(false)
    // selection is cleared after saving
    await waitFor(() => expect(screen.getByText('No ad blocks selected')).toBeInTheDocument())
  })

  test('an invalid URL shows validation.url and changes nothing', async () => {
    const user = userEvent.setup()
    await ready()
    const before = useDemo.getState().adBlocks.map((b) => b.clickUrl)
    await user.click(combo('adBlocks'))
    await user.click((await screen.findAllByRole('option'))[0])
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('textbox', { name: /Click URL/ }))
    await user.paste('not a url')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText(msg('validation.url'))).toBeInTheDocument()
    expect(useDemo.getState().adBlocks.map((b) => b.clickUrl)).toEqual(before)
  })

  test('an empty URL is required', async () => {
    const user = userEvent.setup()
    await ready()
    await user.click(combo('adBlocks'))
    await user.click((await screen.findAllByRole('option'))[0])
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText(msg('validation.required'))).toBeInTheDocument()
  })
})
