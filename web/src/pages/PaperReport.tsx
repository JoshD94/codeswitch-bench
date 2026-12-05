import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './paper-report.css'

export default function PaperReport() {
  const { search } = useLocation()

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Research report | CodeSwitch Bench'
    window.scrollTo(0, 0)
    return () => { document.title = previousTitle }
  }, [])

  return (
    <div className="paper-report">
      <nav className="paper-report-navigation" aria-label="Paper navigation">
        <Link to={{ pathname: '/paper', search }}>← Back to Paper</Link>
      </nav>
      <main className="paper-report-content">
        <h1>CodeSwitch Bench research report</h1>
        <p>The report is not yet available.</p>
      </main>
      <footer className="paper-report-footer">
        <a href="https://github.com/JoshD94/codeswitch-bench">Source on GitHub</a>
      </footer>
    </div>
  )
}
