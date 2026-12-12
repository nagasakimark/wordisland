// English helpers: numbers in words and a/an.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function numberWords(n) {
  n = Math.round(n);
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numberWords(n % 100) : '');
  return String(n);
}
// Foods the textbook says without "a" ("I'd like pizza.").
const NO_ARTICLE = new Set(['milk', 'juice', 'bread', 'rice', 'soup', 'salad', 'spaghetti', 'curry and rice', 'ramen', 'pizza', 'sushi', 'cake', 'ice cream', 'water', 'green tea', 'tea']);
export function withArticle(name) {
  if (NO_ARTICLE.has(name)) return name;
  return (/^[aeiou]/i.test(name) ? 'an ' : 'a ') + name;
}
