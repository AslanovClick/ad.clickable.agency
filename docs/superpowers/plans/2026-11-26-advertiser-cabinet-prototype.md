# Прототип кабинета рекламодателя Clickable — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Статический кликабельный прототип кабинета рекламодателя (EN/UK) на тестовых данных, структурно идентичный ad.clickable.agency, в стиле сайта clickable-v3, который можно задеплоить на Vercel и показывать клиентам.

**Architecture:** Next.js App Router с `output: 'export'` и `trailingSlash: true`. Маршруты `/[locale]/...` повторяют URL оригинала. Записи с изменяемыми id открываются через query `?id=` (как в оригинале), поэтому статический экспорт не ограничивает созданные на демо сущности. Данные: детерминированный seed плюс Zustand-стор с `persist` в `localStorage`. Статистика генерируется из seed в памяти и агрегируется чистыми функциями. Вся бизнес-логика (seed, статистика, статусы, валидация, CSV) — чистые модули с unit-тестами. UI собран из небольшого UI-kit на CSS Modules и токенах v3.

**Tech Stack:** Next 16.3.1, React 19.2.4, TypeScript 5.7.3, next-intl ^4.9.1, lucide-react ^1.8.0, recharts ^3, zustand ^5, date-fns ^4, Vitest 4.0.18 + @testing-library/react 16.3.0 + jsdom 28, @playwright/test 1.58.2, serve ^14 (для e2e по `out/`). Node 24.

**Spec:** `docs/superpowers/specs/2026-11-26-advertiser-cabinet-prototype-design.md` (+ `docs/analysis/2026-11-26-current-advertiser-cabinet.md`, `docs/analysis/reference-lists.json`). Исполнитель читает спеку целиком перед первой задачей.

## Global Constraints

- `next.config.ts`: `output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`. Никаких middleware, route handlers, server actions, `headers()`/`cookies()`.
- Языки: `en` (по умолчанию) и `uk`. Каждая строка UI берётся из `messages/{en,uk}.json`; в JSX нет захардкоженного текста, кроме данных (названия кампаний, стран, справочники).
- Стили: CSS Modules + `src/styles/tokens.css` (переменные `:root` из v3, значения ниже); Tailwind, CSS-in-JS и UI-библиотеки не используются.
- Токены (копировать дословно): `--color-bg:#ffffff; --color-bg-subtle:#f7f7fb; --color-bg-alt:#f5f5f5; --color-surface:#ebebeb; --color-text:#0a0a0a; --color-text-muted:rgba(10,10,10,.62); --color-text-faint:rgba(10,10,10,.38); --color-line:rgba(10,10,10,.10); --color-accent:#ff1923; --color-accent-hover:#e3141d; --radius-sm:8px; --radius-md:16px; --radius-lg:24px; --radius-xl:36px; --radius-pill:999px; --ease:cubic-bezier(0.22,1,0.36,1); --dur-fast:200ms; --dur-med:400ms; --dur-slow:700ms; --ls-tight:-0.02em; --ls-wide:0.08em; --shadow-xs:0 4px 8px rgba(0,0,0,.04); --shadow-sm:0 8px 24px rgba(0,0,0,.08); --shadow-lg:0 24px 72px rgba(0,0,0,.12)`.
- Цвета форматов: mobile-banner `#0EA5E9`, clickunder `#7C3AED`, video `#EC4899`, brand-logo `#F59E0B`. Статусы: ACTIVE `#10B981`, PAUSE `#F59E0B`, DISABLE/ARCHIVE `--color-text-faint`, REJECT `--color-accent`, REVIEW `#6366F1`.
- Шрифт Involve (400/500/600/700) из `d:/projects/clickable/AI/clickable_v3_cms/public/fonts/Involve-{Regular,Medium,SemiBold,Bold}.ttf` через `next/font/local`.
- Красный акцент только для главного действия на экране (Recharge, основной CTA) и для мелких акцентов (точка эйбрау, активный пункт меню). Кнопки — pill (999px).
- Валюта USD; числа и даты форматируются через `Intl` с локалью интерфейса (`en-US` / `uk-UA`).
- Лимиты: `0` = «без лимита» (подпись в UI).
- Название аккаунта «Demo Advertiser», e-mail `demo@clickable.agency`, стартовый баланс `4800` USD.
- Ключ `localStorage`: `clickable-demo:v1`.
- Постоянная плашка «Demo environment · test data» в шапке.
- Без реальных сетевых запросов к ad.clickable.agency или куда-либо ещё.
- Git: локальные коммиты после каждой задачи; push не делать.

## Review Focus

1. **Прямая ссылка или перезагрузка на `edit?id=` с несуществующим или удалённым id** → показывается пустое состояние «Not found» со ссылкой на список, без падения. Тест в Task 10 и Task 12.
2. **Повреждённый или устаревший `localStorage`, либо хранилище недоступно (Safari private)** → стор молча стартует с seed, приложение работает. Тест в Task 5.
3. **Деление на ноль в метриках** (0 показов или 0 кликов, пустой период, фильтр без совпадений) → CTR/CPM/CPC равны `0`, никаких `NaN`/`Infinity` в таблице, KPI и CSV. Тест в Task 4.
4. **Числовые поля с пустым значением, отрицательным числом или десятичной запятой (`1,5` в uk)** → запятая принимается как точка, отрицательные и нечисловые значения дают ошибку валидации, пустое поле лимита = 0. Тест в Task 6.
5. **Переключение языка на странице с query (`/en/advertiser/campaign/edit/?id=3`)** → открывается `/uk/advertiser/campaign/edit/?id=3`, путь и query сохраняются. Тест в Task 2.

---

## Карта файлов

```
next.config.ts · package.json · tsconfig.json · vitest.config.mts · playwright.config.ts · .gitignore · README.md
messages/en.json · messages/uk.json
public/fonts/Involve-*.ttf
src/styles/tokens.css · src/styles/globals.css
src/i18n/routing.ts · src/i18n/request.ts · src/i18n/navigation.ts · src/i18n/switchLocale.ts
src/app/layout.tsx · src/app/page.tsx (→ /en/)
src/app/[locale]/layout.tsx · src/app/[locale]/page.tsx (→ site/login)
src/app/[locale]/site/{login,signup,forgot-password}/page.tsx
src/app/[locale]/advertiser/layout.tsx                      (AppShell)
src/app/[locale]/advertiser/home/page.tsx
src/app/[locale]/advertiser/campaign/{list,add,edit}/page.tsx
src/app/[locale]/advertiser/campaign/traffic/page.tsx
src/app/[locale]/advertiser/[format]/{list,add,edit}/page.tsx  (format ∈ FORMAT_KEYS)
src/app/[locale]/advertiser/general-settings/index/page.tsx
src/app/[locale]/advertiser/statistics/[type]/page.tsx        (type ∈ summary + FORMAT_KEYS)
src/app/[locale]/advertiser/message/list/page.tsx
src/app/[locale]/advertiser/profile/{balance,index}/page.tsx
src/lib/data/types.ts · reference.ts · reference-lists.json · formats.ts
src/lib/data/random.ts · seed.ts · stats.ts · status.ts · store.ts
src/lib/format.ts · src/lib/validation.ts · src/lib/csv.ts · src/lib/period.ts
src/components/ui/*            (UI-kit, по файлу на компонент + .module.css)
src/components/shell/*         (Sidebar, Topbar, FinanceStrip, ProfileMenu, LocaleSwitch, DemoBanner, RechargeModal)
src/features/campaigns/* · adblocks/* · statistics/* · dashboard/* · messages/* · balance/* · profile/* · auth/* · general-settings/*
tests/unit/*.test.ts(x) · tests/e2e/*.spec.ts
```

---

### Task 1: Каркас проекта, токены, шрифты, тестовая обвязка

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `.gitignore`, `vitest.config.mts`, `tests/setup.ts`, `playwright.config.ts`, `src/styles/tokens.css`, `src/styles/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `public/fonts/*`, `tests/unit/smoke.test.ts`

**Interfaces:**
- Produces: npm-скрипты `dev`, `build` (`next build`), `test` (`vitest run`), `test:e2e` (`playwright test`); CSS-переменные из Global Constraints; CSS-переменная шрифта `--font-sans`.

- [ ] **Step 1:** `git init`; `.gitignore` с `node_modules`, `.next`, `out`, `.playwright-mcp`, `test-results`, `playwright-report`.
- [ ] **Step 2:** Создать `package.json` с версиями из Tech Stack, `npm install`.
- [ ] **Step 3:** `next.config.ts` по Global Constraints, обёрнутый в `createNextIntlPlugin('./src/i18n/request.ts')` (сам файл появится в Task 2; до этого — без плагина).
- [ ] **Step 4:** Скопировать 4 TTF Involve в `public/fonts/`. `src/app/layout.tsx`: `next/font/local` с весами 400/500/600/700, `variable: '--font-sans'`; `<html>` без `lang` (его ставит `[locale]/layout`). `tokens.css` дословно из Global Constraints; `globals.css`: reset, `body{font-family:var(--font-sans);color:var(--color-text);background:var(--color-bg-subtle)}`, стили фокуса `:focus-visible{outline:2px solid var(--color-text);outline-offset:2px}`.
- [ ] **Step 5:** `src/app/page.tsx` — статическая страница с `<meta httpEquiv="refresh" content="0; url=/en/">` и клиентским `location.replace('/en/')`.
- [ ] **Step 6:** Vitest (jsdom, alias `@/` → `src/`, setup с `@testing-library/jest-dom`). Тест `tests/unit/smoke.test.ts`: `expect(1+1).toBe(2)`. Run: `npm test` → PASS.
- [ ] **Step 7:** `playwright.config.ts`: `webServer: { command: 'npx serve out -l 4173', port: 4173 }`, `baseURL: 'http://localhost:4173'`, chromium only.
- [ ] **Step 8:** Run: `npm run build` → в `out/index.html` есть refresh на `/en/`.
- [ ] **Step 9:** Commit `chore: scaffold next static export with v3 tokens and fonts`.

---

### Task 2: i18n (next-intl, статический экспорт) и переключение языка

**Files:**
- Create: `src/i18n/routing.ts`, `src/i18n/request.ts`, `src/i18n/navigation.ts`, `src/i18n/switchLocale.ts`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`, `messages/en.json`, `messages/uk.json`, `tests/unit/i18n.test.ts`

**Interfaces:**
- Produces:
  - `routing = defineRouting({ locales: ['en','uk'], defaultLocale: 'en', localePrefix: 'always' })`; `type Locale = 'en'|'uk'`.
  - `navigation.ts`: `{ Link, useRouter, usePathname }` из `createNavigation(routing)`.
  - `switchLocalePath(pathWithLocale: string, search: string, to: Locale): string`.
  - `[locale]/layout.tsx`: `generateStaticParams()` → `[{locale:'en'},{locale:'uk'}]`; `setRequestLocale(locale)`; `<html lang={locale}>`; `NextIntlClientProvider` со всеми сообщениями.
  - Каждая страница под `[locale]` вызывает `setRequestLocale(locale)`. Клиентские страницы, использующие `useSearchParams`, обёрнуты в `<Suspense>`.
  - Неймспейсы сообщений (верхний уровень JSON): `common, nav, shell, auth, dashboard, campaigns, adblocks, form, promo, generalSettings, statistics, messages, balance, profile, status, formats, empty, toast, validation`.

- [ ] **Step 1: Write failing tests** `tests/unit/i18n.test.ts`:
```ts
import en from '@/../messages/en.json'; import uk from '@/../messages/uk.json'
const keys = (o: any, p = ''): string[] => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? keys(v, p + k + '.') : [p + k])
test('en and uk have identical keys', () => { expect(keys(uk).sort()).toEqual(keys(en).sort()) })
test('no empty strings', () => { for (const m of [en, uk]) for (const k of keys(m)) expect(k.split('.').reduce((a: any, s) => a[s], m)).not.toBe('') })
test('switchLocalePath keeps path and query', () => {
  expect(switchLocalePath('/en/advertiser/campaign/edit/', '?id=3', 'uk')).toBe('/uk/advertiser/campaign/edit/?id=3')
  expect(switchLocalePath('/uk/advertiser/home/', '', 'en')).toBe('/en/advertiser/home/')
  expect(switchLocalePath('/en/', '', 'uk')).toBe('/uk/')
})
```
- [ ] **Step 2:** Run `npm test` → FAIL (нет модулей).
- [ ] **Step 3:** Реализовать файлы из Interfaces. `[locale]/page.tsx` — клиентский редирект (meta refresh + `location.replace`) на `/{locale}/site/login/`. Заполнить `common`, `nav`, `status`, `formats` в обоих языках (остальные неймспейсы наполняют задачи, которым они нужны; parity-тест держит их синхронными).
- [ ] **Step 4:** Run `npm test` → PASS; `npm run build` → есть `out/en/index.html` и `out/uk/index.html`.
- [ ] **Step 5:** Commit `feat: i18n with next-intl static export (en, uk)`.

Словарь украинских терминов (использовать единообразно): Campaigns — Кампанії; Ad blocks — Рекламні блоки; Statistics — Статистика; Messages — Повідомлення; Balance — Баланс; Recharge — Поповнити; Spent — Витрачено; Paid — Сплачено; Shows — Покази; Clicks — Кліки; Costs — Витрати; Leads — Ліди; Pre-leads — Пре-ліди; Geo — Гео; Limits — Ліміти; Schedule — Розклад; Ad block — Рекламний блок. CTR, CPM, CPC, CPA, Click URL, ID — не перекладаються.

---

### Task 3: Типы домена, справочники, метаданные форматов

**Files:**
- Create: `src/lib/data/types.ts`, `src/lib/data/reference-lists.json` (копия `docs/analysis/reference-lists.json`), `src/lib/data/reference.ts`, `src/lib/data/formats.ts`, `tests/unit/reference.test.ts`

**Interfaces:**
- Produces (`types.ts`):
```ts
export type FormatKey = 'mobile-banner' | 'clickunder' | 'video' | 'brand-logo'
export type CampaignStatus = 'ACTIVE' | 'PAUSE' | 'DISABLE'
export type AdBlockStatus = 'ACTIVE' | 'REVIEW' | 'REJECT' | 'PAUSE' | 'DISABLE' | 'ARCHIVE'
export type WorkType = 'CPM' | 'CPC_1000' | 'CPA'
export type DeviceType = 'TV' | 'DESKTOP' | 'LAPTOP' | 'TABLET' | 'PHONE' | 'CLOCK' | 'OTHER'
export type Region = 'Russia' | 'CIS' | 'Africa' | 'Asia' | 'Europe' | 'North America' | 'Oceania' | 'South America' | 'Other'
export interface Limits { dailyClicks: number; totalClicks: number; dailyShows: number; totalShows: number; dailyMoney: number; totalMoney: number }
export interface Schedule { grid: boolean[][] /* 7 rows Mon..Sun × 24 */; useUserTimeZone: boolean; startAt: string | null; finishAt: string | null }
export interface Targeting { geo: string[] /* ISO codes, [] = all */; devices: DeviceType[]; os: string[] /* [] = All */; browsers: string[] /* [] = All */; categories: string[] /* 'Adult/Adult' | 'Mainstream/music' | 'Mainstream/IAB - Other' */ }
export interface MobilePromo { kind: 'mobile'; templateId: string; headline: string; text: string; cta: string; imageDataUrl: string | null; bg: string; fg: string; ctaBg: string; ctaFg: string; position: 'top' | 'bottom' }
export interface BrandLogoPromo { kind: 'brand-logo'; title: string; userTags: string[]; systemMarkers: string[]; languages: string[]; logoVideoName: string | null; logoVideoSafariName: string | null }
export interface VideoPromo { kind: 'video'; fileName: string | null; durationSec: number | null; skipAfterSec: number }
export type Promo = MobilePromo | BrandLogoPromo | VideoPromo
export interface Campaign { id: number; title: string; createdAt: string; status: CampaignStatus; pauseReason?: 'DAILY_LIMIT' | 'BALANCE'; limits: Limits }
export interface AdBlock { id: number; format: FormatKey; title: string; campaignId: number; clickUrl: string; createdAt: string; status: AdBlockStatus; reviewUntil?: number; rejectReason?: string; mobileFormat?: 'STICKER_BOTTOM'; promo: Promo | null; workType: WorkType; price: number; targeting: Targeting; limits: Limits; schedule: Schedule }
export interface Message { id: number; createdAt: string; title: string; text: string; read: boolean }
export interface Payment { id: number; createdAt: string; type: 'Wire (USD)'; amount: number; status: 'PENDING' | 'PAID'; balanceAfter: number | null }
export interface Profile { email: string; balanceAlertEnabled: boolean; balanceAlert: number; timeZone: string; language: 'en' | 'uk' }
export interface DemoState { campaigns: Campaign[]; adBlocks: AdBlock[]; messages: Message[]; payments: Payment[]; profile: Profile; balance: number; nextId: number }
export type Dimension = 'date' | 'type' | 'format' | 'campaign' | 'adBlock' | 'place' | 'geo'
export type Metric = 'costs' | 'shows' | 'clicks' | 'ctr' | 'cpm' | 'cpc' | 'preLeads' | 'leads'
export type StatColumn = Dimension | Metric
```
- Produces (`reference.ts`): `COUNTRIES: {code:string;title:string;region:Region}[]`, `REGIONS: Region[]` (порядок из json), `OS_LIST`, `BROWSERS`, `CATEGORY_TREE: Record<string,string[]>`, `SYSTEM_MARKERS` (12 из оригинала + DATING, CRYPTO, NUTRA, SWEEPSTAKES, FINANCE, OTHER), `CREATIVE_LANGUAGES` (No text, Azerbaijani, Belarusian, English, French, German, Hungarian, Kazakh, Latvian, Lithuanian, Polish, Portugal, Romanian, Russian, Spanish, Ukrainian), `countriesByRegion(): Record<Region, Country[]>`.
- Produces (`formats.ts`): `FORMAT_KEYS: FormatKey[]` (порядок меню: mobile-banner, clickunder, video, brand-logo) и `FORMATS: Record<FormatKey, FormatMeta>`, где `FormatMeta = { key; color; workTypes: WorkType[]; devices: DeviceType[]; limitTabs: ('clicks'|'shows'|'budget')[]; statColumns: StatColumn[]; hasCreative: boolean; canAddFromCampaign: boolean }`. Также `SUMMARY_COLUMNS: StatColumn[]`.

Значения `FORMATS` (из анализа, дословно):

| key | workTypes | devices | limitTabs | statColumns | canAddFromCampaign |
|---|---|---|---|---|---|
| mobile-banner | CPM | TABLET, PHONE | clicks, shows, budget | date, costs, format, place, campaign, adBlock, geo, ctr, cpm, cpc, shows, clicks, preLeads, leads | да |
| clickunder | CPC_1000, CPA | TV, DESKTOP, LAPTOP, TABLET, PHONE, OTHER | clicks, budget | date, costs, place, campaign, adBlock, geo, cpc, clicks, preLeads, leads | да |
| video | CPM | TV, DESKTOP, LAPTOP, TABLET, PHONE, OTHER | clicks, shows, budget | date, costs, place, campaign, adBlock, geo, ctr, cpm, cpc, shows, clicks, preLeads, leads | нет |
| brand-logo | CPM | TV, DESKTOP, LAPTOP, TABLET, PHONE, CLOCK, OTHER | clicks, shows, budget | как video | нет |

`SUMMARY_COLUMNS`: date, type, costs, campaign, cpc, shows, clicks, preLeads, leads.

- [ ] **Step 1: Write failing tests** `tests/unit/reference.test.ts`: `COUNTRIES.length === 131`; страна `UA` в регионе `CIS`, `RU` → `Russia`, `DE` → `Europe`, `BR` → `South America`; `REGIONS` равно `['Russia','CIS','Africa','Asia','Europe','North America','Oceania','South America','Other']`; `BROWSERS` содержит `'MiuiBrowser'` и имеет длину 10; `FORMATS.clickunder.limitTabs` равно `['clicks','budget']`; `FORMATS['brand-logo'].devices` содержит `'CLOCK'`; `FORMATS.video.canAddFromCampaign === false`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Реализовать.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: domain types, reference lists, format metadata`.

---

### Task 4: Seed-данные и движок статистики

**Files:**
- Create: `src/lib/data/random.ts`, `src/lib/data/seed.ts`, `src/lib/data/stats.ts`, `src/lib/period.ts`, `tests/unit/seed.test.ts`, `tests/unit/stats.test.ts`, `tests/unit/period.test.ts`

**Interfaces:**
- Consumes: типы и справочники из Task 3.
- Produces:
```ts
// random.ts
export function mulberry32(seed: number): () => number
// seed.ts
export const SEED = 20261126
export function createSeedState(today: Date): DemoState
// stats.ts (Dimension, Metric, StatColumn — из types.ts)
export interface StatFact { date: string; adBlockId: number; campaignId: number; type: FormatKey; format: string; geo: string; place: number; shows: number; clicks: number; costs: number; preLeads: number; leads: number }
export interface StatQuery { from: string; to: string; types?: FormatKey[]; campaignIds?: number[]; adBlockIds?: number[]; places?: number[]; regions?: Region[]; groupBy: Dimension[] }
export interface StatRow { key: Partial<Record<Dimension, string | number>>; shows: number; clicks: number; costs: number; preLeads: number; leads: number; ctr: number; cpm: number; cpc: number }
export function generateFacts(state: Pick<DemoState, 'campaigns' | 'adBlocks'>, today: Date): StatFact[]
export function aggregate(facts: StatFact[], q: StatQuery): StatRow[]
export function totals(rows: StatRow[]): StatRow
export function derive(r: Omit<StatRow, 'ctr' | 'cpm' | 'cpc'>): StatRow
// period.ts
export type PeriodPreset = 'today' | 'yesterday' | 'currentWeek' | 'lastWeek' | 'last30' | 'thisMonth' | 'lastMonth' | 'custom'
export function presetRange(p: Exclude<PeriodPreset, 'custom'>, today: Date): { from: string; to: string } // YYYY-MM-DD, неделя с понедельника
```

Правила seed (`createSeedState`), чтобы данные выглядели правдоподобно:
- 7 кампаний с iGaming/performance-названиями (например «Casino Welcome — DE», «Sportsbook Euro — PL», «Crypto Casino — LATAM», «Poker Rakeback — UA», «Slots Reactivation — BR», «Betting Live — KZ», «Brand Awareness — EU»): 5 ACTIVE, 1 PAUSE (`pauseReason: 'DAILY_LIMIT'`), 1 DISABLE. `createdAt` от 120 до 20 дней назад.
- 20 блоков: 7 mobile-banner, 6 clickunder, 4 video, 3 brand-logo. Статусы: 12 ACTIVE, 3 PAUSE, 2 REJECT (с `rejectReason`), 1 DISABLE, 2 ARCHIVE. Цены: CPM mobile 0.8–2.5, video 2–6, brand-logo 1.5–4; CPC_1000 15–60; CPA 8–40. Гео — 3–10 стран, подходящих к названию кампании. У каждого блока 1–5 place id в диапазоне 1000–9999.
- 9 сообщений (3 непрочитанных): модерация (approved/rejected), низкий баланс, новые GEO, лимит кампании. Тексты в данных на английском.
- Платежи: 8 PAID, суммы кратны 500, и сумма PAID = суммарные `costs` за всё время + `4800` (инвариант: `balance = paid − spent`). Подогнать последнюю сумму под инвариант.
- `profile`: email `demo@clickable.agency`, alert включён на 500, `timeZone: 'Europe/Kyiv'`, `language: 'en'`.

Правила фактов (`generateFacts`): 90 дней по `today` включительно; факты только у блоков со статусом ACTIVE, PAUSE, DISABLE, ARCHIVE и только с даты `createdAt`; у PAUSE, DISABLE и ARCHIVE последние 7–14 дней пустые. На блок и день 2–4 комбинации (geo, place) из пулов блока. Показы: mobile 2k–20k, video 1k–8k, brand-logo 3k–25k; у clickunder `shows` = `clicks` (300–3000). CTR mobile 0.3–1.5%, video 0.5–2.5%, brand-logo 0.2–0.8%. Costs: CPM-форматы `shows/1000*price`; CPC_1000 `clicks/1000*price`; CPA `leads*price`. preLeads = 2–8% кликов, leads = 10–35% preLeads. Деньги округлять до центов. Генератор детерминирован: `mulberry32(SEED + adBlockId)`.

- [ ] **Step 1: Write failing tests:**
```ts
// seed.test.ts
const today = new Date('2026-11-26T12:00:00Z')
test('deterministic', () => expect(createSeedState(today)).toEqual(createSeedState(today)))
test('counts', () => { const s = createSeedState(today); expect(s.campaigns).toHaveLength(7); expect(s.adBlocks).toHaveLength(20); expect(s.messages.filter(m => !m.read)).toHaveLength(3) })
test('balance invariant', () => { const s = createSeedState(today); const spent = totals(aggregate(generateFacts(s, today), { from: '2000-01-01', to: '2100-01-01', groupBy: [] })).costs; const paid = s.payments.filter(p => p.status === 'PAID').reduce((a, p) => a + p.amount, 0); expect(s.balance).toBeGreaterThanOrEqual(4500); expect(s.balance).toBeLessThanOrEqual(5500); expect(Math.round((paid - spent) * 100) / 100).toBe(s.balance); expect(s.payments.every(p => p.amount % 500 === 0)).toBe(true) })
test('every adBlock references existing campaign', () => { const s = createSeedState(today); for (const b of s.adBlocks) expect(s.campaigns.some(c => c.id === b.campaignId)).toBe(true) })
// stats.test.ts
test('REJECT blocks have no facts', ...)            // факты не содержат id блоков REJECT
test('groupBy date+geo yields one row per combination', ...) // уникальность key, сумма costs по строкам = totals без группировки
test('derive never returns NaN', () => { expect(derive({ key: {}, shows: 0, clicks: 0, costs: 0, preLeads: 0, leads: 0 })).toMatchObject({ ctr: 0, cpm: 0, cpc: 0 }) })
test('derive math', () => { expect(derive({ key: {}, shows: 2000, clicks: 20, costs: 4, preLeads: 0, leads: 0 })).toMatchObject({ ctr: 1, cpm: 2, cpc: 0.2 }) })
test('filters: regions=[CIS] keeps only CIS geo', ...)
test('empty range returns []', () => expect(aggregate(facts, { from: '2030-01-01', to: '2030-01-02', groupBy: ['date'] })).toEqual([]))
test('aggregate 90 days under 100ms', ...)          // performance.now() вокруг aggregate с groupBy ['date','adBlock','geo']
// period.test.ts — today = 2026-11-26 (четверг)
expect(presetRange('currentWeek', today)).toEqual({ from: '2026-11-23', to: '2026-11-26' })
expect(presetRange('lastMonth', today)).toEqual({ from: '2026-10-01', to: '2026-10-31' })
expect(presetRange('last30', today)).toEqual({ from: '2026-10-28', to: '2026-11-26' })
```
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Реализовать `random.ts`, `period.ts` (date-fns), `stats.ts`, `seed.ts`. Seed считает `spent` через `generateFacts`, затем подгоняет платежи.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: deterministic seed data and statistics engine`.

---

### Task 5: Стор и правила статусов

**Files:**
- Create: `src/lib/data/status.ts`, `src/lib/data/store.ts`, `tests/unit/status.test.ts`, `tests/unit/store.test.ts`

**Interfaces:**
- Consumes: `createSeedState`, `generateFacts` (Task 4).
- Produces (`status.ts`):
```ts
export type AdBlockAction = 'edit' | 'copy' | 'statistics' | 'pause' | 'activate' | 'archive' | 'restore' | 'delete'
export function adBlockActions(s: AdBlockStatus): AdBlockAction[]
export function applyAdBlockAction(b: AdBlock, a: 'pause' | 'activate' | 'archive' | 'restore'): AdBlock
export function campaignToggle(c: Campaign): Campaign       // ACTIVE|PAUSE → DISABLE; DISABLE → ACTIVE; снимает pauseReason
export function resolveReview(b: AdBlock, now: number): AdBlock // REVIEW с reviewUntil <= now → ACTIVE
export const REVIEW_MS = 4000
```
Таблица `adBlockActions`:
ACTIVE → edit, copy, statistics, pause, archive, delete ·
PAUSE → edit, copy, statistics, activate, archive, delete ·
REVIEW → copy, statistics ·
REJECT → edit, copy, statistics, archive, delete ·
DISABLE → edit, copy, statistics, archive, delete ·
ARCHIVE → copy, statistics, restore, delete.
`restore` переводит в PAUSE.

- Produces (`store.ts`): хук `useDemo` (Zustand + `persist`, `name: 'clickable-demo:v1'`, `version: 1`) с состоянием `DemoState` и действиями:
```ts
createCampaign(input: Omit<Campaign, 'id' | 'createdAt' | 'status'>): number
updateCampaign(id: number, patch: Partial<Campaign>): void
copyCampaign(id: number): number                 // title + ' (copy)', статус ACTIVE
toggleCampaign(id: number): void
deleteCampaign(id: number): void                 // удаляет и блоки кампании
saveAdBlock(input: Omit<AdBlock, 'id' | 'createdAt' | 'status'> & { id?: number }): number  // новый или из REJECT → REVIEW с reviewUntil = now + REVIEW_MS
copyAdBlock(id: number): number                  // копия в PAUSE
adBlockAction(id: number, a: 'pause' | 'activate' | 'archive' | 'restore'): void
deleteAdBlock(id: number): void
bulkUpdateClickUrl(adBlockIds: number[], url: string): number   // возвращает число обновлённых
markMessageRead(id: number): void; markAllRead(): void
requestInvoice(amount: number): number           // PENDING, balanceAfter null
simulatePayment(paymentId: number): void         // PAID, balance += amount, balanceAfter = новый баланс
updateProfile(patch: Partial<Profile>): void
resetDemo(): void
```
Плюс селекторы: `useFacts()` — мемоизированный `generateFacts` по seed-кампаниям и блокам (id ≤ максимальный seed id; созданные на демо блоки фактов не имеют), `useAccount()` → `{ balance, paid, spent }`, где `paid` = сумма PAID-платежей, `spent` = `paid − balance`. `useReviewTicker()` — интервал раз в секунду, применяющий `resolveReview` ко всем блокам; монтируется в AppShell.
- Хранилище: `createJSONStorage(() => safeLocalStorage)`, где `safeLocalStorage` ловит исключения и при недоступности работает как in-memory. `onRehydrateStorage`/`migrate`: если сохранённое состояние не проходит минимальную проверку формы (массивы `campaigns`, `adBlocks` и т.п.), стор заменяется seed.

- [ ] **Step 1: Write failing tests:**
```ts
// status.test.ts
expect(adBlockActions('ARCHIVE')).toEqual(['copy', 'statistics', 'restore', 'delete'])
expect(applyAdBlockAction(block('ARCHIVE'), 'restore').status).toBe('PAUSE')
expect(campaignToggle({ ...camp, status: 'PAUSE', pauseReason: 'DAILY_LIMIT' })).toMatchObject({ status: 'DISABLE', pauseReason: undefined })
expect(resolveReview({ ...block('REVIEW'), reviewUntil: 10 }, 11).status).toBe('ACTIVE')
expect(resolveReview({ ...block('REVIEW'), reviewUntil: 10 }, 9).status).toBe('REVIEW')
// store.test.ts (перед каждым тестом localStorage.clear() и resetDemo())
test('create campaign persists to localStorage', ...)   // после createCampaign ключ clickable-demo:v1 содержит title
test('corrupted storage falls back to seed', ...)       // localStorage.setItem('clickable-demo:v1','{oops'); пере-импорт стора → campaigns.length === 7
test('throwing storage still works', ...)                // подменить localStorage.setItem на throw → createCampaign не бросает
test('deleteCampaign removes its ad blocks', ...)
test('saveAdBlock on REJECT goes to REVIEW', ...)
test('simulatePayment raises balance and paid', ...)     // requestInvoice(1000) → баланс не меняется; simulatePayment → balance +1000, payment.status PAID
test('bulkUpdateClickUrl returns count', ...)
```
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Реализовать.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: persisted demo store and status rules`.

---

### Task 6: Форматирование, валидация, CSV

**Files:**
- Create: `src/lib/format.ts`, `src/lib/validation.ts`, `src/lib/csv.ts`, `tests/unit/format.test.ts`, `tests/unit/validation.test.ts`, `tests/unit/csv.test.ts`

**Interfaces:**
- Produces:
```ts
// format.ts
export function fmtMoney(v: number, locale: Locale): string     // USD, 2 знака
export function fmtNumber(v: number, locale: Locale, digits?: number): string
export function fmtPercent(v: number, locale: Locale): string   // v уже в процентах; 2 знака
export function fmtDate(iso: string, locale: Locale): string    // 'dd.MM.yyyy' для uk, 'MMM d, yyyy' для en
export function fmtDateTime(iso: string, locale: Locale): string
// validation.ts
export function parseNumber(raw: string): number | null          // '' → 0; '1,5' → 1.5; ' 2 ' → 2; 'abc' → null; '-1' → -1
export type FieldError = 'required' | 'url' | 'number' | 'min' | 'dateOrder' | 'passwordMatch' | 'passwordLength'
export function validateUrl(v: string): FieldError | null         // требует http(s)://; разрешает макросы вида {click_id}
export function validateNonNegative(raw: string): FieldError | null
export function validateDateOrder(start: string | null, finish: string | null): FieldError | null
// csv.ts
export function toCsv(headers: string[], rows: (string | number)[][]): string  // разделитель ',', экранирование кавычек, BOM в начале, CRLF
export function downloadCsv(filename: string, csv: string): void
```
- [ ] **Step 1: Write failing tests:**
```ts
expect(parseNumber('1,5')).toBe(1.5); expect(parseNumber('')).toBe(0); expect(parseNumber('abc')).toBeNull()
expect(validateNonNegative('-1')).toBe('min'); expect(validateNonNegative('x')).toBe('number'); expect(validateNonNegative('')).toBeNull()
expect(validateUrl('https://site.com/?cid={click_id}')).toBeNull(); expect(validateUrl('site.com')).toBe('url'); expect(validateUrl('')).toBe('required')
expect(validateDateOrder('2026-12-01T00:00', '2026-11-01T00:00')).toBe('dateOrder')
expect(toCsv(['a', 'b'], [['x,y', 'he said "hi"']])).toBe('\uFEFFa,b\r\n"x,y","he said ""hi"""')
expect(fmtMoney(1234.5, 'en')).toBe('$1,234.50')
expect(fmtMoney(0 / 1, 'uk')).not.toContain('NaN')
```
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: formatting, validation and csv helpers`.

---

### Task 7: UI-kit

**Files:**
- Create: в `src/components/ui/` по `.tsx` + `.module.css` для: `Button`, `IconButton`, `Badge`, `StatusBadge`, `Card`, `Eyebrow`, `Field` (label + hint + error), `TextInput`, `NumberInput`, `Textarea`, `Select`, `MultiSelect`, `Checkbox`, `Toggle`, `Tabs`, `Modal`, `ConfirmDialog`, `Drawer`, `Menu` (dropdown), `Toast` (+ `useToast`), `EmptyState`, `Skeleton`, `Tooltip`, `DateRangePicker`, `TreeChecklist`, `Pagination`, `DataTable`. Тесты: `tests/unit/ui/*.test.tsx`.

**Interfaces:**
- Produces (ключевые пропсы; остальное на усмотрение исполнителя):
  - `Button({ variant: 'primary' | 'dark' | 'secondary' | 'ghost' | 'danger', size?: 'sm' | 'md', icon?, loading?, ...button })`. `primary` = красный акцент, `dark` = `#0a0a0a`, `secondary` = белая с границей `--color-line`; всё pill.
  - `StatusBadge({ status: CampaignStatus | AdBlockStatus })` — цвет из Global Constraints, текст из `status.*`.
  - `MultiSelect<T extends string | number>({ options: { value: T; label: string }[]; value: T[]; onChange; placeholder; searchable?: boolean })` — поиск, чипы, клавиатура (↑↓ Enter Esc Backspace удаляет последний чип).
  - `TreeChecklist({ tree: { id: string; label: string; children?: {id;label}[] }[]; value: string[] /* leaf ids */; onChange; searchable?: boolean })` — родитель отмечен, если отмечены все дети; indeterminate, если часть.
  - `DateRangePicker({ value: { from: string; to: string; preset: PeriodPreset }; onChange; today: Date })` — пресеты из `period.ts` + календарь двух месяцев для custom; `to < from` невозможно (второй клик раньше первого меняет их местами).
  - `DataTable<R>({ columns: { key: string; header: ReactNode; align?: 'left' | 'right'; sortable?: boolean; render: (r: R) => ReactNode; sortValue?: (r: R) => string | number }[]; rows: R[]; footer?: ReactNode; pageSize?: 10 | 50 | 100; empty: ReactNode; loading?: boolean })` — сортировка по клику на заголовок, липкий заголовок, скелетон при `loading`.
  - `Modal({ open, onClose, title, children, footer, size?: 'md' | 'lg' })` — фокус-трап, Esc, клик по подложке; `onBeforeClose?: () => boolean` для «Current progress will be lost».
  - `Toast`: `useToast().show({ kind: 'success' | 'info' | 'error', text })`, провайдер в AppShell.
- Визуал: карточки `--radius-lg` с границей `--color-line` на белом поверх `--color-bg-subtle`; эйбрау — 12px uppercase `--ls-wide` с красной точкой 6px; поля 44px высотой, `--radius-sm`; анимации только `opacity/transform` с `--ease`, `--dur-fast`; `prefers-reduced-motion` отключает их.

- [ ] **Step 1: Write failing tests:** `MultiSelect` — ввод «ger» фильтрует до «Germany», Enter добавляет чип, Backspace на пустом поиске удаляет последний; `TreeChecklist` — клик по «CIS» отмечает все 9 стран, снятие одной делает «CIS» indeterminate; `DateRangePicker` — пресет «Last 30 days» отдаёт `{from:'2026-10-28',to:'2026-11-26',preset:'last30'}` при `today=2026-11-26`; `DataTable` — клик по сортируемому заголовку меняет порядок, при `rows=[]` рендерится `empty`; `Modal` — Esc вызывает `onClose`, а если `onBeforeClose` вернул false, `onClose` не вызывается.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: ui kit in v3 style`.

---

### Task 8: Оболочка приложения (AppShell) и пополнение баланса

**Files:**
- Create: `src/app/[locale]/advertiser/layout.tsx`, `src/components/shell/{AppShell,Sidebar,Topbar,FinanceStrip,ProfileMenu,LocaleSwitch,DemoBanner,RechargeModal}.tsx` + css, `src/components/shell/nav.ts`, `tests/unit/shell.test.tsx`

**Interfaces:**
- Consumes: `useDemo`, `useAccount`, `useReviewTicker`, `switchLocalePath`, UI-kit.
- Produces:
  - `NAV: NavItem[]`, где `NavItem = { id: string; labelKey: string; href?: string; icon: LucideIcon; children?: NavItem[]; badge?: 'unread' }`, порядок и вложенность: Dashboard `/advertiser/home/`; Campaigns `/advertiser/campaign/list/`; Ad blocks › Mobile `/advertiser/mobile-banner/list/`, Clickunder `/advertiser/clickunder/list/`, Video `/advertiser/video/list/`, Brand logo `/advertiser/brand-logo/list/`, General settings `/advertiser/general-settings/index/`; Statistics › Summary `/advertiser/statistics/summary/`, Mobile banner, Clickunder, Video, Brand logo (`/advertiser/statistics/{format}/`); Messages `/advertiser/message/list/` (badge unread); Balance `/advertiser/profile/balance/`.
  - `useRecharge()` → `{ open(): void }` (контекст из AppShell), чтобы кнопку Recharge можно было вызвать с любой страницы.
  - `<PageHeader eyebrow title actions />` в `src/components/shell/PageHeader.tsx` — общий заголовок страниц.
- Поведение:
  - Sidebar 264px; ≤1279px — свёрнут до иконок 72px с тултипами; ≤767px — скрыт, открывается бургером как drawer. Активный пункт: чёрный текст и красная точка; группа с активным ребёнком раскрыта.
  - Topbar: заголовок страницы (через `PageHeader` в контенте, не в Topbar), справа FinanceStrip (Balance / Paid / Spent), кнопка `Recharge` (primary), LocaleSwitch (EN | UK, сохраняет путь и query), ProfileMenu (имя «Demo Advertiser», e-mail; Profile, Reset demo data с ConfirmDialog, Logout → `/{locale}/site/login/`).
  - DemoBanner: тонкая полоса над Topbar с текстом `shell.demoBanner`.
  - RechargeModal: эйбрау «Balance recharge»; поле суммы (min 100, max 1 000 000, быстрые суммы 500 / 1000 / 5000 / 10000); метод — радио-карточка «Wire (USD)»; блок реквизитов с бейджем DEMO (Beneficiary: Demo Payments Ltd., IBAN: DEMO 0000 0000 0000 0000, SWIFT: DEMOXXXX, Reference: `INV-{paymentId}`); кнопка «Request invoice» → `requestInvoice`, тост, модалка показывает успешный экран со ссылкой на Balance.
  - Если `profile.balanceAlertEnabled` и `balance < balanceAlert`, в FinanceStrip баланс подсвечен и есть иконка-предупреждение.

- [ ] **Step 1: Write failing tests** `shell.test.tsx` (рендер с провайдерами next-intl и замоканными `usePathname`/`useRouter`): на `/en/advertiser/clickunder/list/` пункт «Clickunder» внутри «Ad blocks» активен, а группа раскрыта; бейдж Messages показывает `3`; RechargeModal с суммой `50` показывает ошибку `validation.min`, с `1000` вызывает `requestInvoice(1000)`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать. Заполнить `shell` и `nav` в обоих языках. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: app shell with sidebar, finance strip and recharge`.

---

### Task 9: Экраны авторизации

**Files:**
- Create: `src/app/[locale]/site/{login,signup,forgot-password}/page.tsx`, `src/features/auth/{AuthLayout,LoginForm,SignupForm,ForgotForm}.tsx` + css

**Interfaces:**
- Consumes: UI-kit, `LocaleSwitch`.
- Поведение:
  - AuthLayout: слева форма на белой карточке, справа (≥1024px) тёмная `#0a0a0a` панель с крупной типографикой бренда в духе hero v3 (эйбрау «Advertiser account», заголовок `auth.heroTitle`, 3 буллета-факта), логотип CLICKABLE красный сверху, переключатель EN | UK.
  - Login: e-mail и пароль предзаполнены `demo@clickable.agency` / `demo1234`; любые непустые значения → переход на `/{locale}/advertiser/home/`; ссылки на Sign up и Forgot password.
  - Sign up: e-mail, пароль, подтверждение, чекбокс согласия → переход на home с тостом `toast.welcome`.
  - Forgot password: e-mail → экран-подтверждение «Check your inbox».
- [ ] **Step 1:** Реализовать (визуальные экраны без собственной логики; проверяются e2e в Task 18). Заполнить `auth` в обоих языках.
- [ ] **Step 2:** Run `npm test && npm run build` → PASS, есть `out/uk/site/login/index.html`.
- [ ] **Step 3:** Commit `feat: auth screens`.

---

### Task 10: Кампании — список, форма, действия, выбор типа блока

**Files:**
- Create: `src/app/[locale]/advertiser/campaign/{list,add,edit,traffic}/page.tsx`, `src/features/campaigns/{CampaignList,CampaignFilters,CampaignForm,LimitsTabs,CampaignRowActions,TrafficChooser}.tsx` + css, `tests/unit/campaigns.test.tsx`

**Interfaces:**
- Consumes: `useDemo`, `useFacts`, `aggregate`, UI-kit, `validateNonNegative`, `parseNumber`.
- Produces: `LimitsTabs({ tabs: ('clicks'|'shows'|'budget')[]; value: Limits; onChange; errors })` — переиспользуется в Task 12.
- Поведение:
  - Список: PageHeader (эйбрау «Campaigns», заголовок, кнопка `Add campaign` dark). Фильтры одной строкой: DateRangePicker (фильтрует по `createdAt`), MultiSelect Campaign, MultiSelect Status (ACTIVE / PAUSE / DISABLE), Apply. Таблица: ID, Created at, Title (+ под ним мини-строка «N ad blocks»), Status (+ причина паузы тултипом), Spent (30 дней), Clicks (30 дней), Action. Сортировка ID, Title, Status. Pagination 10 / 50 / 100.
  - Action — меню: Edit, Statistics (→ `/advertiser/statistics/summary/?campaign={id}`), Copy, Add ad block (→ `/advertiser/campaign/traffic/?id={id}`), Disable/Enable, Delete (ConfirmDialog «also deletes N ad blocks»).
  - Форма (add/edit): карточка «Basics» (Title, required), карточка «Limits» с `LimitsTabs` (все три вкладки, Daily + Total в каждой, подпись `form.zeroUnlimited`). Save → тост, переход в список. В edit без такого id → EmptyState «Campaign not found» со ссылкой на список.
  - Traffic: «Choose advertise place type» — две карточки Mobile и Clickunder (только форматы с `canAddFromCampaign`) → `/advertiser/{format}/add/?campaign={id}`.
- [ ] **Step 1: Write failing tests:** создание кампании через форму добавляет строку в список; `edit?id=999` показывает текст `campaigns.notFound`; Disable в меню меняет бейдж на DISABLE; фильтр Status=PAUSE оставляет 1 строку на seed; лимит `-5` даёт ошибку `validation.min` и не сохраняет.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `campaigns` и `form` (общая часть). **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: campaigns list, form and actions`.

---

### Task 11: Списки рекламных блоков (4 формата)

**Files:**
- Create: `src/app/[locale]/advertiser/[format]/list/page.tsx` (`generateStaticParams` = locale × `FORMAT_KEYS`), `src/features/adblocks/{AdBlockList,AdBlockFilters,AdBlockRowActions}.tsx` + css, `tests/unit/adblock-list.test.tsx`

**Interfaces:**
- Consumes: `FORMATS`, `adBlockActions`, `useDemo`, `useFacts`.
- Поведение:
  - PageHeader: эйбрау — название формата с цветной точкой формата; кнопка `Add {format}` (`adblocks.add.{format}`).
  - Фильтры: Date (по `createdAt`), MultiSelect блоков, MultiSelect Status (ACTIVE / REJECT / PAUSE / DISABLE / ARCHIVE, а также REVIEW), Apply.
  - Таблица: ID, Created at, Title (+ превью-миниатюра для mobile и brand-logo), Campaign (ссылка; если кампания DISABLE — подпись `adblocks.campaignDisabled`), Status (у REJECT — тултип с `rejectReason`; у REVIEW — спиннер), Spent 30d, Action.
  - Action-меню строится из `adBlockActions(status)`; delete и archive — через ConfirmDialog; copy → тост и подсветка новой строки.
- [ ] **Step 1: Write failing tests:** на `/clickunder/list` 6 строк seed; у ARCHIVE-строки в меню есть «Restore» и нет «Edit»; Restore меняет бейдж на PAUSE; при DISABLE-кампании в строке видна подпись `adblocks.campaignDisabled`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `adblocks`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: ad block lists for all formats`.

---

### Task 12: Форма блока — каркас, Basics, Pricing, Targeting, Limits

**Files:**
- Create: `src/app/[locale]/advertiser/[format]/{add,edit}/page.tsx`, `src/features/adblocks/form/{AdBlockForm,SectionNav,BasicsSection,PricingSection,TargetingSection,GeoPicker,ListPicker,CategoryPicker,LimitsSection,SummaryPanel,useAdBlockDraft}.tsx` + css, `tests/unit/adblock-form.test.tsx`

**Interfaces:**
- Consumes: `FORMATS`, `COUNTRIES`, `countriesByRegion`, `OS_LIST`, `BROWSERS`, `CATEGORY_TREE`, `LimitsTabs` (Task 10), `TreeChecklist`, `saveAdBlock`, валидаторы.
- Produces:
  - `useAdBlockDraft(format: FormatKey, id?: number, campaignId?: number)` → `{ draft: AdBlockDraft; set<K>(k, v); errors: Partial<Record<string, FieldError>>; validate(): boolean; dirty: boolean }`, где `AdBlockDraft` = `AdBlock` без `id/createdAt/status` + сырые строки числовых полей (`priceRaw`, `limitsRaw`).
  - `defaultDraft(format, campaignId?)`: workType = первый из `FORMATS[format].workTypes`; devices = все устройства формата; os, browsers, geo = `[]` (All); categories = `[]`; schedule.grid = все `true`; limits = 0; mobileFormat = `undefined` (выбирается явно).
  - Слоты для Task 13: `AdBlockForm` рендерит `<CreativeSection />`, `<ScheduleSection />` и `<PreviewPanel />` из `form/creative/*` и `form/ScheduleSection`; в этой задаче это заглушки, которые возвращают `null`.
- Поведение:
  - Раскладка: слева липкая SectionNav (Basics, Creative, Pricing, Targeting, Limits, Schedule, с галочкой у валидных секций), в центре карточки-секции, справа липкая колонка: PreviewPanel (Task 13) + SummaryPanel (формат, кампания, work type и цена, «N countries / All», устройства, лимиты, расписание «N h/week»). На ≤1279px правая колонка уходит под форму.
  - Basics: Title (required), Campaign (Select, required, префилл из `?campaign=`), Click URL (required, `validateUrl`, тултип про макросы `{click_id}`, `{place_id}`, `{geo}`).
  - Pricing: Work type (Select из `FORMATS[format].workTypes`, подписи `CPM`, `CPC (1000)`, `CPA`; тултип с объяснением), Price (NumberInput, USD, required > 0), подсказка «Recommended: $X–$Y» (диапазоны цен seed из Task 4).
  - Targeting: GeoPicker — поле поиска стран с чипами + кнопка Browse → Modal с `TreeChecklist` «регион → страны» (данные `countriesByRegion`); пусто = All. Device type — чекбоксы из `FORMATS[format].devices`, минимум 1 (ошибка `required`). OS и Browser — `ListPicker`: переключатель All / Selected + MultiSelect. Category — `TreeChecklist` из `CATEGORY_TREE`.
  - Limits: `LimitsTabs` с `FORMATS[format].limitTabs`.
  - Footer: Cancel (если `dirty` — ConfirmDialog) и Save (dark). Save → `validate()`; при ошибках — скролл к первой секции с ошибкой; иначе `saveAdBlock`, тост «Sent to review», переход на список формата.
  - Edit: `?id=` не найден или формат не совпадает → EmptyState «Ad block not found». ARCHIVE и REVIEW открываются только для чтения (поля disabled, баннер с причиной).
- [ ] **Step 1: Write failing tests:** Save пустой формы показывает ошибки у Title, Campaign, Click URL, Price; Browse → клик «CIS» → в Summary «9 countries»; у clickunder вкладки лимитов Clicks и Budget, без Shows; у clickunder Work type содержит «CPC (1000)» и «CPA»; `?campaign=2` префиллит Campaign; `edit?id=999` показывает `adblocks.notFound`; цена `1,5` в uk сохраняется как 1.5.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `form`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: ad block form basics, pricing, targeting, limits`.

---

### Task 13: Форма блока — Creative (мастер промо), Preview, Schedule

**Files:**
- Create: `src/features/adblocks/form/ScheduleSection.tsx`, `src/features/adblocks/form/TimeGrid.tsx`, `src/features/adblocks/form/creative/{CreativeSection,MobilePromoWizard,stickerTemplates,StickerPreview,PhoneFrame,BrandLogoPromoModal,VideoCreative,ClickunderPreview,PreviewPanel}.tsx` + css, `tests/unit/creative.test.tsx`, `tests/unit/timegrid.test.tsx`

**Interfaces:**
- Consumes: `useAdBlockDraft` (Task 12), `Modal` с `onBeforeClose`, `SYSTEM_MARKERS`, `CREATIVE_LANGUAGES`.
- Produces: `STICKER_TEMPLATES: { id: string; name: string; defaults: Omit<MobilePromo, 'kind' | 'templateId'> }[]` — 4 шаблона: «Bonus» (тёмный фон, красная CTA), «Clean» (белый, чёрная CTA), «Gradient» (фиолетово-розовый), «Minimal» (одна строка + CTA); `TimeGrid({ value: boolean[][]; onChange })`.
- Поведение:
  - **Mobile** — поле Format (Select: STICKER_BOTTOM). Кнопка «Load new promo» disabled, пока формат не выбран, с подсказкой `promo.selectFormatFirst`. Мастер в Modal (lg) со степпером из 4 шагов:
    1. Select format — карточка STICKER: «Specifications: Fixed: yes», описание «A banner fixed at the top or bottom of the browser window. Has a button closure».
    2. Select template — 4 карточки-миниатюры.
    3. Constructor — Headline (≤40), Text (≤80), CTA (≤18), Image (png/jpg/webp ≤1 MB, читается в dataURL, иначе ошибка), цвета bg/fg/ctaBg/ctaFg (`<input type=color>`), Position top/bottom; справа живой `StickerPreview` в `PhoneFrame`.
    4. Save — итоговое превью + кнопка Save, которая записывает `draft.promo`.

    Back и Next на каждом шаге. Закрытие с изменениями → confirm «Current progress will be lost. Continue?» (`promo.losePrompt`).
  - **Brand logo** — «Load new promo» → Modal «Promo settings»: Title (автозаполнение `Demo Advertiser_{Date.now()}`), User tags (ввод чипами), System marker (MultiSelect), Language (MultiSelect), Logo video и Logo video (Safari) (`<input type=file accept="video/*">`; сохраняется имя файла; объект-URL держится в памяти для превью в этой сессии) → Save.
  - **Video** — блок загрузки видео (drag & drop + выбор, mp4/webm ≤50 MB, имя и длительность через `<video>` metadata), Skip after (Select: no skip / 5 / 10 / 15 s).
  - **Clickunder** — секция Creative показывает пояснение формата без полей.
  - PreviewPanel: mobile — `PhoneFrame` с макетом сайта-заглушки и `StickerPreview` сверху или снизу; brand-logo — макет страницы с логотип-плеером в углу (видео, если файл выбран в этой сессии, иначе постер-плейсхолдер с названием файла); video — плеер 16:9 с бейджем «Ad · Skip in Ns»; clickunder — схема двух вкладок браузера (сайт паблишера + вкладка рекламодателя с доменом из Click URL).
  - **Schedule:** TimeGrid 7 × 24 (строки Mon–Sun из `Intl` с локалью, колонки 00–23). Протягивание мышью красит значением, противоположным состоянию первой ячейки. Клик по заголовку часа или дня переключает колонку или строку. Клавиатура: стрелки двигают фокус, Space переключает. Пресеты: All time, Weekdays, Business hours (Mon–Fri 09–18), Clear. Toggle «Use User Time Zone». Start at / Finish at (`datetime-local`, `validateDateOrder`). Подпись «N hours per week».
- [ ] **Step 1: Write failing tests:**
```ts
// timegrid.test.tsx
test('drag from an on cell turns cells off', ...)     // mouseDown(0,0) → mouseEnter(0,1),(0,2) → mouseUp; grid[0][0..2] === false
test('business hours preset', ...)                    // Mon..Fri 9..17 true, остальное false; подпись «45»
// creative.test.tsx
test('Load new promo disabled until format chosen', ...)
test('wizard saves promo to draft', ...)              // шаги 1→4, Save → draft.promo.kind === 'mobile', templateId выбранного шаблона
test('closing dirty wizard asks confirmation', ...)   // window.confirm замокан false → модалка остаётся открытой
test('image over 1MB rejected', ...)
test('finish before start shows dateOrder error', ...)
```
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `promo` и `form.schedule`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: creative wizard, previews and schedule grid`.

---

### Task 14: General settings

**Files:**
- Create: `src/app/[locale]/advertiser/general-settings/index/page.tsx`, `src/features/general-settings/GeneralSettingsForm.tsx` + css, `tests/unit/general-settings.test.tsx`

**Interfaces:**
- Consumes: `bulkUpdateClickUrl`, `validateUrl`, `MultiSelect`.
- Поведение: карточка с пояснением «Change the Click URL for many ad blocks at once». Campaigns (MultiSelect); Ad block list (MultiSelect, опции — блоки выбранных кампаний, или все, если кампании не выбраны; группировка подписи «#{id} {title} · {format}»); Click URL. Save → тост `toast.urlUpdated` с N; выбор блоков сбрасывается.
- [ ] **Step 1: Write failing tests:** выбор кампании 1 сужает список блоков до блоков кампании 1; Save с 2 блоками и валидным URL → тост с «2», у блоков новый `clickUrl`; невалидный URL → ошибка `validation.url`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `generalSettings`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: general settings bulk click url`.

---

### Task 15: Статистика (Summary + 4 формата)

**Files:**
- Create: `src/app/[locale]/advertiser/statistics/[type]/page.tsx` (`generateStaticParams` = locale × `['summary', ...FORMAT_KEYS]`), `src/features/statistics/{StatisticsPage,StatsFilters,ColumnsMenu,KpiRow,StatsChart,StatsTable,ExportMenu,useStatsQuery}.tsx` + css, `tests/unit/statistics.test.tsx`

**Interfaces:**
- Consumes: `aggregate`, `totals`, `useFacts`, `FORMATS[*].statColumns` и `SUMMARY_COLUMNS` (Task 3), `presetRange`, `DateRangePicker`, `Drawer`, `toCsv`, `downloadCsv`.
- Produces: `useStatsQuery(type)` → `{ period, setPeriod, filters, setFilters, columns: StatColumn[], setColumns, rows: StatRow[], total: StatRow, loading: boolean }`; состояние синхронизировано с query-строкой (`?from=&to=&preset=&campaign=1,2&adBlock=&place=&region=&cols=date,costs`), поэтому ссылка «Statistics» из кампании (`?campaign={id}`) открывает отфильтрованный отчёт.
- Поведение:
  - По умолчанию: период Last 30 days; колонки `date, costs, shows, clicks, ctr, cpc, leads` (пересечение с `statColumns` типа).
  - Вверху: DateRangePicker, кнопка Filters (Drawer справа: Campaign, Ad block — кроме Summary; Place ID — поле «через запятую», парсится в числа, невалидные числа — ошибка; Geo — чекбоксы регионов). Кнопки Show и Clear all внизу drawer. Активные фильтры показаны чипами под панелью, с крестиком.
  - KpiRow: Costs, Shows (если есть в `statColumns`), Clicks, CTR (если есть), CPC, Leads — с дельтой к предыдущему равному периоду (зелёная или красная стрелка; для Costs цвет нейтральный).
  - StatsChart (Recharts, area + line): метрика переключается сегментами (Costs / Clicks / Shows / Leads); ось X — даты периода; данные `aggregate` с `groupBy: ['date']`.
  - ColumnsMenu (Menu с чекбоксами): измерения сверху, метрики снизу, только из `statColumns` типа; минимум одна метрика. Измерения в группировке = отмеченные dimension-колонки; если ни одной — одна строка «Total».
  - StatsTable: DataTable с сортировкой, футер с итогом `totals`, page size 10 / 50 / 100. Значения: Type — название формата с цветной точкой; Campaign и Ad block — названия; Geo — флаг-эмодзи + название; деньги — `fmtMoney`.
  - ExportMenu: CSV (реально скачивает `statistics-{type}-{from}-{to}.csv` с текущими колонками и итогом), HTML, Text, PDF, Excel 95+, Excel 2007+ → тост `toast.fullVersionOnly`.
  - При смене периода или фильтров — `loading` 300ms со скелетонами (искусственная задержка). Пустой результат → EmptyState «No data for this period» с кнопкой «Reset filters».
- [ ] **Step 1: Write failing tests:** Summary без `type`-колонки → одна строка на дату; отметка Campaign + Date → строк больше и уникальные пары; `?campaign=1` фильтрует (итог Costs = сумме по кампании 1 из `aggregate`); Place ID «12a» → ошибка `validation.number`; у clickunder в ColumnsMenu нет Shows, CTR, CPM; CSV-экспорт вызывает `downloadCsv` с заголовком, совпадающим с отмеченными колонками; при пустом периоде видно `statistics.empty` и нет «NaN» в DOM.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `statistics`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: statistics pages with filters, chart, columns and export`.

---

### Task 16: Dashboard

**Files:**
- Create: `src/app/[locale]/advertiser/home/page.tsx`, `src/features/dashboard/{Dashboard,KpiCards,SpendChart,FormatSplit,TopList,RecentMessages,BalanceRunway,QuickActions,AdblockTip}.tsx` + css, `tests/unit/dashboard.test.tsx`

**Interfaces:**
- Consumes: `useFacts`, `aggregate`, `totals`, `useAccount`, `useRecharge`, `useDemo`.
- Produces: `runwayDays(balance: number, avgDailySpend: number): number | null` в `src/features/dashboard/runway.ts` (`null` при расходе 0; иначе `Math.floor(balance / avg)`).
- Поведение:
  - Сетка 12 колонок. Ряд 1: приветствие (эйбрау «Dashboard», заголовок «Good {morning|afternoon|evening}, Demo Advertiser») и QuickActions (New campaign dark, New ad block — Menu с 4 форматами, Recharge primary).
  - Ряд 2: KpiCards ×6 (Spent, Shows, Clicks, CTR, Leads, eCPA = costs / leads) за период 7 / 30 / 90 (сегменты, по умолчанию 30), с дельтой к прошлому периоду.
  - Ряд 3: SpendChart (8 колонок): costs и clicks по дням, две оси; BalanceRunway (4 колонки): баланс, «enough for ~N days at current spend» (средний расход за 7 дней), кнопка Recharge, предупреждение при включённом alert.
  - Ряд 4: FormatSplit (donut, 4 формата, цвета форматов, легенда с суммами и долями), TopList «Top campaigns» (5 по расходу, мини-бар), TopList «Top ad blocks» (5, с цветной точкой формата).
  - Ряд 5: RecentMessages (последние 4, непрочитанные жирные, ссылка на Messages); AdblockTip — одноразовый совет про отключение блокировщиков рекламы (закрытие запоминается в `localStorage` `clickable-demo:tip-adblock`).
- [ ] **Step 1: Write failing tests:** `runwayDays(1000, 0)` → `null`; `runwayDays(1000, 300)` → `3`; Dashboard на seed показывает 6 KPI-карточек и 4 сегмента donut; переключение 7 → 90 меняет значение Spent.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `dashboard`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: dashboard`.

---

### Task 17: Messages, Balance, Profile

**Files:**
- Create: `src/app/[locale]/advertiser/message/list/page.tsx`, `src/app/[locale]/advertiser/profile/{balance,index}/page.tsx`, `src/features/messages/MessageList.tsx`, `src/features/balance/{BalancePage,BalanceChart}.tsx`, `src/features/profile/ProfileForm.tsx` + css, `tests/unit/account-pages.test.tsx`

**Interfaces:**
- Consumes: `markMessageRead`, `markAllRead`, `simulatePayment`, `useRecharge`, `updateProfile`, `switchLocalePath`.
- Поведение:
  - **Messages:** таблица #, Created at, Message (заголовок + первая строка текста); непрочитанные — точка и жирный шрифт; клик открывает Drawer с полным текстом и помечает прочитанным; кнопка «Mark all as read»; пустое состояние.
  - **Balance:** 3 карточки (Balance, Paid, Spent) + кнопка Recharge; BalanceChart — линия баланса по датам платежей и дневных расходов за 90 дней; таблица «Recharge history»: Created at, Payment type, Payin amount, Balance, Status (Pending / Paid). У PENDING-строк — кнопка «Simulate payment» с бейджем DEMO.
  - **Profile:** карточки:
    - Account — E-mail (read-only в демо, с подписью);
    - Password — Current, New (≥8), Confirm (совпадение); Save → тост `toast.passwordChanged`, поля очищаются, реально ничего не меняется;
    - Notifications — Toggle «Enable balance alert» + Balance alert (NumberInput, USD, ≥0);
    - Preferences — Time zone (MultiSelect в single-режиме с поиском по `Intl.supportedValuesOf('timeZone')` и смещением «(GMT+02:00)»), Default language (English / Українська). Сохранение языка переводит на тот же путь в другой локали.
- [ ] **Step 1: Write failing tests:** открытие сообщения уменьшает бейдж непрочитанных; Simulate payment на PENDING меняет статус на Paid и увеличивает Balance в FinanceStrip; пароль 7 символов → `validation.passwordLength`, несовпадение → `validation.passwordMatch`; смена языка на Українська вызывает `router.replace('/uk/advertiser/profile/index/')`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Реализовать, заполнить `messages`, `balance`, `profile`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: messages, balance and profile pages`.

---

### Task 18: Unit-тесты (отложенные из Tasks 1–17)

**Решение заказчика (2026-11-26):** чтобы было быстрее, Tasks 1–17 пропускают шаги «Write failing tests» / «Run → FAIL / PASS»; их проверка — `npx tsc --noEmit` и `npm run build`. Все тесты, описанные в Step 1 задач 1–17, пишутся здесь.

**Files:**
- Create: `tests/unit/*.test.ts(x)`, как названо в задачах 1–17.

- [ ] **Step 1:** Для каждой задачи 1–17 написать тесты из её Step 1 (имена файлов и утверждения как в задаче), включая тесты из Review Focus.
- [ ] **Step 2:** Run `npm test`. Падение теста = баг в коде или в тесте: разобраться и чинить код, если поведение расходится со спекой/планом; тест менять только если он сам противоречит плану. Каждое исправление кода — отдельный коммит `fix: …`.
- [ ] **Step 3:** Run `npm test` → всё PASS, вывод без предупреждений.
- [ ] **Step 4:** Commit `test: unit tests for data, logic and ui`.

---

### Task 19: Вычитка UK, e2e smoke, README и деплой

**Files:**
- Create: `tests/e2e/routes.spec.ts`, `tests/e2e/flows.spec.ts`, `README.md`, `vercel.json`
- Modify: `messages/uk.json` (вычитка)

**Interfaces:**
- Consumes: всё выше.

- [ ] **Step 1: Write e2e tests:**
  - `routes.spec.ts`: для каждого locale ∈ {en, uk} и каждого пути (`site/login`, `site/signup`, `site/forgot-password`, `advertiser/home`, `advertiser/campaign/list`, `advertiser/campaign/add`, `advertiser/campaign/edit/?id=1`, `advertiser/campaign/traffic/?id=1`, по 4 формата `list`, `add`, `edit/?id=<первый id формата>`, `advertiser/general-settings/index`, `advertiser/statistics/{summary,mobile-banner,clickunder,video,brand-logo}`, `advertiser/message/list`, `advertiser/profile/balance`, `advertiser/profile/index`): страница открывается со статусом 200, нет `console.error` и `pageerror`, в DOM нет строк `NaN`, `undefined` и сырых ключей вида `campaigns.` (регэксп `/\b[a-z]+\.[a-zA-Z]+\b/` по видимому тексту с whitelist доменов вроде `clickable.agency`).
  - `flows.spec.ts`:
    - login → home → создать кампанию → она есть в списке → reload → всё ещё есть;
    - создать mobile-блок через мастер промо → статус REVIEW → через ≤6 с ACTIVE;
    - Recharge 1000 → Balance: строка Pending → Simulate payment → баланс в шапке вырос на $1,000.00;
    - переключить EN → UK на `campaign/edit/?id=1` → URL `/uk/advertiser/campaign/edit/?id=1`, заголовок по-украински;
    - Profile → Reset demo data → созданная кампания исчезла.
- [ ] **Step 2:** Run `npm run build && npm run test:e2e` → исправлять, пока не PASS.
- [ ] **Step 3:** Вычитать `uk.json` целиком по словарю из Task 2: единые термины, без кальки, без смешения с русским, правильные апострофы (’) и формы множественного числа через ICU (`{count, plural, one {...} few {...} many {...} other {...}}`) там, где есть числа.
- [ ] **Step 4:** README: что это (демо, тестовые данные, localStorage), `npm i`, `npm run dev`, `npm run build` → `out/`; деплой на Vercel (Framework: Next.js, Output: static export, без env), либо загрузить `out/` на любой статический хостинг; как сбросить данные. `vercel.json` не нужен, если сборка проходит без него; создать только если Vercel требует `cleanUrls`/`trailingSlash` для корректных ссылок.
- [ ] **Step 5:** Run `npm test && npm run build && npm run test:e2e` → всё PASS.
- [ ] **Step 6:** Commit `test: e2e smoke and flows; docs: readme and deploy`.
