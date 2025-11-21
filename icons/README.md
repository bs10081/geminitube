# Extension Icons

This directory should contain three icon files for the Chrome extension:

- `icon16.png` - 16x16 pixels (toolbar icon)
- `icon48.png` - 48x48 pixels (extension management page)
- `icon128.png` - 128x128 pixels (Chrome Web Store)

## Quick Setup

### Option 1: Use an online tool

1. Go to a favicon generator like [favicon.io](https://favicon.io/) or [realfavicongenerator.net](https://realfavicongenerator.net/)
2. Create a simple black icon with a play symbol (▶)
3. Download and rename the files to match the sizes above

### Option 2: Create with ImageMagick

If you have ImageMagick installed:

```bash
# Create a simple black circle with play icon
convert -size 128x128 xc:white -fill black -draw "circle 64,64 64,24" icon128.png
convert icon128.png -resize 48x48 icon48.png
convert icon128.png -resize 16x16 icon16.png
```

### Option 3: Use SVG and convert

Create a simple SVG icon and use an online converter to create PNG files at the required sizes.

## Design Guidelines

The icons should follow the minimalist black and white design:

- Use solid black (#000000) on white background
- Simple geometric shapes
- Clear and recognizable at small sizes
- Consider using a play button (▶) or video symbol

## Temporary Placeholder

For development, you can use any 16x16, 48x48, and 128x128 PNG files as placeholders.
The extension will load without proper icons, but they're required for a polished experience.
