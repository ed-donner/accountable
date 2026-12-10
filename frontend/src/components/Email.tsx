import { emailParts } from '../lib/format'

/** An email that wraps at the "@" when its column is narrow. */
export function Email({ value }: { value: string | null }) {
  const parts = emailParts(value)
  if (!parts) return <>—</>
  return (
    <>
      {parts[0]}
      <wbr />
      {parts[1]}
    </>
  )
}
