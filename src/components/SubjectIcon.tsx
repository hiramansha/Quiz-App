import { BookOpen, Calculator, Cpu, FlaskConical, Globe, Landmark, Moon, Trophy, type LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = { BookOpen, Calculator, Cpu, FlaskConical, Globe, Landmark, Moon, Trophy };

export function SubjectIcon({ name, className }: { name: string; className?: string }) {
  const Icon = MAP[name] ?? Globe;
  return <Icon className={className} />;
}
