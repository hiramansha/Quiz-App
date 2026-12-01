import { BookOpen, Calculator, Cpu, FlaskConical, Globe, Landmark, Moon, Trophy, type LucideIcon } from "lucide-react";

const MAP: Record<string, { icon: LucideIcon; color: string }> = {
  Globe: { icon: Globe, color: "text-sky-500 dark:text-sky-400" },
  FlaskConical: { icon: FlaskConical, color: "text-emerald-600 dark:text-emerald-400" },
  Calculator: { icon: Calculator, color: "text-amber-500 dark:text-amber-400" },
  Cpu: { icon: Cpu, color: "text-violet-600 dark:text-violet-400" },
  BookOpen: { icon: BookOpen, color: "text-rose-500 dark:text-rose-400" },
  Landmark: { icon: Landmark, color: "text-orange-500 dark:text-orange-400" },
  Moon: { icon: Moon, color: "text-teal-600 dark:text-teal-400" },
  Trophy: { icon: Trophy, color: "text-lime-600 dark:text-lime-400" },
};

export function SubjectIcon({ name, className = "" }: { name: string; className?: string }) {
  const entry = MAP[name] ?? { icon: Globe, color: "text-primary" };
  const Icon = entry.icon;
  return <Icon className={`${entry.color} ${className}`.trim()} />;
}
