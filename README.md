<h1 align="center">Pişti</h1>

<p align="center">
  <b>Ürününüz pazaryerinde kiminle pişti?</b><br>
  One product link in. One screen out: who sells the same product, at what price, what customers say, and what your page should say.
</p>

<p align="center">
  <img src="docs/screenshots/landing.jpg" alt="The Pişti landing page: a link box, analysis depth and a hand of marketplace cards" width="900">
</p>

Pişti is for brands that sell on their own site. The same product is usually also on marketplaces, sold by others, at other prices, with reviews the brand never sees on its own page. Pişti puts that picture on one screen and calls it a **kit**.

The No Deck team built it at Buildathon '26. The interface is in Turkish.

## What is in this repository

This is the **open-source edition**. It has:

- the whole interface: the landing page and the kit screen,
- the kit format (`src/lib/kit.ts`) and the code that turns a kit into what the screen shows (`src/lib/view.ts`, `src/lib/answers.ts`, `src/lib/market.ts`),
- four example kits (`src/lib/examples/`),
- the PDF export of a kit.

It does **not** have the engine: the code that reads shops, analyses reviews and makes the image and the video. Without it the app cannot build a kit from a new link. The link box, the agent chat and the image editor answer with a short notice. Everything else works on the example kits.

## The kit screen

<p align="center">
  <img src="docs/screenshots/kit-tefal.jpg" alt="A kit for a frying pan: scene image, page coach, price chart across marketplaces, return and complaint reasons" width="900">
</p>

| Part | What it shows |
| --- | --- |
| **Pazardaki yeriniz** | Every offer for the same product, shop by shop, on one price line. Your price, the median, the cheapest offer. |
| **Müşteri sesi** | What reviews praise, what they complain about, what buyers ask. Each topic keeps the customer sentences it came from. |
| **İade ve şikâyet nedenleri** | Reviews counted by reason: defect, shipping, return and others. |
| **Sayfa koçu** | Changes for your own product page, each tied to a customer topic, with a line you can paste. |
| **Görsel ve video** | A use scene made from the product photo, and a 5 second video. |
| **Mutfak** | The steps of the run and how long each took. |
| **PDF** | The kit as a file you can send. |

<p align="center">
  <img src="docs/screenshots/kit-arzum.jpg" alt="A kit for a coffee machine sold on the brand's own site" width="900">
</p>

## Example kits

<p align="center">
  <img src="docs/screenshots/example-kits.jpg" alt="Four example kit cards: a coffee machine, a frying pan, a vacuum flask and a brick set" width="900">
</p>

The four kits come from real runs on 2 December 2026 and are frozen as JSON. Before publication they were edited:

- Seller names are replaced with `Satıcı 1`, `Satıcı 2` and so on.
- Names of people and of companies inside review texts are replaced with neutral words.
- The review sentences themselves are real customer sentences. They carry no reviewer name; the data never had one.
- The scene images and videos are files on the media provider's servers, and product photos are on the shops' servers. If those links stop working, the images will be missing; the rest of the kit still opens.

## Run it

You need Node 24 and pnpm. (The tests use Node's built-in TypeScript support.)

```bash
pnpm install
```

```bash
pnpm dev
```

Open http://localhost:3000 and pick one of the ready kits.

No key is needed. Two optional settings are in `.env.example`.

The three test files run with Node alone:

```bash
node --test src/lib/view.test.ts src/lib/agent-scene.test.ts src/lib/review-about.test.ts
```

## Built with

Next.js 16, React 19, Tailwind CSS 4, Motion, `@react-pdf/renderer`.

The full product also used Wiro for the language model calls, Scrape.do to fetch pages and fal for the image and the video. None of them is called by this edition.

## Team

No Deck: Atakan Yaman and Ali Doğaner.

## Licence

The code is under the [MIT licence](LICENSE).

Not covered by it:

- Shop and brand logos in `public/logos/` and `ali/arayuz/logolar/`. They belong to their owners and are here only to label the shops.
- The fonts in `src/assets/fonts/`. They are under the SIL Open Font License; see `src/assets/fonts/OFL.txt`.
- The review texts and product names in the example kits. They belong to their writers and brands.
