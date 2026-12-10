/** Blocks the size of the content, so the layout doesn't jump when data arrives (§5.6). */
export function Skeleton({
  height = 16,
  width = '100%',
  style,
}: {
  height?: number
  width?: number | string
  style?: React.CSSProperties
}) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden />
}

export function PageSkeleton() {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      <Skeleton height={34} width={280} />
      <div className="panel">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} height={20} style={{ margin: '14px 0' }} />
        ))}
      </div>
    </div>
  )
}

export function ErrorPanel({
  message = "Couldn't load this page. Check that the app is running, then refresh.",
}: {
  message?: string
}) {
  return (
    <div className="panel empty" role="alert">
      <strong>Something went wrong.</strong>
      {message}
    </div>
  )
}
