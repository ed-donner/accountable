/** Un site web, ouvert dans un nouvel onglet. */
export const WebsiteLink = ({ url }: { url: string }) =>
  url ? (
    <a className="link" href={url} target="_blank" rel="noreferrer">
      {url.replace(/^https?:\/\/(www\.)?/, '')}
    </a>
  ) : null

/** Une adresse e-mail, coupée de préférence après « @ » si la place manque. */
export function EmailLink({ email }: { email: string }) {
  const at = email.indexOf('@') + 1
  return email ? (
    <a className="link" href={`mailto:${email}`}>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </a>
  ) : null
}
