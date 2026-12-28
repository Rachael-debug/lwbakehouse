/** Change this file before launch. Everything here shows on the site. */
export const site = {
  name: 'La Weekend Bakehouse',
  description:
    'Cookies, banana bread and brownies for slow mornings. Build a box and order on WhatsApp.',
  /** International form, no plus sign: 0703 285 2355 */
  whatsapp: '2347032852355',
  whatsappLabel: '0703 285 2355',
  /**
   * Turn this on once the bakery has confirmed prices, allergens and order times.
   * While it is false the site shows a "sample" note and asks Google not to list it.
   */
  confirmed: false,
};

export const whatsappLink = (text: string) =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
