# Share image and app icons

`public/og-image.svg` is the editable 1200×630 social preview source. Its PNG
copy (`public/og-image-world.png`) is used by social crawlers. `public/favicon.svg`
is the editable app icon source; the versioned SVG and PNG copies help platforms
fetch the new artwork instead of cached icons.

Regenerate the PNG assets after editing either SVG:

```sh
rsvg-convert -w 1200 -h 630 public/og-image.svg -o public/og-image-world.png
cp public/favicon.svg public/favicon-world.svg
rsvg-convert -w 512 -h 512 public/favicon.svg -o public/icon-world-512.png
rsvg-convert -w 192 -h 192 public/favicon.svg -o public/icon-world-192.png
rsvg-convert -w 180 -h 180 public/favicon.svg -o public/apple-touch-icon-world.png
```
