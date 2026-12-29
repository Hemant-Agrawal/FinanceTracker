# RicheButler design

Friendly, minimalist and calm. Numbers are the most important thing on every screen. No glass, blur, glows or gradients.

## Icon

- A butler's dinner jacket in the colours of the night scene: a bow tie in the accent colour, and a ₹ coin for a button.
- The drawing is `apps/web/public/icon.svg`. The PNG files next to it are made from it. The ones for Android's own shapes and for Apple have no round corners, because the device cuts them.
- It stands before the name on the sign-in pages and in the sidebar, and alone at the top of the folded sidebar on tablets.

## Colours

Dark is the default, in the same blacks, text and lit-window yellow as the sign-in page, so signing in does not change the look. Light is a choice in the profile menu. One accent colour. Green and red only mean gain and loss, or owed and owing, always with a sign or words.

| Role    | Light     | Dark      |
| ------- | --------- | --------- |
| Page    | `#F6F7F9` | `#05070D` |
| Surface | `#FFFFFF` | `#0D121C` |
| Line    | `#E3E6EB` | `#1F2737` |
| Ink     | `#1B2130` | `#E8EAE9` |
| Muted   | `#5D667A` | `#9AA4B8` |
| Accent  | `#2B46B8` | `#93A7FF` |
| Gain    | `#1B7A4B` | `#5CC48D` |
| Loss    | `#B8322A` | `#F08A80` |
| Due     | `#8A5A00` | `#F0B866` |

Six soft tints tell people and categories apart. They carry no meaning, so a name or icon is always there too. A person keeps the same tint everywhere.

Themes: light, dark, or follow the device. Separate areas with space and thin lines. Shadows appear only on things that float, such as menus and dialogs.

## Type

- Anek Latin and Anek Devanagari, by an Indian type foundry, so English and Hindi match. Digits are checked to be equal width.
- Page title 22px, section title 16px, body and table 14px, small text 12.5px.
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
- The space picker sits in the top bar and nowhere else. On the right are Add, hide amounts, notifications, settings and the profile, which shows who is signed in.
- On phones, a round Add button sits in the middle of the bottom bar.
- Title, tabs, search and first column start on the same left line. Main actions sit on the right.
- One tab style: small pills, one row, scrolling sideways when they do not fit.
- Settings holds a person's own login and notification choices. Family spaces, invitations and friends are under Family and friends. Server admin is its own page, shown to admins only, with the tabs People, Features and Server.
- The menu hides features that are turned off. Unread notifications show as a small count on the bell.

## Today screen

The home page shows what needs attention, not a wall of charts:

1. Money left this month (income less spent, saved and still due) and net worth
2. AI entries waiting for approval, once that feature is on
3. Bills and SIPs due this week, once that feature is on, with a warning if the paying account looks short
4. Recent transactions

New payments that wait to be checked show as one line above everything, only when there are any.

Charts are one tap away, under Reports. A "hide amounts" button covers every number.

## Sign-in pages

Sign in, first setup, invites, password reset and "no connection" share one look, and are always dark.

- A night scene on the left fades to black on the right. The form stands on the black, without a card, border or shadow around it.
- Only the main sign-in page shows the headline. Below 1024px there is one column and no headline.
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

- One sheet for everything, opened from any page. It starts with one big number, then what it was for.
- Choices are chips to tap, with a picture or a face. Lists to open are only for long ones, such as accounts.
- "Who is it for?" offers just me, split it, or a family. More only appears when it is needed: an equal split needs no further choice.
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
- On desktop the headings and page controls stay fixed and only rows scroll. Phones use stacked rows and normal scrolling.
- Paging is done by the server: 10, 25 or 50 rows, 25 by default. Phones use "load more".
- A new search, filter or sort returns to page 1.

## Scrollbars

- With a mouse: a slim pill without a track, darker and wider when it is pointed at. The page does not move when one appears.
- Phones, tablets and high contrast mode keep their own. Rows of tabs show none.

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
- Check at 1440, 1280, 768, 390 and 320px wide, in light and dark, and on a phone held sideways.
- On phones nothing scrolls sideways except tab rows, buttons go below long texts instead of squeezing them, and fields use 16px text, or iPhones zoom in.
- The one big number of a page shrinks on narrow phones, so a crore fits.
