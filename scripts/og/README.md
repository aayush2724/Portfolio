# Share image, pictures of the city and app icons

`public/world-wide.webp` and `public/world-tall.webp` are frames of the city's own title film. They
show while the 3D world loads, and stay as the backdrop where it cannot run.

`public/city/` holds the pictures of the text version: one of each section's place, the map from
above, the road, the skyline and the car, by night and again by day in `day/`. A `-tall` file is
the same place for upright screens. A `-paint` file covers only the car's paint, which
the page tints in the visitor's colour. The films in `film/` are the night pictures in
motion. All of them were photographed inside the running city, so they keep the old view when the
city changes.

`scripts/og/share.html` is the 1200×630 link preview: the wide picture with the name over it. To
make it again, run `npm run dev`, open `/scripts/og/share.html` in a 1200×630 window and save a
screenshot as `public/og-image-city.jpg`.

`public/favicon.svg` is the app icon. The `-city` copies carry a new name so that platforms fetch
the new artwork instead of a cached one. After editing the icon:

```sh
cp public/favicon.svg public/favicon-city.svg
rsvg-convert -w 512 -h 512 public/favicon.svg -o public/icon-city-512.png
rsvg-convert -w 192 -h 192 public/favicon.svg -o public/icon-city-192.png
rsvg-convert -w 180 -h 180 public/favicon.svg -o public/apple-touch-icon-city.png
```
