---
name: OpsFlow
description: One square is one order. Ink is done, flame is waiting for someone.
colors:
  ground: "#f6f7f7"
  paper: "#ffffff"
  ink: "#0b0c0d"
  soft: "#5a5f62"
  faint: "#7d8386"
  line: "#dfe2e3"
  line-strong: "#c3c8ca"
  empty: "#d9dddf"
  flame: "#ff4f1a"
  flame-text: "#b8300a"
typography:
  display:
    fontFamily: Geist
    fontSize: clamp(2.125rem, 1.6rem + 2vw, 3.25rem)
    fontWeight: 500
    lineHeight: 1.06
    letterSpacing: -0.04em
  title:
    fontFamily: Geist
    fontSize: 1.1875rem
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.025em
  body:
    fontFamily: Geist
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: Geist
    fontSize: 1.0625rem
    fontWeight: 600
    letterSpacing: -0.02em
  label:
    fontFamily: Geist
    fontSize: 0.8125rem
    fontWeight: 400
rounded:
  square: 3px
  control: 7px
  raised: 10px
  dialog: 14px
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: 0.375rem 1rem
    height: 2.5rem
  button-line:
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: 0.375rem 1rem
    height: 2.5rem
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: 0.5rem 0.75rem
---

# Design System: OpsFlow

## Overview

An operation is a pile of orders, so the interface shows every one of them. The square is the only graphic device: it is an order on Today, a share of the minimum in stock, a share of the limit in plans, a permission in team, and a sum of money in revenue. Everything else is type and hairlines on a cool, near-white ground.

## Colors

- **Ink** (#0b0c0d): text, primary buttons, and settled squares.
- **Flame** (#ff4f1a): a square that waits for someone, and the ring on a selected one. Never text, never a button, never decoration.
- **Flame text** (#b8300a): form errors only. Flame itself is too light to read at text size.
- **Soft** (#5a5f62): secondary text. **Faint** (#7d8386): the second line of a display heading only, since it is legible at large sizes and nowhere else.
- **Empty** (#d9dddf): cancelled orders and the unfilled part of a meter.
- **Line** (#dfe2e3) divides rows. **Line strong** (#c3c8ca) outlines controls.

**If flame is on screen, there is something to do.** An empty queue has none.

## Typography

Geist, with tabular figures everywhere. Headings are weight 500 at display size and 600 at title size. A page heading may state the situation in two lines, the second in faint: "8 pedidos para expedir. 2 para confirmar, 4 produtos acabando."

## Layout

- Content up to 1440px, with 56px side margins that shrink to 16px on a phone.
- Navigation is a line of text above the page. On a phone it moves to a bar under the thumb.
- Sections are separated by space and a hairline, not by boxes.
- Lists are rows with hairlines. On a phone a row keeps its action and moves details to a second line.

## Elevation & Depth

Flat. Only what floats over the page has a shadow: the selected order's card and the account menu (`.raised`), and dialogs.

## Shapes

Squares have 3px corners, controls 7px, the floating card 10px, dialogs 14px.

## Components

- **Order square** (`.square`): flame waits to ship, hollow with a 2px ink outline waits for confirmation, solid ink has shipped, grey was cancelled. Always paired with a label or an accessible name.
- **Order grid** (`OrderGrid`): one column a day, settled orders at the bottom. The card rests beside its column and never covers a square. One tab stop, arrow keys inside. On a phone, the last 10 days.
- **Meter** (`Meter`): twenty squares, always next to the exact numbers.
- **Buttons:** one solid ink button per view. Repeated row actions are outlined.
- **Loading** uses skeleton lines. **Empty** states say what is missing in one sentence.
- **Motion** only shows a change of state, in 150 to 250 ms, and stops under reduced motion.

## Do's and Don'ts

- Do let the screen that shows a state be the screen where it changes.
- Do use one name per state everywhere: "Para confirmar", "Para expedir", "Expedido", "Cancelado".
- Don't signal a state by color alone.
- Don't add a second accent, an icon set as decoration, cards around content, or small labels above headings.
- Don't draw money and orders with squares of the same size.
