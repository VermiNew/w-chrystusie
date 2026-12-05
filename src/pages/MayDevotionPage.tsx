import { Link } from 'react-router-dom'
import Markdown from 'react-markdown'
import { FaArrowLeft, FaChurch, FaHeart } from 'react-icons/fa6'
import { parseMarkdown } from '../data/markdown'
// Only this one song is needed here — importing the whole songbook would add ~290 KB to the page.
import songRaw from '../data/songs/Najpiękniejszy Miesiąc Maj.md?raw'

// Full-quality original of the May picture, for printing or saving
const MAY_IMAGE_FULL = '/pictures/NMP_PIC_MAJ_0.png'

const SONG_ID = 'Najpiękniejszy Miesiąc Maj'
const song = parseMarkdown(SONG_ID, songRaw)

export default function MayDevotionPage() {

  return (
    <div className="page">
      <Link to="/" className="back-button"><FaArrowLeft /> Strona główna</Link>
      <h1>Nabożeństwo Majowe</h1>
      <p className="page-lead">
        Maj jest miesiącem szczególnie poświęconym <strong>Najświętszej Maryi Pannie</strong>.
        Codzienne nabożeństwa majowe są okazją, by oddać Matce Bożej cześć i razem
        z Nią uwielbiać Jej Syna — Jezusa Chrystusa.
      </p>

      <h2>Przebieg nabożeństwa</h2>
      <ol className="devotion-steps">
        <li>
          <Link to="/modlitwy/Litania%20Loreta%C5%84ska%20do%20Naj%C5%9Bwi%C4%99tszej%20Maryi%20Panny">
            Litania Loretańska do Najświętszej Maryi Panny
          </Link>
        </li>
        <li>
          <strong>Rozważanie</strong> — chwila refleksji nad własnym życiem.
          Możesz pomyśleć o tym, by poświęcić się Maryi, a wraz z Nią — Jezusowi.
        </li>
        <li>
          <Link to="/modlitwy/Litania%20do%20Naj%C5%9Bwi%C4%99tszego%20Serca%20Pana%20Jezusa">
            Litania do Najświętszego Serca Pana Jezusa
          </Link>
        </li>
        <li>
          <strong>Chwila ciszy</strong> — czas na osobiste przemyślenia, modlitwę serca,
          wsłuchanie się w głos Boga.
        </li>
        <li>
          Pieśń: <em>Najpiękniejszy Miesiąc Maj</em> — tekst poniżej.
        </li>
      </ol>

      <aside className="devotion-callout">
        <p className="devotion-callout-title">
          <FaChurch aria-hidden="true" /> Idź do Kościoła
        </p>
        <p>
          Nie ograniczaj się tylko do aplikacji — <strong>fizycznie pójdź do Kościoła</strong>,
          uklęknij, pomódl się, pozostań na <strong>Mszy Świętej</strong>. Jeśli możesz,
          przystąp do <strong>spowiedzi</strong> i przyjmij <strong>Komunię Świętą</strong> —
          to jest wysoce zalecane.
        </p>
      </aside>

      {song && (
        <section className="devotion-song">
          <h2>{song.title}</h2>
          <div className="song-text" lang="pl">
            <Markdown>{song.body}</Markdown>
          </div>
          <Link to={`/spiewnik/${encodeURIComponent(song.id)}`} className="source-link">
            Otwórz w śpiewniku
          </Link>
        </section>
      )}

      <figure className="devotion-image">
        {/* The page shows the light WebP; the original PNG opens only on request (not cached offline) */}
        <a href={MAY_IMAGE_FULL} target="_blank" rel="noopener" aria-label="Otwórz obraz w pełnej jakości">
          <img
            src="/pictures/NMP_PIC_MAJ_0.webp"
            alt="Najświętsza Maryja Panna — maj"
            loading="lazy"
          />
        </a>
        <figcaption>
          <FaHeart aria-hidden="true" /> Maryjo, Matko nasza — módl się za nami.
          <a href={MAY_IMAGE_FULL} target="_blank" rel="noopener" download className="devotion-image-full">
            Pobierz w pełnej jakości (PNG, 2,9 MB)
          </a>
        </figcaption>
      </figure>
    </div>
  )
}
