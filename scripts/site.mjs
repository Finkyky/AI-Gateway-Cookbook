export const defaultSite = 'https://finkyky.github.io/AI-Gateway-Cookbook/'
const domain = process.env.BOOK_DOMAIN?.trim().toLowerCase()
if (domain && !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
  throw new Error('BOOK_DOMAIN must be a hostname without scheme, port or path')
}
export const siteUrl = domain ? `https://${domain}/` : defaultSite
