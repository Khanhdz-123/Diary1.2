export function AuthLayout({ icon: Icon, title, subtitle, children }) {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-5 py-10 text-foreground">
      <section className="w-full max-w-md rounded-3xl border border-border/70 bg-card/70 p-6 shadow-2xl shadow-black/20 sm:p-9">
        <header className="mb-8 text-center">
          {Icon && <Icon className="mx-auto mb-4 h-8 w-8 text-primary" aria-hidden="true" />}
          <h1 className="font-heading text-3xl font-light tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
        </header>
        <div className="space-y-4">{children}</div>
      </section>
    </main>
  );
}
