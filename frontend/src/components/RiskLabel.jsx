const LABEL_CLASSES = {
  Low: 'label-success',
  Moderate: 'label-warning',
  High: 'label-high',
  Critical: 'label-danger',
}

export default function RiskLabel({ level }) {
  const display = LABEL_CLASSES[level] ? level : 'No Data'
  return (
    <span className={`label ${LABEL_CLASSES[level] || 'label-default'}`}>
      {display}
    </span>
  )
}
