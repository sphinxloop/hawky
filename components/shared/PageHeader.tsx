export function PageHeader({ title, why }: { title: string; why: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{why}</p>
    </header>
  );
}
