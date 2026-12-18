import { Fragment, type ReactNode } from 'react'

/** Puts elements where a message has `{name}` placeholders: `fill(t('timeline.moved'), { from: <Chip />, to: <Chip /> })`. */
export function fill(message: string, nodes: Record<string, ReactNode>): ReactNode {
  return message.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1]
    return <Fragment key={index}>{name && name in nodes ? nodes[name] : part}</Fragment>
  })
}
