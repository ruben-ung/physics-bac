---
name: fizicăbac
description: The physics bac as a black-page squared notebook — set type on a 5 mm grid, the next step underlined in pen.
colors:
  night-page: "#11151b"
  night-page-deep: "#0e1217"
  figure-well: "#0d1015"
  slate-sheet: "#151a21"
  slate-sheet-raised: "#1b212a"
  paper-ink: "#e9e6df"
  faded-ink: "#bdbab3"
  pencil-grey: "#8d929a"
  grid-ink: "rgba(233, 230, 223, 0.045)"
  hairline: "rgba(233, 230, 223, 0.1)"
  rule-line: "rgba(233, 230, 223, 0.2)"
  pen-blue-mecanica: "#7aa2ff"
  pen-amber-termo: "#f0b04a"
  pen-green-curent: "#5cc28a"
  pen-rose-optica: "#f07c9a"
  margin-red: "#e5564b"
  correct-green: "#7fd18b"
  margin-rule: "rgba(229, 86, 75, 0.45)"
  scrollbar-graphite: "#3a414c"
typography:
  display:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(40px, 6vw, 80px)"
    fontWeight: 650
    lineHeight: 1
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 118"
  headline:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(26px, 3vw, 38px)"
    fontWeight: 620
    lineHeight: 1.1
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 112"
  title:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 108"
  pen-cta:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(19px, 1.6vw, 22px)"
    fontWeight: 650
    lineHeight: 1.2
    fontVariation: "'wdth' 108"
  chapter-letter:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1
  lede:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "clamp(18px, 1.5vw, 20px)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'Atkinson Hyperlegible Mono', ui-monospace, Consolas, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum'"
  number:
    fontFamily: "'Atkinson Hyperlegible Mono', ui-monospace, Consolas, monospace"
    fontSize: "17px"
    fontWeight: 500
    fontFeature: "'tnum'"
  symbol:
    fontFamily: "KaTeX_Math, 'Cambria Math', 'Times New Roman', serif"
    fontSize: "22px"
    fontWeight: 400
rounded:
  none: "0px"
  station: "50%"
spacing:
  hair: "4px"
  tight: "8px"
  half-square: "10px"
  step: "12px"
  square: "20px"
  row: "24px"
  two-squares: "40px"
  three-squares: "60px"
components:
  button-primary:
    backgroundColor: "{colors.paper-ink}"
    textColor: "{colors.night-page}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "#ffffff"
    textColor: "{colors.night-page}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "48px"
  button-ghost-hover:
    backgroundColor: "{colors.slate-sheet}"
  pen-link:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    typography: "{typography.pen-cta}"
    padding: "0 2px"
    height: "48px"
  exercise-row:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    padding: "20px 0"
    height: "100px"
  exercise-row-hover:
    backgroundColor: "rgba(233, 230, 223, 0.03)"
  quick-row:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    height: "60px"
  constants-cell:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    padding: "22px 24px"
    height: "120px"
  stepper-step:
    backgroundColor: "transparent"
    textColor: "{colors.pencil-grey}"
    typography: "{typography.label}"
    size: "40px"
  stepper-step-current:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
  route-station:
    backgroundColor: "{colors.night-page}"
    rounded: "{rounded.station}"
    size: "20px"
  route-station-done:
    backgroundColor: "{colors.paper-ink}"
    rounded: "{rounded.station}"
    size: "20px"
---

# Design System: fizicăbac

## Overview

**Creative North Star: "The Night-Page Notebook"**

The site is the squared notebook Romanian students actually solve physics in, turned to a black page. A 20 px (5 mm) grid in faint paper ink covers the whole page and every list; a red margin rule runs two squares to the left of the text column; set type (never handwriting) sits on the squares. Nothing floats: blocks are ruled off with 1 px lines, corners are square, and there are no glows, glass or gradients.

Colour is ink, not fill. Paper-white ink carries the text, and the four gel-pen chapter colours (A blue, B amber, C green, D rose) mark which chapter something belongs to: chapter letters, filled progress boxes, arrows, the halo on the current route station. The brightest mark on any screen is the pen underline under the one next step. Red is for the margin and for barem-style marks (the finished-chapter tick, margin notes), never for decoration.

Density is calm and exam-like: wide rows, generous 40 and 60 px section gaps, numbers in mono so they read like a constants sheet. Visuals are numbered figures with captions ("Fig. 1"), the way they would appear in a textbook.

**Key Characteristics:**
- One 20 px grid on the page, registered to the text column's left edge.
- Red margin rule two squares (40 px) left of the text.
- Square corners everywhere except the round route stations.
- Flat: depth is drawn with lines, never with shadows.
- Four chapter pens used as ink; states change by weight, outline and dimming, not by new colours.
- Archivo expanded for display, Atkinson Hyperlegible Next for reading, Atkinson Hyperlegible Mono for numbers, KaTeX_Math italic for physics symbols.

## Colors

A blue-black page, paper-white ink in three strengths, four gel-pen chapter inks and one red for the margin.

### Primary
- **Paper Ink** (#e9e6df): body text, headings, the pen underline under the next step, the filled ("done") route station, the "now" route line, the primary button fill. Hover brightens it to pure white (#ffffff); that is the only step brighter than paper ink.

### Secondary (the chapter pens)
- **Gel-Pen Blue, Mecanică** (#7aa2ff): chapter A. Also the text-selection highlight.
- **Gel-Pen Amber, Termodinamică** (#f0b04a): chapter B, and the default `--accent` outside a chapter.
- **Gel-Pen Green, Curent continuu** (#5cc28a): chapter C.
- **Gel-Pen Rose, Optică** (#f07c9a): chapter D.

Each chapter scope sets `--accent` to its pen (`.ch-mech`, `.ch-heat`, `.ch-volt`, `.ch-opt`). Components read `--accent`; they never name a pen directly.

### Tertiary
- **Margin Red** (#e5564b): finished-chapter tick in the margin, note markers, the wrong-answer state in quizzes. At 45% opacity it is the **Margin Rule** line.
- **Correct Green** (#7fd18b): the right-answer state in quizzes (1.5px outline, 8% tint, filled option letter) and marked/complete checks on inner pages. Answer feedback is the only place a colour signals state.

### Neutral
- **Night Page** (#11151b): the page, the header, the stepper underlay.
- **Night Page Deep** (#0e1217) and **Figure Well** (#0d1015): recessed wells behind instruments (engine stage, explanation boxes).
- **Slate Sheet** (#151a21) / **Slate Sheet Raised** (#1b212a): inner-page tiles (formula boxes, mixed-test card, answer key), and hover fill on ghost buttons. Not used on the home page.
- **Faded Ink** (#bdbab3): secondary text, ledes, captions' figure numbers, neutral icons.
- **Pencil Grey** (#8d929a): metadata, counts, captions, unvisited states.
- **Grid Ink** (paper ink at 4.5%): the 20 px squares.
- **Hairline** (paper ink at 10%) and **Rule Line** (paper ink at 20%): block outlines and row rules. Rule Line is the standard divider on the home page.

### Named Rules
**The One Bright Mark Rule.** Only the next step gets the brightest ink: a 3 px paper-ink underline. Nothing else on the screen is underlined that heavily or filled that bright.

**The Pen Not Highlighter Rule.** Chapter colours are line and letter colour. They may fill a 14 px progress box, but never a panel, a background wash or a glow.

**The Margin Is Red Rule.** Red belongs to the margin: the rule line, ticks set in the margin, note markers. It is never an accent for headings or buttons.

## Typography

**Display Font:** Archivo, expanded via the width axis (with 'Arial Narrow', sans-serif)
**Body Font:** Atkinson Hyperlegible Next (with system-ui)
**Label/Mono Font:** Atkinson Hyperlegible Mono (with ui-monospace, Consolas)
**Symbol Font:** KaTeX_Math italic, for physics symbols only (g, N_A, R, k)

**Character:** A wide, confident grotesque for headings against a type family built for legibility. Every number that matters (counts, constants, figure numbers) is set in the mono with tabular figures, like a printed constants sheet. All four families cover Romanian diacritics.

### Hierarchy
- **Display** (650, clamp(40px, 6vw, 80px), line-height 1, width 118%, -0.035em): page h1. Measure capped around 11ch on the home page.
- **Headline** (620, clamp(26px, 3vw, 38px), 1.1, width 112%): section h2, followed by 20 px of space.
- **Title** (600, 20px, 1.25, width 108%): row titles (exercise rows, quick list at 19px/650).
- **Pen CTA** (650, clamp(19px, 1.6vw, 22px), 1.2, width 108%): the single next-step link.
- **Chapter Letter** (700, 34px, 1): A–D in the exercise rows (22px in the route) in the chapter pen.
- **Lede** (400, clamp(18px, 1.5vw, 20px), 1.6): intro copy, max 46ch, in Faded Ink; inline numbers in mono 500 Paper Ink.
- **Body** (400, 17px, 1.6): reading text; row blurbs at 16px, max 60ch.
- **Label** (mono 400, 13–14px, tabular figures): counts ("0/5", "22 var."), figure numbers ("Fig. 1"), the stepper digits. Never uppercase, never tracked out.
- **Symbol** (KaTeX_Math italic 400, 22px): constant symbols on the constants sheet.

### Named Rules
**The Set Type Rule.** Everything is set type. No handwriting or script faces, ever, however notebook-like the page is.

**The Mono Numbers Rule.** Counts, constants and figure numbers are mono with tabular figures; physics symbols are KaTeX_Math italic, exactly as in the formulas.

## Layout

**The grid.** The page background is a 20 × 20 px grid of 1 px Grid Ink lines. It is registered so a vertical line falls on the text column's left edge:

- background-position-x: `max(var(--gutter), calc(50% + 10px - var(--wrap) / 2))`, y: `0`. The `+10px` cancels the background-position percentage being taken from (viewport − 20 px).
- `--wrap` is 1180px; `--gutter` is clamp(16px, 4vw, 40px).

**The margin rule.** A fixed 1 px vertical line in Margin Rule red at `left: calc(max(var(--gutter), 50% - var(--wrap) / 2) - 40px)`, two squares left of the text. Below 1100px the text column is pushed one square in (`padding-left: calc(var(--gutter) + 20px)`) and the rule sits at `calc(var(--gutter) + 6px)`, so it stays inside the margin. At 1100px and up, a red mono margin note can be set vertically along the rule.

**Rhythm.** Spacing works in squares: 20px between a heading and its block, 40px between hero parts and at section tops, 60px at section bottoms. Small gaps of 4, 8 and 12px sit inside components; exercise rows are at least 100px (five squares) tall, quick rows 60px (three).

**Lists carry their own sheet.** The exercise list, quick list and constants sheet each repaint the 20 px grid starting at their own top edge (`background-position: 0 -1px`) so their row rules land on squares.

**Responsive.** Breakpoints at 1100px (margin note, rule position), 860px (hero stacks to one column, figure 360–400px tall, exercise rows collapse to a 40px letter column, route station names hidden, counts 11px), 720px (bottom navigation, quick rows stack title over description). Inner pages also use 960px (TOC becomes a horizontal strip).

## Elevation & Depth

The system is flat. There are no drop shadows, glows, blurs or gradients on the home page. Depth is drawn: a 1 px inset line (`box-shadow: inset 0 0 0 1px` in Hairline or Rule Line) is how a block is outlined, and `inset 0 -1px 0` is how a row is ruled. Recessed wells (Figure Well, Night Page Deep) sit behind live instruments only.

### Named Rules
**The Drawn Not Lifted Rule.** A box-shadow is allowed only as an inset 1–2 px line that draws a border or an outline state. Nothing casts a shadow or lifts on hover.

## Shapes

Corners are square (0px) on every rectangle: buttons, tiles, the figure plate, the constants sheet, chips, progress boxes. The only curves are the 20 px route stations (circles, like a compass mark on the page) and SVG figures. Borders are 1 px Rule Line; emphasis comes from weight (2–3 px paper-ink lines), not from radius or fill.

## Components

### Buttons
Ink rectangles, not pills.
- **Shape:** square (0px), 48px minimum height, 0 22px padding; small size 44px / 0 18px / 14px.
- **Primary:** Paper Ink fill with Night Page text, 600 weight. Hover goes to pure white; the trailing arrow nudges 3px right.
- **Ghost:** transparent with a 1px Rule Line inset outline; hover fills Slate Sheet.
- **Active:** scales to 0.97.
- **Focus:** 2px Paper Ink outline, 3px offset (global `:focus-visible`).

### Pen CTA (the next step)
The one primary action on the home page is a link, not a button: Pen CTA type in Paper Ink with a 20px arrow, underlined by a 3px Paper Ink bar 4px above the baseline box. On load the bar writes itself left to right (`pen-write`: scaleX 0 → 1, 0.9s, cubic-bezier(0.65, 0, 0.35, 1), 0.5s delay). Hover turns the bar white and nudges the arrow 4px. Secondary links next to it are plain 16px Faded Ink with a 1px underline at 0.2em offset.

### Route "now" line
One unbroken horizontal line across six stations (four chapters, bac models, final test).
- **Track:** 2px Rule Line from the first to the last station centre.
- **Progress:** a 2px Paper Ink line drawn over it up to the current station (`--now` index), drawn on load with `pen-write` over 1.2s, 0.3s delay.
- **Stations:** 20px circles. Pending: Night Page with a 2px Rule Line ring. Done: solid Paper Ink. Now: 2px Paper Ink ring, a 5px page-coloured gap, then a 1px ring in the chapter pen; name goes 700 Paper Ink. Hover rings the station in the chapter pen.
- **Labels:** chapter letter (22px display, chapter pen; neutral icons in Faded Ink), name (15px Faded Ink, hidden under 860px), count (13px mono, Pencil Grey).

### Exercise rows (chapters)
Chapters are ruled exercises on the sheet, not cards.
- **Layout:** four columns (60px letter, text, lesson boxes, CTA ≥180px), 24px gap, min height 100px, 20px vertical padding, ruled below with a 1px Rule Line inset; the list has a top rule.
- **Lesson boxes:** one 14px square per lesson, 4px apart: empty = 1.5px Rule Line outline, done = filled with the chapter pen.
- **Finished tick:** a Margin Red check set in the margin (46px left of the row, 30px under 860px), like a barem point.
- **Done state:** title dims to Faded Ink, blurb to Pencil Grey.
- **CTA:** 700 Paper Ink word plus a 16px arrow in the chapter pen (Faded Ink for the non-chapter rows); hover nudges the arrow 4px and tints the row with 3% paper ink.

### Figure plate
Every visual is a numbered figure. The plate is a 1px Rule Line outlined box (520px tall on desktop, 360px on mobile) with no fill; its caption is attached below inside the same outline, 10px 12px padding, 14px Pencil Grey, with "Fig. 1" in mono Faded Ink as its first column.

### Ruled quick list
A single column of 60px rows ruled with Rule Line: title (19px display 650) in a 220px column, description (15px Faded Ink), arrow in Pencil Grey that turns Paper Ink and nudges 4px on hover. Under 720px the description drops under the title.

### Constants sheet
The exam's constants page: a 4-column grid with 0 gap, each cell at least 120px tall, ruled right and bottom with 1px Rule Line inside a Rule Line outline, on its own grid. Each cell: KaTeX_Math italic symbol (22px), value in mono 500 tabular, description 13px Pencil Grey.

### Tag chips
The chapter letter chip (lesson header, stepper): chapter-pen mono letter on transparent ground, 1px Rule Line inset outline, 30px square.

### Stepper (inner pages)
A sticky strip of 40px step squares in 13px mono. Pending: Pencil Grey with a Hairline outline. Done: a check icon in the chapter pen. Current: Paper Ink text with a 1.5px Paper Ink outline (no fill).

### Navigation
Top bar 60px on Night Page with a Rule Line below; links 15px Faded Ink with an 18px line icon. Hover goes to Paper Ink with no fill; the current section gets a 2px Paper Ink underline (inset). Under 720px the links move to a bottom bar on Night Page.

### Motion
Only two things move on load: the pen underline and the route line, both drawing left to right. Arrows nudge 3–4px on hover (0.25s, cubic-bezier(0.22, 1, 0.36, 1)). Under `prefers-reduced-motion: reduce` every animation and transition is cut to 0.001ms, so both lines appear fully drawn.

### Known exceptions (inner pages)
Inner pages keep their older structure on purpose (PRODUCT.md limits their redesign to type, colour and details): the lesson side panel keeps its circular progress ring and amber TOC dots, and formula tiles keep Slate Sheet fills. The list grids restart at each list's top edge, which leaves a small jog against the page grid; this is accepted.

## Do's and Don'ts

### Do:
- **Do** put every block on the 20px grid and space in squares (20 / 40 / 60px).
- **Do** keep the red margin rule two squares (40px) left of the text column, and set margin marks (ticks, notes) in Margin Red against it.
- **Do** give the one next step the 3px Paper Ink pen underline, and nothing else that weight.
- **Do** show progress and navigation state by ink weight, outline and dimming (Paper Ink → Faded Ink → Pencil Grey), reusing the chapter pen of the scope.
- **Do** number every figure ("Fig. n" in mono) and attach its caption inside the plate's outline.
- **Do** set counts and constants in Atkinson Hyperlegible Mono with tabular figures, and physics symbols in KaTeX_Math italic.

### Don't:
- **Don't** use rounded rectangles or pills; the only circles are the route stations.
- **Don't** cast shadows, glows or blurs; an inset 1–2px line is the only allowed box-shadow.
- **Don't** fill panels or wash backgrounds with chapter colours; pens are ink.
- **Don't** introduce colours for progress or navigation states; Correct Green and Margin Red are reserved for answer feedback.
- **Don't** use handwriting or script faces for the notebook feel.
- **Don't** wrap home-page content in cards; rule rows with lines instead.
