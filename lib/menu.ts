export type BakeId = 'cookies' | 'brownies' | 'banana-bread';
export type Piece = 'cookie' | 'brownie' | 'slice';

export type Bake = {
  id: BakeId;
  name: string;
  price: number;
  unit: string;
  short: string;
  long: string;
  inside: string;
  allergens: string;
  keep: string;
  warm: string;
  image: string;
  alt: string;
  focus: string;
  background: string;
  cursor: string;
  piece: Piece;
};

/** The menu. Change words and prices here and the whole site follows. */
export const bakes: Bake[] = [
  {
    id: 'cookies',
    name: 'Cookies',
    price: 9000,
    unit: 'for six',
    short: 'Crisp at the edge, soft in the middle, and generous with the chocolate.',
    long: 'The one everybody reaches for first. Thick enough to need both hands, with chunks instead of chips so every bite is a slightly different argument for having another.',
    inside: 'Wheat flour, butter, brown sugar, eggs, dark chocolate, vanilla, sea salt.',
    allergens:
      'Wheat, milk, egg. The chocolate may contain soya. Made in a kitchen that also handles nuts.',
    keep: 'Four to five days in an airtight tin, or three months in the freezer.',
    warm: 'Four minutes in a low oven, until the chocolate moves.',
    image: '/images/cookies.webp',
    alt: 'A tall stack of chocolate chip cookies on a scalloped plate, one with a bite taken out',
    focus: '50% 60%',
    background: '#fbd458',
    cursor: 'take a look',
    piece: 'cookie',
  },
  {
    id: 'brownies',
    name: 'Brownies',
    price: 8000,
    unit: 'for four',
    short: 'Crackly on top, pure fudge underneath.',
    long: 'A paper-thin top that shatters, then nothing but fudge. If you like your brownies cakey, we wish you well, but these aren’t those.',
    inside: 'Dark chocolate, butter, sugar, eggs, wheat flour, cocoa, sea salt.',
    allergens:
      'Wheat, milk, egg. The chocolate may contain soya. Made in a kitchen that also handles nuts.',
    keep: 'Three to four days, airtight, or three months in the freezer.',
    warm: 'Ten seconds in the microwave. With ice cream, twenty.',
    image: '/images/brownies.webp',
    alt: 'Four fudgy brownies stacked on a red plate with two cherries',
    focus: '50% 50%',
    background: '#f3a3ab',
    cursor: 'go on, then',
    piece: 'brownie',
  },
  {
    id: 'banana-bread',
    name: 'Banana bread',
    price: 9500,
    unit: 'a loaf',
    short:
      'Made with bananas so ripe they’re nearly in trouble. Toast it, butter it, take your time.',
    long: 'A dark caramel crust, a soft crumb and a whole banana lying across the top like it owns the place. Good on Saturday, better on Sunday, toast on Monday.',
    inside: 'Ripe bananas, wheat flour, butter, brown sugar, eggs, cinnamon, vanilla.',
    allergens: 'Wheat, milk, egg. Made in a kitchen that also handles nuts.',
    keep: 'About four days, wrapped. Slice before you freeze it.',
    warm: 'Straight in the toaster. Butter is not optional.',
    image: '/images/loaf.webp',
    alt: 'Banana bread with two slices cut and butter melting on one',
    focus: '40% 50%',
    background: '#a9cfe4',
    cursor: 'cut a slice',
    piece: 'slice',
  },
];

export const BOX_PRICE = 9500;
export const WRAP_PRICE = 1500;

export const pieces: Record<Piece, { name: string; one: string; many: string; image: string }> = {
  cookie: { name: 'Cookie', one: 'cookie', many: 'cookies', image: '/images/ck.webp' },
  brownie: { name: 'Brownie', one: 'brownie', many: 'brownies', image: '/images/k-brownie.webp' },
  slice: {
    name: 'Banana bread',
    one: 'slice of banana bread',
    many: 'slices of banana bread',
    image: '/images/k-slice.webp',
  },
};

export const questions: { q: string; a: string }[] = [
  {
    q: 'Can I order for today?',
    a: 'Usually not. We bake to order for the weekend, so please get yours in by Thursday evening. If you’re stuck, WhatsApp us anyway. There’s sometimes a spare tray.',
  },
  {
    q: 'Do you deliver?',
    a: 'Yes. Tell us your area when you order and we’ll confirm the fee and a delivery time. You can also collect.',
  },
  { q: 'How do I pay?', a: 'By bank transfer, once we’ve confirmed your order.' },
  {
    q: 'I have an allergy. Is it safe?',
    a: 'We use wheat, milk, eggs, soya and nuts in one kitchen, so we can’t promise that anything is free from traces. If your allergy is severe, please don’t risk it.',
  },
  {
    q: 'Can you bake for a party or an office?',
    a: 'We’d love to. Tell us the date and roughly how many people. A week’s notice is ideal for anything over fifty pieces.',
  },
  {
    q: 'What if my plans change?',
    a: 'Tell us before Thursday evening and we’ll move or cancel your order. After that we’ve bought the ingredients.',
  },
  { q: 'Something wasn’t right.', a: 'Send us a photo the same day and we’ll put it right.' },
];

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
