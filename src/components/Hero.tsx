import ContactLinks from "./ContactLinks";

type Props = { stats: { label: string; value: number }[] };

export default function Hero({ stats }: Props) {
  return (
    <section className="grid items-center gap-7 pb-11 pt-1 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14 lg:pt-3">
      <div>
        <h1 className="max-w-[15ch] text-4xl font-bold leading-[1.03] tracking-[-0.02em] md:text-[52px]">
          Costruisco prodotti digitali partendo da{" "}
          <span className="text-[var(--accent)]">problemi reali</span>.
        </h1>
        <p className="mb-6 mt-4 text-lg text-[var(--muted-foreground)]">
          Qui tengo tutto quello che lancio, costruisco e metto in pausa.
        </p>
        <ContactLinks />
      </div>

      <div className="order-first mb-1.5 mr-1.5 border-2 border-[#a498ff] bg-[var(--card)] p-4 shadow-[6px_6px_0_#8b7bff] lg:order-none lg:w-[350px] lg:p-5">
        <div className="flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/avatar-small.jpg"
            alt="Marco Pontello"
            className="h-[72px] w-[72px] border-2 border-[var(--accent)] object-cover"
          />
          <div>
            <p className="text-xl font-bold leading-tight">Marco Pontello</p>
            <p className="text-sm text-[var(--muted-foreground)]">Founder non tecnico</p>
          </div>
        </div>
        <dl className="mt-4 flex justify-between">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="text-[13px] text-[var(--muted-foreground)]">{stat.label}</dt>
              <dd className="text-[26px] font-bold leading-tight">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
