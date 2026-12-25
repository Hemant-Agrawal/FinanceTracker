# FinanceTracker design

Minimalist, compact and calm. Numbers are the most important thing on every screen. No glass, blur, glows or gradients.

## Colours

Based on fountain pen ink on account paper. One accent colour. Green and red only mean gain and loss, always with a sign or arrow.

| Role    | Light     | Dark      |
| ------- | --------- | --------- |
| Page    | `#F6F7F9` | `#12151C` |
| Surface | `#FFFFFF` | `#191D26` |
| Line    | `#E3E6EB` | `#2A303D` |
| Ink     | `#1B2130` | `#E8EBF2` |
| Muted   | `#5D667A` | `#98A2B6` |
| Accent  | `#2B46B8` | `#93A7FF` |
| Gain    | `#1B7A4B` | `#5CC48D` |
| Loss    | `#B8322A` | `#F08A80` |
| Due     | `#8A5A00` | `#E0B35A` |

Themes: light, dark, or follow the device. Separate areas with space and thin lines. Shadows appear only on things that float, such as menus and dialogs.

## Type

- Anek Latin and Anek Devanagari, by an Indian type foundry, so English and Hindi match. Digits are checked to be equal width.
- Page title 20px, section title 15px, body and table 13px, small text 12px.
- Numbers use aligned digits. Number columns align right.
- Indian grouping (₹1,25,000), with lakh and crore in summaries.
- Sentence case everywhere. Hindi marks must never be cut off.

## Sizes

All sizes are shared CSS variables. No one-off sizes on single screens.

| Item                    | Size                               |
| ----------------------- | ---------------------------------- |
| Table row               | 36px, or 44px with two lines       |
| Buttons and fields      | 36px, 28px inside rows, 40px touch |
| Top bar                 | 56px                               |
| Sidebar                 | 224px open, 60px folded            |
| Page sides, card inside | 16px                               |
| Gap between areas       | 12px                               |
| Corners                 | 14px cards, 8px controls           |

## Layout

- Sidebar and top bar stay still. Only the content area changes or moves.
- The sidebar folds to icons, remembers the choice, and shows names on hover or keyboard focus.
- On phones, a bottom bar plus menu replaces the sidebar.
- The space picker sits in the top bar and nowhere else.
- Title, tabs, search and first column start on the same left line. Main actions sit on the right.
- One tab style: small pills, one row, scrolling sideways when they do not fit.
- Settings holds a person's own login, spaces and notification choices. Server admin is its own page, shown to admins only, with the tabs People, Features and Server.
- The menu hides features that are turned off. Unread notifications show as a small count.

## Today screen

The home page shows what needs attention, not a wall of charts:

1. Money left this month (income less spent, saved and still due) and net worth
2. AI entries waiting for approval, once that feature is on
3. Bills and SIPs due this week, once that feature is on, with a warning if the paying account looks short
4. Recent transactions

Charts are one tap away. A "hide amounts" button covers every number.

## Sign-in pages

Sign in, first setup, invites, password reset and "no connection" share one look, and are always dark.

- A night scene on the left fades to black on the right. The form stands on the black, without a card, border or shadow around it.
- Only the main sign-in page shows the headline. Below 1024px there is one column and no headline.
- The picture is our own drawing, made by `apps/web/scripts/night-scene.mjs`. A few windows slowly light up and go dark.
- That movement stops with the pause button, in a hidden tab, and when the device asks for reduced motion.
- Fields and buttons are 52px high. A message sits under the field it is about, or above the form when it is about the whole form.
- Text keeps a contrast of at least 4.5 to 1, also over lit windows.

## Tables

- One shared table component for every list.
- On desktop the headings and page controls stay fixed and only rows scroll. Phones use stacked rows and normal scrolling.
- Paging is done by the server: 10, 25 or 50 rows, 25 by default. Phones use "load more".
- A new search, filter or sort returns to page 1.

## Motion

- CSS only. Everything is off when the device asks for reduced motion.
- Content fades in over about 150ms. The sidebar and top bar never move.
- The selected sidebar item and tab glide over about 200ms.
- Large totals roll their digits once on load, within one second. Never in tables or forms.
- Sidebar icons make one small movement on hover and never loop.
- Loading skeletons match the real layout, so nothing jumps.

## States and access

- "Nothing added yet" and "no results" are different messages, each saying what to do next.
- Nothing fake. Sample data is clearly marked.
- Visible keyboard focus everywhere. Screen readers read a rolling number once.
- Check at 1440, 1280, 768 and 390px wide, in light and dark.
