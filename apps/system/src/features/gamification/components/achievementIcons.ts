import { CalendarHeart, Compass, Crown, Flame, Footprints, Mic2, NotebookPen, PartyPopper, UsersRound, Zap, type LucideIcon } from 'lucide-react'
import type { AchievementId } from '../student'
import type { TeacherAchievementId } from '../teacher'

export const ACHIEVEMENT_ICON: Record<AchievementId, LucideIcon> = {
  'first-class': Footprints,
  'ten-classes': Zap,
  'twenty-five': Crown,
  'streak-4': Flame,
  explorer: Compass,
  'full-month': CalendarHeart,
}

export const TEACHER_ACHIEVEMENT_ICON: Record<TeacherAchievementId, LucideIcon> = {
  'first-class': Mic2,
  'full-house': PartyPopper,
  mentor: NotebookPen,
  'steady-8': Flame,
  fifty: Crown,
  'crowd-100': UsersRound,
}
