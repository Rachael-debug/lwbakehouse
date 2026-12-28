# La Weekend Bakehouse

Website for La Weekend Bakehouse: cookies, banana bread and brownies. Built with Next.js and TypeScript, with no other runtime libraries.

```bash
npm install
npm run dev
```

## What to change

| To change                                  | Open                                              |
| ------------------------------------------ | ------------------------------------------------- |
| Prices, descriptions, allergens, questions | `lib/menu.ts`                                     |
| WhatsApp number, site description          | `lib/site.ts`                                     |
| Colours                                    | the variables at the top of `app/styles/base.css` |
| Photos                                     | `public/images`, keeping the same file names      |

## Before launch

`confirmed` in `lib/site.ts` is `false`. While it is, the site shows "sample" notes and asks search engines not to list it. Set it to `true` once the bakery has confirmed:

- [ ] prices, sizes and flavours
- [ ] ingredients and allergens
- [ ] the Thursday order deadline, delivery and payment answers
- [ ] claims such as "chopped by hand"
- [ ] the WhatsApp number

The food photos are AI-generated placeholders. Replace them with the bakery's own before launch.

## How it moves

- `components/Hero.tsx` cuts one photo into 24 snapshots and assembles them as you scroll.
- `components/BakeAndBox.tsx` plays 36 frames of dough baking, then drops the cookie into the box.
- `lib/travel.tsx` carries a photo from the home page to its own page with the View Transitions API. Browsers without it change page normally.
- `lib/motion.ts` runs every animation from one shared loop. Visitors who ask for reduced motion get a calmer version.

Orders are not stored on a server. They stay in the visitor's browser until sent on WhatsApp.
