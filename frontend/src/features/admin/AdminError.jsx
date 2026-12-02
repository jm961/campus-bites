export default function AdminError({ error }) {
  if (!error) return null
  const details = Array.isArray(error.details) ? error.details : []

  return (
    <div className="rounded-[0.38rem] border border-brand bg-[#fffdf7] px-3 py-2 text-brand" role="alert">
      <p>{typeof error === 'string' ? error : error.message}</p>
      {details.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {details.map(({ path, message }, index) => <li key={`${path}-${index}`}>{message}</li>)}
        </ul>
      )}
    </div>
  )
}
