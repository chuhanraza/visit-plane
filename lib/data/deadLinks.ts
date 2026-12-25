// Official links found dead on 25 Dec 2026 (NXDOMAIN or 404), mapped to the live
// official site. Applied to article markdown at render time.
const DEAD_LINKS: [RegExp, string][] = [
  [/https?:\/\/abuja\.emb\.mfa\.gov\.tr\/?(?![\w\-.\/?=%])/g, 'https://abuja-emb.mfa.gov.tr/'],
  [/https:\/\/hayya\.qatar\.qa\/?(?![\w\-.\/?=%])/g, 'https://hayya.qa/'],
  [/https:\/\/pak\.tasheer\.com\/?(?![\w\-.\/?=%])/g, 'https://visa.mofa.gov.sa/'],
  [/https:\/\/www\.turkeyvis-pk\.com\/?(?![\w\-.\/?=%])/g, 'https://www.evisa.gov.tr/'],
  [/https:\/\/daka\.be\.mfa\.gov\.tr\/?(?![\w\-.\/?=%])/g, 'https://dhaka-emb.mfa.gov.tr/'],
  [/https:\/\/www\.vistos\.mne\.gov\.pt\/en\/?(?![\w\-.\/?=%])/g, 'https://vistos.mne.gov.pt/'],
  [/https:\/\/molina\.imigrasi\.go\.id\/?(?![\w\-.\/?=%])/g, 'https://evisa.imigrasi.go.id/'],
  [/https:\/\/www\.visitmexico\.com\/?(?![\w\-.\/?=%])/g, 'https://visitmexico.com/'],
  [/https:\/\/www\.ehome\.dha\.gov\.za\/?(?![\w\-.\/?=%])/g, 'https://ehome.dha.gov.za/'],
  [/https:\/\/www\.travelchina\.gov\.cn\/?(?![\w\-.\/?=%])/g, 'https://www.visaforchina.cn/'],
  [/https:\/\/studyinthestates\.dhs\.gov\/students\/work(?![\w\-.\/?=%])/g, 'https://studyinthestates.dhs.gov/'],
  [/https:\/\/immi\.homeaffairs\.gov\.au\/visas\/getting-a-visa\/visa-listing\/student-500\/genuine-student(?![\w\-.\/?=%])/g, 'https://immi.homeaffairs.gov.au/'],
  [/https:\/\/www\.campusfrance\.org\/en\/how-apply-visa(?![\w\-.\/?=%])/g, 'https://www.campusfrance.org/'],
  [/https:\/\/www\.immigration\.govt\.nz\/new-zealand-visas\/options\/(study|visit|nzeta)(?![\w\-.\/?=%])/g, 'https://www.immigration.govt.nz/'],
  [/https:\/\/www\.gov\.uk\/visa-rejection(?![\w\-.\/?=%])/g, 'https://www.gov.uk/browse/visas-immigration'],
  [/https:\/\/www\.experienceoman\.om\/?(?![\w\-.\/?=%])/g, 'https://evisa.rop.gov.om/'],
  [/https:\/\/vistoperitalia\.esteri\.it\/home\/en(?![\w\-.\/?=%])/g, 'https://vistoperitalia.esteri.it/'],
  [/https:\/\/www\.sem\.admin\.ch\/sem\/en\/home\.html(?![\w\-.\/?=%])/g, 'https://www.sem.admin.ch/'],
  [/https:\/\/immigration\.gov\.mv\/visa\/(?![\w\-.\/?=%])/g, 'https://immigration.gov.mv/'],
  [/https:\/\/newdelhi\.mofa\.go\.ug\/node\/18(?![\w\-.\/?=%])/g, 'https://newdelhi.mofa.go.ug/'],
  [/https:\/\/immigration\.gov\.ng\/wp-content\/uploads\/2026\/04\/SERVICE-LEVEL-AGREEMENT-2026_\.pdf(?![\w\-.\/?=%])/g, 'https://immigration.gov.ng/'],
  [/https:\/\/invest\.gov\.kg\/visa-free-regime\/(?![\w\-.\/?=%])/g, 'https://invest.gov.kg/'],
  [/https:\/\/www\.dha\.gov\.za\/index\.php\/immigration-services\/visas(?![\w\-.\/?=%])/g, 'https://www.dha.gov.za/'],
  [/https:\/\/www\.imi\.gov\.my\/index\.php\/en\/main-services\/visa\/temporary-visit-pass-tvp\/visit\.html/g, 'https://malaysiavisa.imi.gov.my/'],
]

export function fixDeadLinks(markdown: string): string {
  return DEAD_LINKS.reduce((text, [dead, live]) => text.replace(dead, live), markdown)
}
