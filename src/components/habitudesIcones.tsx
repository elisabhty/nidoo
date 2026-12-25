// Les icônes des petites habitudes, sans rien d'autre : la page de quelqu'un qui n'est pas sur Nidoo (partage.html) les lit
// aussi, et doit s'ouvrir vite.
import { CloudRain, Coffee, Heart, Moon, Sparkles, Utensils, Sprout, type LucideProps } from 'lucide-react'
import type { ComponentType } from 'react'
import type { GenreHabitude } from '../lib/habitudes'

/** Un nounours, au trait des autres icônes (il n'y en a pas dans Lucide). */
export const Nounours = ({ size = 24, strokeWidth = 2, ...p }: LucideProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...p}>
    <path d="M8.1 5.6A3.2 3.2 0 1 0 4 9.9" /><path d="M15.9 5.6A3.2 3.2 0 1 1 20 9.9" /><circle cx="12" cy="13" r="8.3" />
    <path d="M9 11.2h.01M15 11.2h.01" /><ellipse cx="12" cy="16" rx="3.1" ry="2.4" /><path d="M12 15.2v.9" />
  </svg>
)
export const ICONES_HABITUDES: Record<GenreHabitude, ComponentType<LucideProps>> = { coucher: Moon, matin: Coffee, doudou: Nounours, calme: Heart, bonheur: Sparkles, table: Utensils, embete: CloudRain, autre: Sprout }
