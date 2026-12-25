export default function SampleBadge({ text = 'Sample data', title }) {
  return (
    <span className="label label-info sample-badge" title={title}>
      {text}
    </span>
  )
}
