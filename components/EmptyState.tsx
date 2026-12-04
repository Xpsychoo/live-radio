interface Props {
  icon: string;
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}

/** Friendly placeholder for an empty list, with an action that gets the listener going. */
export default function EmptyState({ icon, title, text, action }: Props) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action && (
        <button className="empty-action" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
