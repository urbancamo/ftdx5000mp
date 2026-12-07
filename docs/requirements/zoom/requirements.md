# Zooming service manual images

Asked for by the owner (2026-12-07): zoom in and out of service manual images, for example on a part's page
(`/parts/vrf/C2005`), so that small labels on the layout drawings can be read.

## What the reader gets

- **Parts layout drawings:** buttons to zoom out, zoom in, see the whole board and return to the shaded square; drag to
  move; pinch, or ⌘/Ctrl and scroll, to zoom towards the pointer; `+`, `−`, `0` and the arrow keys. The page still opens
  close up on the square (on the whole board if none can be marked), and the square stays in place at every zoom. Ordinary scrolling is unchanged.
- **Technical Supplement figures:** selecting one opens it full screen in the same viewer (with ⌘/Ctrl-click still
  opening the picture in a new tab). Other publications' figures are unchanged.
- **Range:** from the whole drawing to twice its full resolution.

## Not wanted

- Changing the pictures themselves, or their attribution.
- Taking over page scrolling.

## Approach

A small viewer of our own (`apps/web/src/library/ZoomView.tsx`) over a scrolling frame: zoom is the picture's width
relative to the frame, so overlays placed in percentages stay put. A pan-and-zoom library was considered and not used:
it adds a dependency and takes over scrolling.
