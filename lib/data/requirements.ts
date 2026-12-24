// Curated requirements, with newer route facts layered over the large base file.
import { getOfficialRequirements as getBase, type OfficialRequirements } from './officialRequirements'

// ── India → Malaysia (visa exemption ends 31 Dec 2026) — Malaysian Immigration, 2026-12 ──
const IN_MY: OfficialRequirements = {
  visaType: 'Visa needed from 1 January 2027 (visa-free until 31 December 2026)',
  processNote:
    'The visa exemption for Indian nationals ends on 31 December 2026. From 1 January 2027 you need a visa before you arrive; apply on the official MyVISA portal. The Malaysia Digital Arrival Card (MDAC) is also mandatory (submit online up to 3 days before arrival).',
  sourceLabel: 'Malaysian Immigration Department — MyVISA notice',
  sourceUrl: 'https://malaysiavisa.imi.gov.my/',
  lastVerified: '2026-12',
  groups: [
    { tier: 'mandatory', label: 'Carry at the border', items: [
      { name: 'Passport', description: 'Valid at least 6 months from the date of entry.' },
      { name: 'MDAC (Digital Arrival Card)', description: 'Compulsory online submission before arrival (up to 3 days prior).' },
      { name: 'Return / onward ticket', description: 'A confirmed return or onward ticket.' },
      { name: 'Proof of accommodation', description: 'Confirmed hotel booking.' },
      { name: 'Proof of funds', description: 'Evidence of sufficient funds for your stay.' },
    ]},
    { tier: 'conditional', label: 'Visa', items: [
      { name: 'Visa (eVisa / standard)', description: 'Apply on MyVISA before travel.', conditional: 'Arriving on or after 1 January 2027' },
    ]},
  ],
}

export function getOfficialRequirements(passport: string, destination: string): OfficialRequirements | null {
  if (passport === 'India' && destination === 'Malaysia') return IN_MY
  return getBase(passport, destination)
}
