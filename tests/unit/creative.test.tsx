import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AdBlockAddPage } from '@/features/adblocks/form/AdBlockForm'
import { MobilePromoWizard, applyTemplate } from '@/features/adblocks/form/creative/MobilePromoWizard'
import { STICKER_TEMPLATES } from '@/features/adblocks/form/creative/stickerTemplates'
import { fmtDuration } from '@/features/adblocks/form/creative/VideoCreative'
import { useDemo } from '@/lib/data/store'
import type { MobilePromo } from '@/lib/data/types'
import { msg, renderWithProviders } from './helpers/render'
import { resetNav, setNav } from './helpers/nav'
import { resetStore } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)

beforeEach(async () => {
  resetNav()
  await resetStore()
  vi.restoreAllMocks()
})

const select = (name: string) => document.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!
const input = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!

describe('MobilePromoWizard', () => {
  test('steps 1 to 4 then Save yields a mobile promo with the chosen template', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    const onClose = vi.fn()
    renderWithProviders(<MobilePromoWizard open initial={null} onClose={onClose} onSave={onSave} />)
    const dialog = await screen.findByRole('dialog', { name: 'Add promo' })
    expect(within(dialog).getByText('Step 1 of 4')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    // step 2: Next is disabled until a template is chosen
    expect(within(dialog).getByRole('button', { name: 'Next' })).toBeDisabled()
    await user.click(within(dialog).getByRole('radio', { name: 'Gradient' }))
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))

    // step 3: the constructor is prefilled from the template
    const gradient = STICKER_TEMPLATES.find((t) => t.id === 'gradient')!
    expect(within(dialog).getByDisplayValue(gradient.defaults.headline)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))

    // step 4: Save
    expect(within(dialog).getByText('Ready to save')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledTimes(1)
    const promo: MobilePromo = onSave.mock.lastCall![0]
    expect(promo.kind).toBe('mobile')
    expect(promo.templateId).toBe('gradient')
    expect(promo.headline).toBe(gradient.defaults.headline)
    expect(onClose).toHaveBeenCalled()
  })

  test('an empty headline blocks the constructor step', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    renderWithProviders(<MobilePromoWizard open initial={null} onClose={() => {}} onSave={onSave} />)
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    await user.click(within(dialog).getByRole('radio', { name: 'Bonus' }))
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    const headline = within(dialog).getByRole('textbox', { name: /Headline/ })
    await user.clear(headline)
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    expect(within(dialog).getByText(msg('validation.required'))).toBeInTheDocument()
    expect(within(dialog).queryByText('Ready to save')).not.toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  test('closing a dirty wizard asks for confirmation; a refusal keeps the modal open', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderWithProviders(<MobilePromoWizard open initial={null} onClose={onClose} onSave={() => {}} />)
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    await user.click(within(dialog).getByRole('radio', { name: 'Clean' }))
    await user.keyboard('{Escape}')
    expect(confirm).toHaveBeenCalledWith('Current progress will be lost. Continue?')
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    confirm.mockReturnValue(true)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  test('a pristine wizard closes without asking', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderWithProviders(<MobilePromoWizard open initial={null} onClose={onClose} onSave={() => {}} />)
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')
    expect(confirm).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('image over 1MB is rejected, a small PNG is accepted', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MobilePromoWizard open initial={null} onClose={() => {}} onSave={() => {}} />)
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    await user.click(within(dialog).getByRole('radio', { name: 'Bonus' }))
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))

    const file = dialog.querySelector<HTMLInputElement>('input[type="file"]')!
    const big = new File([new Uint8Array(1024 * 1024 + 1)], 'big.png', { type: 'image/png' })
    await user.upload(file, big)
    expect(within(dialog).getByText('The image is larger than 1 MB')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Upload image' })).toBeInTheDocument()

    const small = new File([new Uint8Array(1000)], 'ok.png', { type: 'image/png' })
    await user.upload(file, small)
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Remove' })).toBeInTheDocument())
    expect(within(dialog).queryByText('The image is larger than 1 MB')).not.toBeInTheDocument()
  })

  test('applyTemplate keeps typed copy and image across template switches', () => {
    const [bonus, clean] = STICKER_TEMPLATES
    const first = applyTemplate(null, null, bonus)
    expect(first.headline).toBe(bonus.defaults.headline)
    const typed = { ...first, headline: 'My own headline', imageDataUrl: 'data:image/png;base64,AAAA' }
    const switched = applyTemplate(typed, bonus.id, clean)
    expect(switched.headline).toBe('My own headline')
    expect(switched.imageDataUrl).toBe('data:image/png;base64,AAAA')
    expect(switched.bg).toBe(clean.defaults.bg)
    // untouched sample copy follows the new template
    expect(applyTemplate(first, bonus.id, clean).headline).toBe(clean.defaults.headline)
  })
})

describe('creative section in the mobile form', () => {
  async function mobileForm() {
    renderWithProviders(<AdBlockAddPage format="mobile-banner" />)
    await screen.findByRole('form', { name: 'New ad block' })
  }

  test('Load new promo is disabled until a format is chosen', async () => {
    const user = userEvent.setup()
    await mobileForm()
    const load = screen.getByRole('button', { name: 'Load new promo' })
    expect(load).toBeDisabled()
    expect(screen.getByText('Select a format first')).toBeInTheDocument()
    await user.selectOptions(select('mobileFormat'), 'STICKER_BOTTOM')
    expect(screen.getByRole('button', { name: 'Load new promo' })).toBeEnabled()
  })

  test('the wizard saves the promo into the draft and the form saves it to the store', async () => {
    const user = userEvent.setup()
    await mobileForm()
    await user.selectOptions(select('mobileFormat'), 'STICKER_BOTTOM')
    await user.click(screen.getByRole('button', { name: 'Load new promo' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add promo' })
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    await user.click(within(dialog).getByRole('radio', { name: 'Minimal' }))
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    await user.click(within(dialog).getByRole('button', { name: 'Next' }))
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Add promo' })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Edit promo' })).toBeInTheDocument()

    await user.type(input('title'), 'Mobile with promo')
    await user.selectOptions(select('campaign'), '1')
    await user.click(screen.getByRole('textbox', { name: /Click URL/ }))
    await user.paste('https://site.com/')
    await user.type(input('price'), '1.2')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const saved = useDemo.getState().adBlocks.find((b) => b.title === 'Mobile with promo')!
    expect(saved.mobileFormat).toBe('STICKER_BOTTOM')
    expect(saved.promo).toMatchObject({ kind: 'mobile', templateId: 'minimal' })
  })

  test('saving without a promo shows the promo and format errors', async () => {
    const user = userEvent.setup()
    await mobileForm()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Create a promo to continue')).toBeInTheDocument()
    expect(select('mobileFormat')).toHaveAttribute('aria-invalid', 'true')
    expect(useDemo.getState().adBlocks).toHaveLength(20)
  })
})

describe('creative section in other formats', () => {
  test('clickunder has no creative fields', async () => {
    setNav('/en/advertiser/clickunder/add/')
    renderWithProviders(<AdBlockAddPage format="clickunder" />)
    expect(await screen.findByText(/Nothing to upload/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load new promo' })).not.toBeInTheDocument()
  })

  test('video: a non-video file is rejected and a missing file blocks saving', async () => {
    const user = userEvent.setup()
    setNav('/en/advertiser/video/add/')
    renderWithProviders(<AdBlockAddPage format="video" />)
    await screen.findByRole('form', { name: 'New ad block' })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Upload a video to continue')).toBeInTheDocument()

    const file = document.querySelector<HTMLInputElement>('input[type="file"]')!
    const bad = new File(['x'], 'doc.txt', { type: 'text/plain' })
    fireEvent.change(file, { target: { files: [bad] } })
    expect(await screen.findByText('Use an MP4 or WebM video')).toBeInTheDocument()

    const good = new File(['x'], 'clip.mp4', { type: 'video/mp4' })
    fireEvent.change(file, { target: { files: [good] } })
    await waitFor(() => expect(screen.getAllByText('clip.mp4').length).toBeGreaterThan(0))
    expect(screen.queryByText('Use an MP4 or WebM video')).not.toBeInTheDocument()
  })

  test('brand logo: Load new promo opens the settings dialog', async () => {
    const user = userEvent.setup()
    setNav('/en/advertiser/brand-logo/add/')
    renderWithProviders(<AdBlockAddPage format="brand-logo" />)
    await screen.findByRole('form', { name: 'New ad block' })
    await user.click(screen.getByRole('button', { name: 'Load new promo' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  test('fmtDuration', () => {
    expect(fmtDuration(75)).toBe('1:15')
    expect(fmtDuration(5)).toBe('0:05')
  })
})
