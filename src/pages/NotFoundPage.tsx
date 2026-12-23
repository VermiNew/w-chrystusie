import { LuArrowLeft } from 'react-icons/lu'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="page not-found">
      <h1>404</h1>
      <p>Strona, której szukasz, nie została odnaleziona.</p>
      <Link to="/" className="not-found-link"><LuArrowLeft /> Wróć na stronę główną</Link>
    </div>
  )
}
