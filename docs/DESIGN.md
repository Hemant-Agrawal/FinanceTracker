# RicheButler design

Friendly, minimalist and calm. Numbers are the most important thing on every screen. No glass, blur, glows or gradients.

## Icon

- A butler's dinner jacket in the colours of the night scene: a bow tie in the accent colour, and a ₹ coin for a button.
- The drawing is `apps/web/public/icon.svg`. The PNG files next to it are made from it. The ones for Android's own shapes and for Apple have no round corners, because the device cuts them.
- It stands before the name on the sign-in pages and in the sidebar, before the name in the top bar on phones, and alone at the top of the folded sidebar on tablets.

## Colours

Dark is the default, in the same blacks, text and lit-window yellow as the sign-in page, so signing in does not change the look. Light is a choice in the profile menu: a soft blue-grey mist, never pure white, so it does not glare. One accent colour. Green and red only mean gain and loss, or owed and owing, always with a sign or words.

| Role    | Light     | Dark      |
| ------- | --------- | --------- |
| Page    | `#E1E6ED` | `#05070D` |
| Surface | `#EFF2F6` | `#0D121C` |
| Line    | `#D0D7E1` | `#1F2737` |
| Ink     | `#1F2636` | `#E8EAE9` |
| Muted   | `#515B6F` | `#9AA4B8` |
| Accent  | `#2F49AD` | `#93A7FF` |
| Gain    | `#17663F` | `#5CC48D` |
| Loss    | `#A32D27` | `#F08A80` |
| Due     | `#754C00` | `#F0B866` |

Six soft tints tell people and categories apart. They carry no meaning, so a name or icon is always there too. A person keeps the same tint everywhere.

Themes: light, dark, or follow the device. Separate areas with space and thin lines. Shadows appear only on things that float, such as menus and dialogs.

## Type

- Anek Latin and Anek Devanagari, by an Indian type foundry, so English and Hindi match. Digits are checked to be equal width.
- Page title 22px, section title 16px, body and table 14px, small text 12.5px.
- Numbers use aligned digits. Number columns align right.
- Indian grouping (₹1,25,000), with lakh and crore in summaries.
- Sentence case everywhere. Hindi marks must never be cut off.
- Every text goes through `t()` or `rich()` from `lib/i18n.ts`, as a whole sentence with `{places}`, because other languages order words differently. The other languages are in `lib/texts/`. Never compare a shown text with an English word, and use `lower()` for a name inside a sentence, because German keeps its capitals. Show a category with `categoryTitle()` and a space with `spaceTitle()` from `lib/wording.ts`, and give every `<option>` its saved name as `value`.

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
- The logo and the name stand in the top bar and never move. Only the sidebar below folds to icons. It remembers the choice, and shows names on hover or keyboard focus.
- On phones the top bar has only the icon. It opens the sidebar from the left, with the full logo and name. The picture of the person in the bottom bar opens the same. Their name stands at its top and leads to their profile, and **Log out** at its bottom.
- The name of an account opens its page wherever it shows (`AccountLink`), except inside a button. In the list of transactions, a small button for a new tab shows next to it under the mouse.
- The list on the page of an account is as high as the screen at most. Only its rows scroll.
- The sidebar has Home, then five groups that open to show their pages: Money for what happened, Plan for what is coming, Wealth for what is owned, Insights for what it adds up to, and Family and friends. One is open at a time, so the menu fits on a small laptop, and it opens by itself where someone is. With the sidebar folded, the pages open next to the icon.
- Settings stands alone at the bottom. It changes the whole sidebar into the menu of the settings, which slides in from the left, with **Back to the app** at its top, which slides back the other way and leads to the page someone came from. It holds what is personal, how money is sorted, connections such as AI assistants (MCP), and, for admins, the server. On phones the menu does the same, and there the settings are groups too, one open at a time, so nobody has to scroll far.
- Every page has an entry of its own, so there are no tabs between pages. Cards are the exception: they are a part of Accounts, and their page opens from there. What waits to be checked has none. It is a count on Transactions, and a line on Home and Transactions.
- **Pages use the whole width**, up to 1760px. No page is one long column on a laptop. The pieces are in `ui/page.tsx`: `Split` for an answer next to what it is made of, `Columns` for two equal halves, `columns` on a `Section` for short rows side by side, and card grids. Below 1024px they stack, the answer first.
- What is special about a row is a badge from `ui/badge.tsx`: a picture with one or two words, and a whole sentence for screen readers. In tables only the picture is left below 1280px, and on phones.
- Transactions are filtered as in a shop: a **Filters** button opens all of them in a drawer at the side, and quick filters stand under the search. Several of one kind widen the list, another kind narrows it. All of it is in the address. In the mobile app the search and the quick filters stay above the list while it scrolls, and **Filters** opens a sheet from the bottom.
- Rows are plain, and only the amount is coloured, as on every other page: green for money that came, red for money that went, blue for money that only moved. The sign of the amount and the arrows say the same without colour. The table has no column for the category, because its icon says it, with the name under the mouse and for screen readers.
- A transaction opens in a drawer at the side (`Dialog` with `side`), with **Edit** at its bottom. It is in the address too, so another one can link to it and Back closes it.
- Addresses hold names, not ids: `/accounts/hdfc-savings`. Two of the same name also get the end of their id, and a transaction has its name, day and the end of its id (`lib/slug.ts`). An address with an id still works, and changes to the name.
- Only running text keeps a width that is easy to read.
- On phones, a bottom bar plus menu replaces the sidebar. It has Home, Transactions, Add, Accounts and the picture of the person, or their letters, which opens the menu. The mobile app has the same bar. Its menu is a sheet with the other pages in the same groups, one open at a time, then Notifications, Settings and **Log out**, so it fits on most phones without scrolling. Settings is a page with groups of its own, the last one for how this device shows the app. Each page opens with the way back at its top. It also has the logo and the name in a bar at the top of Home, Transactions and Accounts, except on a phone held sideways.
- There is no space picker for the whole app. Reports and net worth have quiet pills for it. Transactions has it among its filters, and investments and loans show it as faces. They are left out for someone with a single space. Elsewhere, what is shared carries a small mark with the name of the family, and private is not marked. On the right of the top bar are Add, hide amounts, notifications and the profile, which shows who is signed in. On phones the profile is in the bottom bar instead.
- On phones, a round Add button sits in the middle of the bottom bar.
- Every page except Home has the same strip at its top, which stays while the page scrolls: a Back button, then the path, such as Home, Wealth, Investments, Brokers. Back leads to the page someone came from, or one step up for someone who came with a link. Pages in the path are links, groups of the menu are plain text. A phone shows the last two steps. Pages do not draw a way back of their own. A page below another is named in `layout/navigation.ts`, and the page of one thing gives its name with `<Here>`.
- Title, tabs, search and first column start on the same left line. Main actions sit on the right.
- One tab style: small pills, one row, scrolling sideways when they do not fit.
- The menu hides features that are turned off. Unread notifications show as a small count on the bell.

## Home screen

The first page shows what needs attention, not a wall of charts:

1. Money left this month (income less spent, saved and still due) and net worth
2. AI entries waiting for approval, once that feature is on
3. Bills and SIPs due this week, once that feature is on, with a warning if the paying account looks short
4. Recent transactions

New payments that wait to be checked show as one line above everything, only when there are any. Someone who asks to read the family handover shows there too, in the colour for what is due, because silence would open it.

Charts are one tap away, under Reports. A "hide amounts" button stands beside the net worth, on Home and its own page, and covers every number in the app.

## Sign-in pages

Sign in, first setup, invites, password reset and "no connection" share one look, and are always dark.

- The form stands in the middle, under the icon and name, without a card, border or shadow around it. The night scene fills the page, and is darkest behind the form.
- The picture is our own drawing, made by `apps/web/scripts/night-scene.mjs`. A few windows slowly light up and go dark.
- That movement stops with the pause button, in a hidden tab, and when the device asks for reduced motion.
- Fields and buttons are 52px high. A message sits under the field it is about, or above the form when it is about the whole form.
- Text keeps a contrast of at least 4.5 to 1, also over lit windows.

## Landing page

- `site/` is the public page about the project: plain HTML and CSS, without a build step or outside requests. It is not part of the app. A person's own server opens on the sign-in page.
- It uses the night scene, colours and type of the sign-in pages, and is always dark.
- It asks questions people have about their money. Real screens with made-up data answer them, without drawn mock-ups.
- It promises only what the app does today, and says what has not been tried with real files.

## Documentation

- `guide/` holds one Markdown file per page. The readme stays short and links there, so nothing is explained twice.
- One page answers one question. It starts with what to do, then what can go wrong.
- Names of buttons are bold, and exactly as on the screen. When a button changes, the page changes in the same pull request.
- Pictures are real screens with made-up data. It says openly what was not tried with real files.

## Adding money

- One sheet for everything, opened from any page. It starts with one big number and what it was for, on a panel in a soft shade of the colour its amount gets in the list.
- The day and the account are tiles (`ui/tile.tsx`) that always say what is chosen, side by side where there is room. The Save button stays in reach at the bottom.
- A day is always written out in full, and starts with today. `DayField` opens our own calendar, with the usual days on top, such as today and yesterday. No form uses the date picker of the browser.
- Accounts are listed in three groups: accounts, cards and loans, investments.
- A category is one of the five used most, or found by typing. A missing one is added right there.
- Other choices are chips to tap, with a picture or a face.
- An expense is for the person alone, unless they say so: small links under the form lead to splitting, or to a family.
- Splitting has a window of its own (`split-sheet.tsx`). Whom to split with, how, and who paid are steps that slide in over the form, as the settings do in the menu. Choosing a group splits equally at once.
- Theme and language are at the top of every page, and in the profile.
- Avatars show the picture of a person where there is one, found by name. In lists, one's own is left out.
- The calendar has a month and a week. Both start with the net result, and mark milestones on their day.
- A loan, deposit or property has one page. Its address under accounts leads there too.
- A payment for several categories shows up to three pictures on top of each other. The mouse shows the first three names, a click all of them.
- Every field for an amount puts in commas while someone types (`MoneyInput`): 1,25,000 for rupees, 125,000 for other currencies. The mobile app puts them in when someone leaves the field, because changing the text under the keyboard of a phone can lose a digit.
- A line of what something was worth has seven choices below it, from 1D to All. Lines about the future have none.
- Investments (`category-table.tsx`) and loans (`wealth-table.tsx`) have a table under an overview with the total, a ring and a line. Investments have one row for each category, which opens to a table of its own. Open, the row and its table share one background, and the table stands in from the left in a frame, so both read as one. Each one has a page of its own with what comes next and what can be worked out. Whose it is shows as faces, also in the filters.
- An expense that is already there can be split or given to a family from its own details, and turned back.

- A receipt fills in the same sheet, and a suggested category is chosen already. A short line says so, and one tap changes it.
- Dividing over several categories is a small link under the categories. One part may stay empty: it takes what is left.

## Calendar

- The answer comes first: the lowest balance ahead, and which account runs short. The line and the month follow.
- A month grid on wide screens. On phones a list of days on which something happens, starting today.
- Money that comes in is green, late payments are red. The name is always there too.

## Line charts

- One thin line in the accent colour, drawn as SVG without a library, with no more than its first and last day as text. Pointing or touching reads out the nearest value above it.
- A dashed red line marks zero, only when something is below it.

## Card rewards

- The question comes first: which card to use now. The best one is marked with a word and a picture, not by colour alone.
- Each card then shows one number, what filled it, and thin bars for limits.

## Files

- One button chooses a file. A password is only asked for when the file has one, in the same place.
- What could not be read is said before anything is saved, with the days or names it is about.

- Before a file goes to an AI model, the screen shows what is sent and names the computer it goes to. The button says "Send and read".

## Without a connection

- One quiet bar under the top bar says so, and what still waits. It never covers the page.

## Pages and forms

- Every money page starts with its one most important number and its main button. Lists follow, with a picture or face on each row.
- Forms use the same few pieces from `ui/entry-parts.tsx`: one big number, tiles for kinds, chips for days and short choices.
- What most people never change sits closed under "More options", with a few words on what is inside.

## Dashboards

- Looking is quiet: no frames, handles or buttons until **Edit** is pressed. Editing uses the same measures, so nothing jumps.
- Only the title of a card moves it, so a finger anywhere else still scrolls.
- The editor shows the real card at the top while it is changed, and only offers looks that fit the question.
- Charts have eight colours of their own, `--series-1` to `--series-8`, checked for colour blindness in that order and on both themes. A category has one colour on the whole page, whatever its amount. What is left over is grey, and a single series is the accent colour.
- Every chart has a table behind one button. Numbers never wear the colour of a series.

## Reports

- One big number first, then where it went as bars in a list, because names and amounts matter more than a shape.
- Bars are plain CSS in the accent colour. The second series is grey. Green and red stay for gain and loss.
- Tapping a number opens its transactions. Tapping a month opens that month.

## Other currencies

- An account and its transactions show their own currency. What it is worth in rupees stands below, smaller. Totals are always in rupees.

## Cards and secrets

- A saved card looks like a card, dark in both themes, with only its last four digits.
- Secret details are never on screen before a tap. They hide again after 30 seconds, or when the tab is left.
- Who can see it, and who looked, are one tap away from the card itself.

## Tables

- One shared table component for every list.
- On desktop the headings and page controls stay fixed and only rows scroll. Phones use stacked rows and normal scrolling, with the search and filters fixed at the top.
- Paging is done by the server: 10, 25 or 50 rows, 25 by default. Phones use "load more".
- A new search, filter or sort returns to page 1.

## Scrollbars

- With a mouse: a slim pill without a track, darker and wider when it is pointed at. The page does not move when one appears.
- Phones, tablets and high contrast mode keep their own. Rows of tabs show none.

## Motion

- CSS, with the browser's own `animate()` where a size or place is only known while running. No animation library. Everything is off when the device asks for reduced motion.
- The parts of a page slide in one after the other, from the right, and from the left when going back. So does what was loading. The sidebar and top bar never move, except when the menu changes to the settings and back.
- Dialogs grow in the middle, rise from the bottom on phones, and drawers come from the side. Each leaves the way it came, and its content stays until it is gone: make a dialog from `open`, and use `useLastOpened` when it is made from a row.
- Steps inside a dialog go in `Steps` (`ui/steps.tsx`). It slides to the next one, back to the one before, and takes its height.
- A group in the sidebar opens to its height, and its pages follow one by one.
- What is pressed gives way a little, and a circle spreads from the finger (`lib/ripple.ts`, for the whole app). Scrolling over a button does not start it. In the mobile app the phone also gives a light tick, unless its settings turn that off.
- The selected sidebar item and tab glide over about 200ms.
- Large totals roll their digits once on load, within one second. Never in tables or forms.
- Sidebar icons make one small movement on hover and never loop.
- Loading skeletons match the real layout, so nothing jumps. They come from `ui/skeleton.tsx`, and every list and page that waits for the server has one.

## States and access

- "Nothing added yet" and "no results" are different messages, each saying what to do next.
- Nothing fake. Sample data is clearly marked.
- Visible keyboard focus everywhere. Screen readers read a rolling number once.
- Check at 1440, 1280, 768, 390 and 320px wide, in light and dark, and on a phone held sideways.
- On phones nothing scrolls sideways except tab rows, buttons go below long texts instead of squeezing them, and fields use 16px text, or iPhones zoom in.
- The one big number of a page shrinks on narrow phones, so a crore fits.
