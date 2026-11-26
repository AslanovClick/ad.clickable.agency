# Кабинет рекламодателя ad.clickable.agency — текущая структура

Снято 2026-11-26 под тестовым аккаунтом. Скриншоты: `.playwright-mcp/*.png`.
Бэкенд: Yii2 (формы `Model[field]`), Bootstrap 3, daterangepicker, kartik export. Языки: English, Ukrainian.

## Каркас (на всех страницах)
- Шапка: логотип → `/advertiser/home`; меню: Campaigns · Ad blocks ▾ · Statistics ▾ · Messages · Balance; аватар ▾ (Profile, Logout).
- Полоса финансов: Balance / Paid / Spent (USD) + кнопка **RECHARGE** (модалка «Balance recharge», метод: только Wire (USD)).
- Глобальная модалка-предупреждение про Adblock/Adguard.

## Карта страниц
| Раздел | URL | Содержимое |
|---|---|---|
| Главная | `/advertiser/home` | Только шапка и полоса баланса. Пусто. |
| Кампании — список | `/advertiser/campaign/list` | Фильтры: Date (range), Campaign (multi), Status (ACTIVE/PAUSE/DISABLE), Apply. Кнопка ADD CAMPAIGN. Таблица: ID, Created at, Title, Status, Action. Сортировка ID/Title/Status. |
| Кампания — действия | — | Edit, Statistics (→ summary с фильтром), Copy, Add ad block (→ `/campaign/traffic`: выбор Mobile / Clickunder), Disable, Delete. |
| Кампания — форма | `/campaign/add`, `/campaign/edit?id=` | Title; Limits — табы Clicks / Shows / Budget, в каждом Daily и Total лимит. SAVE. |
| Ad blocks → Mobile | `/mobile-banner/list`, `/add` | Список как у кампаний + колонка Campaign, статусы ACTIVE/REJECT/PAUSE/DISABLE/ARCHIVE, кнопка ADD BANNER. |
| Ad blocks → Clickunder | `/clickunder/list`, `/add` | То же. |
| Ad blocks → Video | `/video/list`, `/add` | Список то же. **`/video/add` отдаёт ошибку «Something went wrong».** |
| Ad blocks → Brand logo | `/brand-logo/list`, `/add` | То же (модель внутри — `Catfish`). |
| Ad blocks → General settings | `/general-settings/index` | Массовая смена Click URL: Campaigns (multi) + Ad block list (multi) + Click URL. Save. |
| Statistics → Summary | `/statistics/summary` | Period (пресеты Today…Custom), Filters (Campaign), чекбоксы колонок: Date, Type, Costs, Campaign, CPC, Shows, Clicks, Pre-leads, Leads. SHOW / CLEAR ALL. Экспорт HTML/CSV/Text/PDF/Excel. Page size 10/50/100. |
| Statistics → Mobile banner / Clickunder / Video / Brand logo | `/statistics/<type>` | То же + фильтры Campaign, Ad block, Place ID (через запятую), Geo (регионы: Russia, CIS, Africa, Asia, Europe, North America, Oceania, South America, Other). Колонки: Date, Costs, Format, Place, Campaign, Ad block, Geo, CTR %, CPM, CPC, Shows, Clicks, Pre-leads, Leads (у Clickunder нет Shows/CTR/CPM/Format). |
| Messages | `/message/list` | Таблица: #, Created at, Message. |
| Balance | `/profile/balance` | «Statistics recharge»: Created at, Payment type, Payin amount, Balance. |
| Profile | `/profile/index` | E-mail; смена пароля (current/new/confirm); Balance alert (вкл + порог); Time zone; Default language (EN/UK). Save. |

## Форма рекламного блока (общая для всех форматов, с отличиями)
1. **Основное:** Title, Campaign, Click URL (с подсказкой ⓘ).
2. **Креатив:** Format (Mobile: STICKER_BOTTOM), Promo — «Load new promo», Preview (Mobile, в рамке телефона). Brand logo: файлы Logo video + Logo video (Safari), System marker (Betting, Products, Dating Mainstream…), Language креатива, User tags; у промо — системные маркеры (ADULT, GAMBLING, BETTING, ALCOHOL, SOUND, VIDEO, INSTALLS, MEDICINE…).
3. **Модель оплаты:** Work type — Mobile/Brand logo: CPM; Clickunder: CPC (1000) или CPA. Поле Price.
4. **Таргетинг:** Geo (поиск + Browse), Device type (Mobile: TABLET/PHONE; Clickunder: TV/DESKTOP/LAPTOP/TABLET/PHONE/OTHER; Brand logo + CLOCK), OS (All + поиск), Browser (All + поиск), Category (Adult / Mainstream).
5. **Лимиты:** табы Clicks / Shows / Budget (у Clickunder без Shows), Daily + Total.
6. **Расписание:** Time targeting — сетка 24 часа × 7 дней; Use User Time Zone (ON/OFF); Start at / Finish at.
7. SAVE.

## Проблемы текущего UI (что исправляем, сохраняя структуру)
- Главная пустая: нет сводки расходов, активных кампаний, графиков.
- Статистика — только таблица, нет графиков и KPI; колонки выбираются чекбоксами до запроса; мультивыбор «удерживайте Ctrl».
- Длинная одностраничная форма блока без групп и шагов; превью отделено от настроек.
- Разнобой: шрифты (Times в меню), цвета кнопок (зелёный SAVE, фиолетовый FILTERS, синий Promo, красный RECHARGE).
- Кнопка «ADD BANNER» у Clickunder/Video; дубли полей System marker/Language у Brand logo; ошибка на `/video/add`.
- Пополнение — только Wire, без истории статусов и подсказок.
- Нет пустых состояний (просто «No results found.»).
