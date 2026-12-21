function availabilityMessage({ status, error, isPaused, fullyBooked, available }) {
  if (status === 'loading') return 'Loading pickup times…';
  if (error) return error;
  if (isPaused) return 'New orders are paused. Please check back soon.';
  if (fullyBooked) return 'All pickup times are booked. Please check back soon.';
  if (!available) return 'No pickup times are available in the next seven days.';
  return null;
}

export default function PickupAvailability({ result, disabled = false }) {
  const message = availabilityMessage(result);
  return (
    <div className="text-sm">
      {message && <p className={result.error ? 'text-brand' : 'text-muted'} role={result.error ? 'alert' : 'status'}>{message}</p>}
      <button className="text-link min-h-11 cursor-pointer disabled:opacity-50" type="button"
        disabled={disabled || result.status === 'loading'} onClick={result.refresh}>Refresh pickup times</button>
    </div>
  );
}
