/** Internal link to the canonical route page. It exists for every passport/destination
 *  pair in the database, unlike the older flat SEO templates. */
const DB_NAME: Record<string, string> = { Czechia: 'Czech Republic' }

export function visaHref(passport: string, destination: string): string {
  const name = (n: string) => encodeURIComponent(DB_NAME[n] ?? n)
  return `/visa/${name(passport)}/${name(destination)}`
}
