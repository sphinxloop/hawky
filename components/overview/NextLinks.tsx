import Link from "next/link";
import { ArrowRight } from "lucide-react";

export interface NextItem {
  href: string;
  title: string;
  big: string;
  question: string;
}

export function NextLinks({ items }: { items: NextItem[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-6 [&>*]:min-w-0">
      {items.map((it, i) => (
        <Link
          key={it.href}
          href={it.href}
          className={`group flex flex-col rounded-2xl bg-card p-8 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:p-10 md:col-span-3 ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}
        >
          <p className="text-lg font-semibold">{it.title}</p>
          <p className="mt-4 text-4xl font-bold tabular-nums tracking-tight md:text-[44px]">{it.big}</p>
          <p className="mt-4 flex-1 text-base text-muted-foreground">{it.question}</p>
          <ArrowRight className="mt-6 size-6 text-foreground transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}
