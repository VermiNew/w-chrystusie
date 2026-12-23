import { LuArrowLeft } from 'react-icons/lu'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="page not-found">
      <h1>404</h1>
      <p>Nie ma takiej strony. Mogła zostać przeniesiona albo w adresie jest literówka.</p>
      <Link to="/" className="not-found-link"><LuArrowLeft /> Wróć na stronę główną</Link>
    </div>
  )
}
