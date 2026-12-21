import { ChevronDown } from 'lucide-react';

// Keep the native picker but give Safari the same touch target as text inputs.
export default function Select({ className = '', ...props }) {
  return (
    <span className="relative block min-w-0">
      <select {...props} className={`min-h-11 w-full min-w-0 appearance-none rounded-lg border border-rule py-2 pr-8 pl-3 ${className}`} />
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2" size={16} aria-hidden="true" />
    </span>
  );
}
