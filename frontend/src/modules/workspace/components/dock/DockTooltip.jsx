export default function DockTooltip({ label }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-3 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-stoxa-indigo px-2.5 py-1.5 text-xs font-medium text-white motion-safe:animate-[workspace-fade-in_.15s_ease-out] group-hover:block group-focus-visible:block">
      {label}
    </span>
  )
}
