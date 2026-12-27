import {
  BookOpen,
  CheckCircle2,
  Dumbbell,
  Flame,
  Heart,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';

const ICON_MAP = {
  check: CheckCircle2,
  flame: Flame,
  heart: Heart,
  dumbbell: Dumbbell,
  book: BookOpen,
  sparkles: Sparkles,
  wallet: Wallet,
  target: Target,
};

export function HabitIcon({ icon, color, className = 'h-4 w-4' }) {
  const Icon = ICON_MAP[icon] || CheckCircle2;
  return <Icon className={className} style={color ? { color } : undefined} />;
}
