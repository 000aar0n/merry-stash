# Merry Stash

A private Christmas album for gifts received. Choose Aaron, David, Lei, or Audrey. Take or choose a photo, add the giver, then track thank-yous by year.

## Build

Use Node.js 24. Run `node build.mjs` to bundle the HTML and cover into `dist/server/index.js`. Run `node --test album.test.mjs` after building.

The Worker needs a private R2 binding named BUCKET. Keep owner-only authentication in front of every route. The Worker relies on the hosting platform for access control. Do not expose the Worker directly to the public.

Photos and gift details live in R2, outside Git. The [decorative cover photograph](https://images.unsplash.com/photo-1482517967863-00e15c9b44be?w=800&q=85) comes from Unsplash.

## GitHub Pages

Publish main from /docs. The public picker links to the private album. All photos and uploads stay on the authenticated Worker.
