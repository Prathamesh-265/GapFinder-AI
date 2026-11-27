export default function PageHeader({ title, children }) {
  return (
    <header data-intro className="mb-8 max-w-2xl md:mb-10">
      <h1 className="text-4xl font-extrabold leading-[1.05] md:text-5xl">{title}</h1>
      {children && <p className="mt-3 text-base text-ink/70 md:text-lg">{children}</p>}
    </header>
  )
}
