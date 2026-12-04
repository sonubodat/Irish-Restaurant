# Folder structure

## Now
    docs/                 these documents
    src/
      pages/index.astro
      layouts/Base.astro
      components/home/    Hero, MenuCards, Visit
      components/layout/  Header, Footer
      components/ui/      (empty)
      components/forms/   (empty) ReservationForm, Cart
      scripts/scroll.ts
      scripts/three/      hero, bottle, atmosphere
      data/               site.json, menu.json, hours.json
      lib/                (empty) shared validation
      styles/global.css
    worker/               (empty) API
    tests/                (empty)
    public/               images, models, fonts

Empty folders hold a `.gitkeep`.

## To be added while building
    src/pages/     about menu drinks specials gallery reviews private-events jobs contact reserve privacy 404
    src/data/      drinks specials reviews gallery events jobs (.json)
    src/scripts/   cart.ts reserve.ts
    src/lib/       reservation-schema.ts
    worker/        index.ts email.ts
    tests/         reservation.test.ts
    root           wrangler.jsonc tsconfig.json .dev.vars.example

## Private files (never copy into docs, src or public)
Quotations, internal spreadsheet, client emails, `1.md`, `_private/`. The old `package-lock.json` was moved to `_private/`.
