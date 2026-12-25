# Merry Stash

[Open the public albums](https://000aar0n.github.io/merry-stash/). Anyone can view gifts and upload a photo without signing in. Only share photos and details intended for public viewing. New gifts can be edited or deleted using the original browser while its local storage is intact. Earlier gifts are read-only.

GitHub Pages serves docs/index.html from main. Copy index.html to docs/index.html after interface changes. The public Worker handles photos and metadata in the BUCKET R2 binding. Never commit uploaded photos or edit tokens.

Use Node.js 24. Run `node build.mjs` and `node --test album.test.mjs` before deploying the Worker. The [cover photograph](https://images.unsplash.com/photo-1482517967863-00e15c9b44be?w=800&q=85) comes from Unsplash.
