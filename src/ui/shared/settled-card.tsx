import { HouseIllustration } from "./house-illustration";

interface SettledCardProps {
  title: string;
  text: string;
  people: string[];
}

export function SettledCard({ title, text, people }: SettledCardProps) {
  return (
    <section className="flex items-end justify-between gap-2 rounded-2xl bg-lime-950 overflow-hidden pl-5 sm:pl-8">
      <div className="flex-1 min-w-0 self-center py-6">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance text-lime-50">
          {title}
        </h2>
        <p className="mt-2 text-sm text-lime-100/80 text-pretty">{text}</p>
      </div>
      <HouseIllustration
        people={people}
        isNight
        className="w-40 sm:w-60 shrink-0 mt-4 sm:mr-6"
      />
    </section>
  );
}
