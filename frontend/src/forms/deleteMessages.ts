/** The confirmation shown before each delete, saying what happens to linked records. */

const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`

export type DeleteMessage = { message: string; refused?: boolean }

export function organizationMessage(name: string, dealCount: number, contactCount: number): DeleteMessage {
  if (dealCount > 0) {
    return {
      refused: true,
      message: `${name} has ${plural(dealCount, 'deal')}. Move or delete them before deleting ${name}.`,
    }
  }
  if (contactCount === 0) return { message: `Delete ${name}?` }
  return { message: `Delete ${name}? Its ${plural(contactCount, 'contact')} will be kept, with no organization.` }
}

export function contactMessage(name: string, activityCount: number, dealCount: number): DeleteMessage {
  const parts = [`Delete ${name}?`]
  if (activityCount > 0) parts.push(`Their ${plural(activityCount, 'activity', 'activities')} will be deleted.`)
  if (dealCount > 0) parts.push(`Their ${plural(dealCount, 'deal')} will be kept, with no main contact.`)
  return { message: parts.join(' ') }
}

export function dealMessage(name: string, activityCount: number): DeleteMessage {
  if (activityCount === 0) return { message: `Delete ${name}? Its stage history will be deleted.` }
  return {
    message: `Delete ${name}? Its ${plural(activityCount, 'activity', 'activities')} and its stage history will be deleted.`,
  }
}

export function activityMessage(type: 'note' | 'call' | 'email'): DeleteMessage {
  return { message: `Delete this ${type}?` }
}
