
export default function DeliveryTimeline({ updates }) {
  if (!updates || updates.length === 0) {
    return <p>No delivery updates yet.</p>;
  }

  return (
    <ul>
      {updates.map((update) => {
        const date = update.created_at
          ? new Date(update.created_at)
          : null;

        const formattedDate =
          date && !Number.isNaN(date.getTime())
            ? date.toLocaleString()
            : "Date unavailable";

        return (
          <li key={update.id}>
            <strong>{update.status}</strong> —{" "}
            <span>{formattedDate}</span>

            {update.note && <p>{update.note}</p>}
          </li>
        );
      })}
    </ul>
  );
}
