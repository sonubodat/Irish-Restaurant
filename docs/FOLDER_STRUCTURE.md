# Folder structure

    docs/                  these documents (text only)
    3d/                    design and model sources, not served (see 3d/README.md)
      pint/                photo/ (Blender, TextureCraft), forma/ (early experiment)
      pub-scene/           scene.py, textures/, greybox/, storyboard/, design/
    src/
      pages/               index, about, menu, drinks, specials, gallery, reviews,
                           private-events, jobs, contact, reserve, privacy, 404,
                           robots.txt.ts, sitemap.xml.ts
      layouts/Base.astro
      components/
        home/              Hero, MenuCards, Visit
        layout/            Header, Footer
        forms/             ReservationForm, RequestCart
        ui/                ConsentBanner, ContactActions, HoursTable, PageIntro, Placeholder
      scripts/             cart.ts, consent.ts, reserve.ts, scroll.ts,
                           motion.ts, pint-turn.ts, pint-life.ts, pub.ts, pub-3d.ts
      scripts/three/       hero.ts, pint.ts, atmosphere.ts (unused, kept)
      data/                site, menu, drinks, specials, hours, reviews, gallery,
                           events, jobs (.json)
      lib/                 reservation-schema.ts (shared validation)
      styles/global.css
    worker/                index.ts (API), email.ts (Resend messages)
    tests/                 reservation.test.ts
    public/                _headers, images/ (glass, pint, pub, liquid), fonts/, models/
    root                   astro.config.mjs, wrangler.jsonc, tsconfig.json,
                           package.json, .dev.vars.example

Empty folders hold a `.gitkeep`.

## Private files (never copy into docs, src or public)
They live in `_private/` (gitignored) and never go into `3d/` either: quotations, internal spreadsheet, client emails, everything in `_private/`. The old `package-lock.json` was moved to `_private/`.
