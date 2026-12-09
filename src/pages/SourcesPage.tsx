import { Link } from 'react-router-dom'
import {
  FaArrowLeft,
  FaArrowUpRightFromSquare,
  FaCartShopping,
} from 'react-icons/fa6'
import {
  contentSources,
  recommendedMaterials,
  SOURCE_VERIFICATION_DATE,
} from '../data/sources'

const verificationDateFormatter = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatVerificationDate(date: string) {
  return verificationDateFormatter.format(new Date(`${date}T00:00:00Z`))
}

export default function SourcesPage() {
  return (
    <div className="page sources-page">
      <Link className="back-button" to="/">
        <FaArrowLeft aria-hidden="true" /> Strona główna
      </Link>

      <header className="sources-header">
        <p className="sources-eyebrow">Transparentność treści</p>
        <h1>Źródła i materiały</h1>
        <p>
          Miejsca, z których korzystam przy opracowywaniu treści, oraz publikacje,
          które polecam do osobistej modlitwy i lektury.
        </p>
      </header>

      <section className="sources-section" aria-labelledby="sources-title">
        <h2 id="sources-title">Źródła</h2>
        <div className="source-cards">
          {contentSources.map((source) => (
            <a
              className={`source-card${source.wideLogo ? ' source-card--wide-logo' : ''}`}
              href={source.url}
              key={source.id}
              target="_blank"
              rel="noopener noreferrer"
            >
              <img src={source.logo} width="192" height="192" alt="" aria-hidden="true" />
              <span className="source-card-copy">
                <span className="source-card-title">
                  <strong>{source.name}</strong>
                  {source.status === 'planned' && <small>planowane</small>}
                </span>
                <span className="source-card-description">{source.description}</span>
                <span className="source-card-meta">
                  {source.contentKinds.join(' · ')} · sprawdzono{' '}
                  {formatVerificationDate(source.verifiedAt)}
                </span>
              </span>
              <FaArrowUpRightFromSquare aria-hidden="true" />
            </a>
          ))}
        </div>
        <p className="sources-note">
          Aplikacja jest projektem niekomercyjnym, nie wyświetla reklam i wskazuje
          pochodzenie wykorzystywanych materiałów. Prawa do treści zewnętrznych pozostają
          przy ich autorach i innych uprawnionych podmiotach. Uwagi dotyczące atrybucji,
          źródła albo konkretnego materiału można przesłać na{' '}
          <a href="mailto:werminew@protonmail.com">werminew@protonmail.com</a>.
        </p>
        {/* Amicable resolution first: a request to write before taking legal steps. */}
        <p className="sources-note">
          Jeśli coś w aplikacji narusza Twoje prawa albo po prostu budzi zastrzeżenia,
          napisz do mnie, zanim sięgniesz po pismo od prawnika. „W&nbsp;Chrystusie” to mały,
          darmowy projekt robiony z dobrej woli. Odpowiem na każdą wiadomość i postaram się
          polubownie załatwić sprawę w ciągu 30 dni: poprawić źródło, dopisać autora albo
          usunąć materiał. Na czas wyjaśniania sporny materiał mogę od razu ukryć.
        </p>
      </section>

      <section className="sources-section materials-section" aria-labelledby="materials-title">
        <h2 id="materials-title">Polecane materiały</h2>
        <div className="material-cards">
          {recommendedMaterials.map((material) => (
            <article className="material-card" key={material.id}>
              <div className="material-card-image">
                <img
                  src={material.image}
                  width={material.imageWidth}
                  height={material.imageHeight}
                  alt={material.imageAlt}
                />
              </div>
              <div className="material-card-copy">
                <p className="material-card-label">{material.category}</p>
                <h3>{material.title}</h3>
                {material.author && <p className="material-card-author">{material.author}</p>}
                <p>{material.description}</p>
                <p className="material-card-publisher">{material.publisher}</p>
                {material.availability && (
                  <p className="material-availability">
                    {material.availability === 'out-of-print' ? 'Nakład wyczerpany' : 'Chwilowo niedostępne'}
                  </p>
                )}
                {!material.availability && (
                  <a
                    className="material-buy-link"
                    href={material.purchaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FaCartShopping aria-hidden="true" />
                    Kup w: {material.retailer}
                    <FaArrowUpRightFromSquare aria-hidden="true" />
                  </a>
                )}
                {material.availability && material.alternativeUrl && (
                  <a
                    className="material-buy-link material-buy-link--alternative"
                    href={material.alternativeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Szukaj w: {material.alternativeRetailer ?? 'innym sklepie'}
                    <FaArrowUpRightFromSquare aria-hidden="true" />
                  </a>
                )}
                {material.availability && !material.alternativeUrl && (
                  <p className="material-availability-hint">Warto zapytać w antykwariacie albo w bibliotece parafialnej.</p>
                )}
              </div>
            </article>
          ))}
        </div>
        <p className="materials-note">
          <span>
            Linki prowadzą do zewnętrznych stron sprzedawców, zostały sprawdzone{' '}
            {formatVerificationDate(SOURCE_VERIFICATION_DATE)} i nie są afiliacyjne.
          </span>
          <span>Aplikacja nie otrzymuje wynagrodzenia za zakupy.</span>
        </p>
      </section>
    </div>
  )
}
