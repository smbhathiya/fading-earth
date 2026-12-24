# Still Here

34 endangered animals: how many are left, where they live, what threatens them and what is keeping them alive. Built with Next.js, with the particles and the globe drawn directly in WebGL.

```
npm install
npm run dev
```

Then open http://localhost:3000. Before going online, set `NEXT_PUBLIC_SITE_URL` to the real address so shared links show the right photo.

## Adding an animal

Each animal is one file. Pages, filters, counts, map and search update by themselves.

1. Copy any file in `content/animals/`, name it after the animal (`snow-leopard.json`) and change the details. Remove the `featured` line if there is one.
2. Collect two photos you are allowed to use, and fill in the photographer, licence and source page under `photos`. They appear on `/credits`.
3. For the floating effect, remove the background from the main photo with any tool and save it as a PNG of the same size.
4. Run:

   ```
   npm run photos -- snow-leopard main.jpg second.jpg cutout.png --focal=0.5,0.4
   ```

   `--focal` is where the face is, from 0,0 (top left) to 1,1 (bottom right). Without a cut-out, the photo gets a soft oval edge.
5. Restart `npm run dev`. If something is missing or misspelled, the error names the file and the field.

Useful fields: `count` is the number used for sorting and comparing (`null` when nobody knows), `figure` is the wording people see, `range` is a list of `[latitude, longitude, radius in km]`, and `featured` (1, 2, 3...) puts the animal on the home page in that order.

New groups, regions or threats go in `src/lib/types.ts`.

## Where things are

- `content/animals/`: all animal facts
- `src/lib/site.ts`: site name and menu
- `src/components/particle-renderer.ts`: the animal made of points
- `src/components/globe-renderer.ts`: the globe
- `src/app/globals.css`: the whole design

Photos come from Wikimedia Commons under the licences listed on `/credits`. Keep that page if you publish the site.
