import { pickEntryForDay } from './contentIndex'
import { getLiturgicalDay, type LiturgicalDay } from './liturgicalCalendar'

/**
 * Prayers and songs from the app's own library that fit a liturgical day: the celebration
 * (a Marian solemnity, St Joseph, All Souls…), the season (Lent, Easter…) and the month's
 * Polish devotion (May, June, October, November). Plain title and category matching, so it
 * works offline and only ever points at texts the app already has.
 */

/** What the rules need of a prayer or song: the light index and the full catalog both have it. */
export interface DayEntry {
  id: string
  title: string
  category?: string
}

export interface DayText {
  kind: 'prayer' | 'song'
  id: string
  title: string
  /** Why it fits, shown next to the link (e.g. "Wielki Post", "uroczystość"). */
  reason: string
}

interface Rule {
  /** A celebration of a person or mystery: only the first matching one counts (St Joseph's title also names Mary). */
  celebration?: boolean
  /** Fits nearly every day (the Angelus): listed in the calendar, but not picked as the prayer of the day. */
  everyday?: boolean
  applies: (day: LiturgicalDay, date: Date) => boolean
  reason: (day: LiturgicalDay) => string
  prayers?: RegExp[]
  prayerCategories?: string[]
  songs?: RegExp[]
  songCategories?: string[]
}

const titleHas = (pattern: RegExp) => (day: LiturgicalDay) => pattern.test(day.title)
// Month devotions and the Angelus give way to the Paschal Triduum.
const month = (value: number) => (day: LiturgicalDay, date: Date) => date.getMonth() + 1 === value && day.season.id !== 'triduum'
const celebration = () => 'na tę uroczystość'

// Most specific first: the list keeps the first rules' texts when it runs out of room.
const RULES: Rule[] = [
  { celebration: true, applies: titleHas(/Królowej Polski/), reason: celebration, prayers: [/Hymn do Królowej Polski/, /Litania Loretańska/], songCategories: ['Pieśni Maryjne'] },
  { celebration: true, applies: titleHas(/Częstochowskiej/), reason: celebration, prayers: [/Matki Bożej Jasnogórskiej/, /Litania Loretańska/], songs: [/Jasnogórsk/], songCategories: ['Pieśni Maryjne'] },
  // The Holy Family's title also names Joseph, so it comes before his rule
  { celebration: true, applies: titleHas(/Świętej Rodziny/), reason: () => 'na to święto', prayers: [/^Litania do Świętej Rodziny/, /^Modlitwa do Świętej Rodziny/, /^Mała Koronka do Świętej Rodziny/] },
  { celebration: true, applies: titleHas(/Józefa/), reason: celebration, prayers: [/Litania do Świętego Józefa/, /Modlitwa do św\. Józefa patrona Kościoła/, /Koronka na cześć św\. Józefa/] },
  { celebration: true, applies: titleHas(/Archaniołów Michała/), reason: () => 'na to święto', prayers: [/Litania do św\. Michała Archanioła/, /Koronka do św\. Michała Archanioła/] },
  { celebration: true, applies: titleHas(/Wojciecha/), reason: celebration, prayers: [/Litania do św\. Wojciecha/, /Nowenna do św\. Wojciecha/] },
  { celebration: true, applies: titleHas(/Stanisława, biskupa/), reason: celebration, prayers: [/Litania do św\. Stanisława biskupa/] },
  { celebration: true, applies: titleHas(/Andrzeja Boboli/), reason: () => 'na to święto', prayers: [/Litania do św\. Andrzeja Boboli/, /Nowenna do św\. Andrzeja Boboli/] },
  { celebration: true, applies: titleHas(/Piotra i Pawła/), reason: celebration, prayers: [/Piotra i Pawła/] },
  { celebration: true, applies: titleHas(/Najświętszego Serca|Serca Pana Jezusa/), reason: celebration, prayers: [/Litania do Najświętszego Serca/, /Koronka do Najświętszego Serca/] },
  { celebration: true, applies: titleHas(/Miłosierdzia Bożego/), reason: () => 'Niedziela Miłosierdzia', prayers: [/^Litania do Miłosierdzia Bożego/, /^Akt oddania się Bożemu Miłosierdziu/, /^Modlitwa zawierzenia się Bożemu Miłosierdziu/] },
  { celebration: true, applies: titleHas(/Ciała i Krwi|Bożego Ciała/), reason: celebration, prayers: [/Eucharyst/] },
  { celebration: true, applies: titleHas(/Zesłania Ducha|Ducha Świętego/), reason: celebration, prayerCategories: ['Modlitwy do Ducha Świętego'], songCategories: ['Pieśni do Ducha Świętego'] },
  { celebration: true, applies: titleHas(/wiernych zmarłych/), reason: () => 'za zmarłych', prayerCategories: ['Modlitwy za zmarłych'], songCategories: ['Pieśni za zmarłych'] },
  { celebration: true, applies: titleHas(/Wszystkich Świętych/), reason: celebration, prayers: [/Litania do Wszystkich Świętych/] },
  { celebration: true, applies: titleHas(/Krzyża Świętego/), reason: () => 'na to święto', prayers: [/^Droga Krzyżowa/] },
  { celebration: true, applies: titleHas(/Maryi|Matki Bożej/), reason: (day) => (day.rank === 'solemnity' ? 'na tę uroczystość' : 'na to święto'), prayers: [/Litania Loretańska/], prayerCategories: ['Modlitwy maryjne'], songCategories: ['Pieśni Maryjne'] },

  // Seasons
  { applies: (_day, date) => date.getMonth() === 11 && date.getDate() === 24, reason: () => 'Wigilia', prayers: [/^Wieczór wigilijny w rodzinie/] },
  { applies: (_day, date) => date.getMonth() === 11 && date.getDate() >= 16 && date.getDate() <= 23, reason: () => 'nowenna przed Bożym Narodzeniem', prayers: [/^Nowenna do Dzieciątka Jezus/] },
  { applies: (day, date) => (day.season.id === 'lent' || day.season.id === 'triduum') && date.getDay() === 5, reason: (day) => (day.season.id === 'triduum' ? 'Wielki Piątek' : 'piątek Wielkiego Postu'), prayers: [/^Droga Krzyżowa/, /^Biblijna Droga Krzyżowa/] },
  { applies: (day, date) => day.season.id === 'lent' && date.getDay() === 0, reason: () => 'niedziela Wielkiego Postu', prayers: [/^Gorzkie żale/] },
  { applies: (day) => day.season.id === 'lent' || day.season.id === 'triduum', reason: (day) => day.season.name, prayers: [/^Litania do Krzyża Świętego/, /^Litania do Najdroższej Krwi/, /^Koronka do Najświętszych Ran/], songCategories: ['Pieśni wielkopostne'] },
  { applies: (day) => day.season.id === 'easter', reason: () => 'okres wielkanocny', prayers: [/^Regina Caeli/, /^Koronka do Jezusa Zmartwychwstałego/], songCategories: ['Pieśni wielkanocne'] },
  { applies: (day) => day.season.id === 'advent', reason: () => 'Adwent', prayers: [/^Anioł Pański$/, /^Magnificat$/], songCategories: ['Pieśni adwentowe'] },
  { applies: (day) => day.season.id === 'christmas', reason: () => 'okres Narodzenia Pańskiego', prayers: [/^Litania do Dzieciątka Jezus/, /^Litania do Świętej Rodziny/, /^Modlitwa do Świętej Rodziny/], songCategories: ['Kolędy'] },

  // Polish months of devotion
  { applies: month(3), reason: () => 'marzec, miesiąc św. Józefa', prayers: [/Litania do Świętego Józefa/] },
  { applies: month(5), reason: () => 'maj, miesiąc maryjny', prayers: [/Litania Loretańska/], songCategories: ['Pieśni Maryjne'] },
  { applies: month(6), reason: () => 'czerwiec, miesiąc Serca Jezusowego', prayers: [/Litania do Najświętszego Serca/] },
  { applies: month(10), reason: () => 'październik, miesiąc różańcowy', prayers: [/Do Królowej Różańcowej/, /różaniec/i] },
  { applies: month(11), reason: () => 'listopad, miesiąc modlitwy za zmarłych', prayerCategories: ['Modlitwy za zmarłych'] },

  // Every day outside Easter: the Angelus
  { everyday: true, applies: (day) => day.season.id !== 'easter' && day.season.id !== 'triduum', reason: () => 'rano, w południe i wieczorem', prayers: [/^Anioł Pański$/] },
]

const MAX_PRAYERS = 4
const MAX_SONGS = 3

const dayNumber = (date: Date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000)

/** A different, stable choice from a category each day (the same day always shows the same songs). */
function pickRotating<T extends DayEntry>(entries: readonly T[], count: number, date: Date) {
  if (entries.length <= count) return [...entries]
  const start = dayNumber(date) % entries.length
  return Array.from({ length: count }, (_, index) => entries[(start + index * 7) % entries.length])
    .filter((entry, index, list) => list.indexOf(entry) === index)
}

export function textsForDay(
  day: LiturgicalDay,
  date: Date,
  prayers: readonly DayEntry[],
  songs: readonly DayEntry[],
  { everyday = true }: { everyday?: boolean } = {},
): DayText[] {
  const chosen: DayText[] = []
  const seen = new Set<string>()
  const add = (kind: DayText['kind'], entry: DayEntry, reason: string) => {
    const key = `${kind}:${entry.id}`
    if (seen.has(key)) return
    const sameKind = chosen.filter((text) => text.kind === kind).length
    if (sameKind >= (kind === 'prayer' ? MAX_PRAYERS : MAX_SONGS)) return
    seen.add(key)
    chosen.push({ kind, id: entry.id, title: entry.title, reason })
  }

  let celebrationMatched = false
  for (const rule of RULES) {
    if (rule.celebration && celebrationMatched) continue
    if (rule.everyday && !everyday) continue
    if (!rule.applies(day, date)) continue
    if (rule.celebration) celebrationMatched = true
    const reason = rule.reason(day)
    for (const pattern of rule.prayers ?? []) {
      const match = prayers.find((entry) => pattern.test(entry.title))
      if (match) add('prayer', match, reason)
    }
    for (const category of rule.prayerCategories ?? []) {
      pickRotating(prayers.filter((entry) => entry.category === category), 2, date).forEach((entry) => add('prayer', entry, reason))
    }
    for (const pattern of rule.songs ?? []) {
      const match = songs.find((entry) => pattern.test(entry.title))
      if (match) add('song', match, reason)
    }
    for (const category of rule.songCategories ?? []) {
      pickRotating(songs.filter((entry) => entry.category === category), MAX_SONGS, date).forEach((entry) => add('song', entry, reason))
    }
  }
  return chosen
}

/**
 * The prayer of the day, the same on the home page and the prayer list: one that fits the
 * liturgical day (Wigilia, Advent, a celebration, the month's devotion), changing day by day
 * among those that fit. On days no rule covers, the next prayer of the whole library in turn.
 */
export function prayerForDay<T extends DayEntry>(prayers: readonly T[], date = new Date()): { entry: T; reason?: string } {
  // Only the most specific rule that found prayers: on a Friday of Lent the Stations of the Cross,
  // not any prayer of the season
  const texts = textsForDay(getLiturgicalDay(date), date, prayers, [], { everyday: false })
  const fitting = texts.filter((text) => text.reason === texts[0]?.reason)
  if (fitting.length > 0) {
    const text = fitting[dayNumber(date) % fitting.length]
    const entry = prayers.find((prayer) => prayer.id === text.id)
    if (entry) return { entry, reason: text.reason }
  }
  return { entry: pickEntryForDay(prayers, date) }
}

