// Portrait photos for the "apply online" cards, keyed by destination ISO3.
// Each one was looked at before it was added (27 Dec 2026).
// Countries in OWN use our own illustration made with Gemini (public/apply/<ISO3>.webp).
// The rest use Unsplash photos (Unsplash licence).
const OWN = new Set([
  'ARE', 'ARM', 'AUS', 'AZE', 'BHR', 'BRA', 'BTN', 'CAN', 'EGY', 'ETH', 'GBR', 'IDN', 'IND', 'ISR', 'KEN', 'KGZ', 'KHM', 'LAO', 'LKA', 'MDA', 'MDG', 'MWI', 'MYS', 'NGA', 'NZL', 'OMN', 'PAK', 'PNG', 'SAU', 'THA', 'TJK', 'TZA', 'UGA', 'USA', 'UZB', 'VNM', 'ZMB', 'ZWE',
])

const IDS: Record<string, string> = {
  ARE: '1512453979798-5ea266f8880c', ARM: '1745817238984-ecdc3877d066', AUS: '1624138784614-87fd1b6528f8',
  AZE: '1689188872801-9652a9fc2307', BHR: '1611331225468-4d1055df92de', BRA: '1516306580123-e6e52b1b7b5f',
  BTN: '1644495949450-9a0fe21b7376', CAN: '1503614472-8c93d56e92ce', EGY: '1503177119275-0aa32b3a9368',
  ETH: '1572888195250-3037a59d3578', GBR: '1529655683826-aba9b3e77383', IDN: '1537996194471-e657df975ab4',
  IND: '1564507592333-c60657eea523', ISR: '1529079875474-0a66a1f176d0', KEN: '1519659528534-7fd733a832a0',
  KGZ: '1610720684893-619cd7a5cde5', KHM: '1566706546199-a93ba33ce9f7', LAO: '1610426714962-83caa2244105',
  LKA: '1612862862126-865765df2ded', MDA: '1629045951640-fb182dba0a33', MDG: '1570742544137-3a469196c32b',
  MWI: '1775123465209-68d1af71060d', MYS: '1596422846543-75c6fc197f07', NGA: '1782977697822-aa50585579a9',
  NZL: '1591640040362-f55d95a6b2bc', OMN: '1606813332135-228593b6e201', PAK: '1514558427911-8e293bebf18c',
  PNG: '1615608178738-37d47d27c13d', SAU: '1681419671941-aa9bc9df0bfb', THA: '1528181304800-259b08848526',
  TJK: '1726547507141-524321eb781f', TZA: '1489392191049-fc10c97e64b6', UGA: '1551357141-f73a8402ceb3',
  USA: '1496588152823-86ff7695e68f', UZB: '1715540335937-f54bf332585a', VNM: '1643029891412-92f9a81a8c16',
  ZMB: '1603201236596-eb1a63eb0ede', ZWE: '1618811308896-d279d72fdf4d',
}

// High-resolution set (1200x1800 plus a 600x900 copy), made with Gemini on 2 Jan 2027.
// Bump the ?v= number when a file is replaced, so caches fetch the new one.
const SHARP = new Set([
  'ARE', 'ARM', 'AUS', 'AZE', 'BHR', 'BRA', 'BTN', 'CAN', 'EGY', 'ETH', 'GBR', 'IDN', 'IND', 'ISR', 'KEN', 'KGZ', 'KHM', 'LAO', 'LKA', 'MDA', 'MDG', 'MWI', 'MYS', 'NGA', 'NZL', 'OMN', 'PAK', 'PNG', 'SAU', 'THA', 'TJK', 'TZA', 'UGA', 'USA', 'UZB', 'VNM', 'ZMB', 'ZWE',
])

export function applyPhotoSrcSet(iso3: string): string | undefined {
  return SHARP.has(iso3)
    ? `/apply/${iso3}-600.webp?v=2 600w, /apply/${iso3}.webp?v=2 1200w`
    : undefined
}

export function applyPhoto(iso3: string): string | null {
  if (OWN.has(iso3)) return `/apply/${iso3}.webp${SHARP.has(iso3) ? '?v=2' : ''}`
  const id = IDS[iso3]
  return id ? `https://images.unsplash.com/photo-${id}?w=500&h=800&fit=crop&q=70&auto=format` : null
}
