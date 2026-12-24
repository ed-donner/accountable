export const stageDefaults = {
  New: 1000, Qualified: 2500, Proposal: 5000, Negotiation: 7500, Won: 10000, Lost: 0,
} as const
export type Stage = keyof typeof stageDefaults
export type Cents = number | string
export const stages = Object.keys(stageDefaults) as Stage[]
export const openStages = stages.slice(0, 4)

export function isClosed(stage: Stage) {
  return stage === 'Won' || stage === 'Lost'
}

export interface Deal {
  id: number
  name: string
  organization_id: number
  organization_name: string
  main_contact_id: number | null
  main_contact_name: string | null
  stage: Stage
  value_cents: number
  probability_bps: number
  expected_close_date: string | null
  actual_close_date: string | null
  position: number
}

const wholeDollars = new Intl.NumberFormat('en-US')

function dollarParts(cents: Cents) {
  const amount = BigInt(cents)
  return { whole: amount / 100n, fraction: String(amount % 100n).padStart(2, '0') }
}

export function dollarAmount(cents: Cents) {
  const { whole, fraction } = dollarParts(cents)
  return `$${wholeDollars.format(whole)}.${fraction}`
}

export function money(cents: Cents) {
  return `${dollarAmount(cents)} USD`
}

export function dollarInput(cents: number) {
  const { whole, fraction } = dollarParts(cents)
  return `${whole}.${fraction}`
}

export const probability = (bps: number) => (bps / 100).toString() + '%'

export function closeDate(deal: Deal) {
  return isClosed(deal.stage) ? deal.actual_close_date : deal.expected_close_date
}

export function isOverdueDeal(deal: Deal, today: string) {
  return !isClosed(deal.stage) && deal.expected_close_date !== null && deal.expected_close_date < today
}
