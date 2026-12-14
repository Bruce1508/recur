import { Importer } from "./ui/Importer";
import { ThemeToggle } from "./ui/ThemeToggle";

export function App() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="flex justify-end print:hidden">
        <ThemeToggle />
      </div>
      <h1 className="font-display text-5xl font-black tracking-tight">
        <span className="bg-linear-135 from-blurple to-rose-deep bg-clip-text text-transparent">
          Rewind
        </span>
      </h1>
      <p className="mt-3 max-w-xl text-lg">
        Your year in money, as a story. Drop your TD chequing PDF statements, or
        try the sample year, and play it. Every figure is checked against the
        balances printed on the statement, and nothing leaves your browser. CSV
        exports from other banks are accepted but tested on synthetic files
        only.
      </p>
      <Importer />
    </main>
  );
}
