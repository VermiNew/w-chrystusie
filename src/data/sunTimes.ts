/**
 * Sunrise and sunset for a place and a day, computed on the device (no network),
 * with the NOAA solar position equations. Accurate to about a minute, which is
 * plenty for switching the theme.
 */

export interface Coordinates {
  latitude: number
  longitude: number
}

/** Geographic centre of Poland (near Piątek): the default when no location was given. */
export const POLAND_CENTER: Coordinates = { latitude: 52.07, longitude: 19.48 }

export interface SunTimes {
  /** null when the sun does not rise or set that day (polar day or night). */
  sunrise: Date | null
  sunset: Date | null
}

const rad = (degrees: number) => (degrees * Math.PI) / 180
const deg = (radians: number) => (radians * 180) / Math.PI

// Sun 0.833° below the horizon: refraction plus the radius of the sun's disc.
const ZENITH = 90.833

/** Minutes after UTC midnight of `date`'s calendar day at which the event happens, or null. */
function eventMinutesUtc(date: Date, { latitude, longitude }: Coordinates, rising: boolean): number | null {
  const start = Date.UTC(date.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86_400_000)
  // Fractional year (radians), at local noon of the place.
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (12 - longitude / 15 - 12) / 24)

  const equationOfTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma))
  const declination = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma)

  const cosHourAngle = Math.cos(rad(ZENITH)) / (Math.cos(rad(latitude)) * Math.cos(declination))
    - Math.tan(rad(latitude)) * Math.tan(declination)
  if (cosHourAngle > 1 || cosHourAngle < -1) return null

  const hourAngle = deg(Math.acos(cosHourAngle)) * (rising ? 1 : -1)
  return 720 - 4 * (longitude + hourAngle) - equationOfTime
}

/** Sunrise and sunset on the local calendar day of `date`. */
export function getSunTimes(date: Date, place: Coordinates = POLAND_CENTER): SunTimes {
  const toDate = (minutes: number | null) => {
    if (minutes === null) return null
    const utcMidnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    return new Date(utcMidnight + Math.round(minutes * 60_000))
  }
  return {
    sunrise: toDate(eventMinutesUtc(date, place, true)),
    sunset: toDate(eventMinutesUtc(date, place, false)),
  }
}
