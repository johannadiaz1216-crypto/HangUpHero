// Removes contact details and long numbers from a member's message before it is stored.
// Errs on the side of removing too much: a stored check only needs the gist of the scam.

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
// Links with a scheme or www, then bare domains like bit.ly/abc or secure-bank.com.
// Trailing sentence punctuation (.,;:!?) is left in place.
const URL_WITH_SCHEME = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]*[^\s<>"')\].,;:!?]/gi
const BARE_DOMAIN = /\b(?:[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?\.)+[A-Z]{2,24}\b(?:\/(?:[^\s<>"')\]]*[^\s<>"')\].,;:!?])?)?/gi
// US-style phone numbers: +1 (555) 555-5555, 555.555.5555, 5555555555, 555-5555.
const PHONE =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\b\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b|\b\d{3}[\s.-]\d{4}\b/g
// Any run of 6 or more digits, even split by spaces or dashes (card numbers, codes, accounts).
const LONG_NUMBER = /\d(?:[\s-]?\d){5,}/g

export function scrubMessage(text) {
  return String(text)
    .replace(EMAIL, '[email]')
    .replace(URL_WITH_SCHEME, '[link]')
    .replace(BARE_DOMAIN, '[link]')
    .replace(PHONE, '[phone]')
    .replace(LONG_NUMBER, '[number]')
}
