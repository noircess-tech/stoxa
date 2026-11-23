export default function ModuleCard({ name, description }) {
  return (
    <article className="h-full rounded-2xl border border-[#e8dcf1] bg-white/75 p-5
      shadow-[inset_0_1px_0_white] sm:p-6">
      <h3 className="text-lg leading-snug font-bold text-[#481474]">{name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#51445e]">{description}</p>
    </article>
  )
}
