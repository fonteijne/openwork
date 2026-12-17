# MediaCard

A generated visual (SVG or image) on a warm stage with its file name, size and an Open action.

## Props
- `children`: the image or inline SVG. `name`, `meta`, `action` (default "Open in panel"), `onOpen`.

## Rules
- Stage is a warm vertical gradient (`#f3f0ea → #eae6df`) with 16px padding; the visual itself gets 10px corners and a soft float shadow.
- Several images: use the inline slider (4 = 224px tall, 4+ = 132px tall) and open any image in the fullscreen lightbox.
