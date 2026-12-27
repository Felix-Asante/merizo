import { BillIllustration } from "./bill-illustration";

interface SettledCardProps {
  title: string;
  text: string;
  people: string[];
}

export function SettledCard({ title, text, people }: SettledCardProps) {
  return (
    <section className="flex items-end justify-between gap-2 rounded-2xl bg-night overflow-hidden pl-5 sm:pl-8">
      <div className="flex-1 min-w-0 self-center py-6">
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance text-foreground">
          {title}
        </h2>
        <p className="mt-2 text-sm text-foreground/75 text-pretty">{text}</p>
      </div>
      <BillIllustration
        people={people}
        isPaid
        className="w-40 sm:w-60 shrink-0 mt-4 sm:mr-6"
      />
    </section>
  );
}
