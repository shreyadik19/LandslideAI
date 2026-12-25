export default function Panel({ title, children, footer, className = '' }) {
  return (
    <div className={`panel panel-default ${className}`.trim()}>
      {title ? (
        <div className="panel-heading">
          <h3 className="panel-title">{title}</h3>
        </div>
      ) : null}
      <div className="panel-body">{children}</div>
      {footer ? <div className="panel-footer">{footer}</div> : null}
    </div>
  )
}
