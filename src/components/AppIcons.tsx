import { LuStar } from 'react-icons/lu'
import type { SVGProps } from 'react'

/** Rosary icon in the line style of the Lucide set (there is no rosary in Lucide). */
export function RosaryIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="3.5" r="1.5" />
      <circle cx="17.2" cy="5.6" r="1.5" />
      <circle cx="19.3" cy="10.8" r="1.5" />
      <circle cx="6.8" cy="5.6" r="1.5" />
      <circle cx="4.7" cy="10.8" r="1.5" />
      <path d="M6.4 14.6 12 17l5.6-2.4" />
      <path d="M12 17v6M9.5 19.5h5" />
    </svg>
  )
}

/** The cross used as the app's mark next to its name. */
export function CrossMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 22" width="0.75em" height="1em" fill="none" aria-hidden="true" {...props}>
      <path d="M8 1.5v19M2.5 7h11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

/** Filled star (Lucide draws outlines only): marks a favourite that is saved. */
export function StarFilledIcon(props: SVGProps<SVGSVGElement>) {
  return <LuStar fill="currentColor" {...props} />
}
