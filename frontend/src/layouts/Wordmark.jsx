import { Link } from 'react-router-dom'

export default function Wordmark({ label, onClick, inverse = false, compact = false }) {
  return (
    <Link
      className={`inline-flex items-center justify-self-start gap-[0.6rem] font-heading text-[1.7rem] font-extrabold leading-none tracking-[-0.02em] whitespace-nowrap no-underline min-[851px]:text-[1.85rem]
        ${inverse ? 'min-h-11 rounded-sm text-paper focus-visible:outline-gold' : ''}
        ${compact ? 'max-[360px]:gap-1.5 max-[360px]:text-[1.35rem]' : ''}`}
      to="/"
      aria-label={label}
      onClick={onClick}
    >
      <img className={`size-9 flex-none object-contain ${compact ? 'max-[360px]:size-7' : ''}`} src={`${import.meta.env.BASE_URL}campus-bites-mark.png`} alt="" width="36" height="36" />
      <span>Campus Bites<span className={inverse ? 'text-gold' : 'text-brand'}>.</span></span>
    </Link>
  )
}
