# 2. DESIGN
## Look and feel
- Palette: deep indigo `#1e1b4b`, violet `#7c3aed`, pink `#ec4899`, teal `#14b8a6`, light `#f8fafc`.
- Rounded cards (16 px), soft shadows, big touch targets (min 44 px high).
- Font: system UI stack (fast on phones).

## Mobile-first rules
1. Single column on screens under 640 px; columns stack automatically.
2. Inputs 16 px or larger (stops iPhone auto-zoom).
3. Buttons full width on phones.
4. Navigation lives in the side menu (hamburger on phones).
5. Tables become scrollable `st.dataframe` widgets, never wider than the screen.

## Login / Register motion
| Screen | Animation |
|---|---|
| Sign in | Glowing particle network that follows finger/mouse + card slides up |
| Register | Rising colourful bubbles + card flips in |
| Success | Balloons / toast |
Animations stop when the phone has *Reduce motion* turned on.

## Screens
Auth - Shop - Cart - My Orders | Dashboard - Products - POS - Orders - Returns - Reviews - Analytics - Assistant

## Canva note
Logo, banner and product photos can be designed in Canva, exported as PNG/JPG, and uploaded in **Products > Add**. The animated backgrounds are coded, so no Canva embed is needed.
