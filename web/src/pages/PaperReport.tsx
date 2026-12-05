import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ReportArticle, paperTitle } from '@/paper/ReportArticle'
import { site } from '@/paper/content/research'
import './paper-report.css'

export default function PaperReport() {
  const { search, hash } = useLocation()

  useEffect(() => {
    const previousTitle = document.title
    document.title = paperTitle
    return () => { document.title = previousTitle }
  }, [])

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [hash])

  return (
    <div className="paper-report">
      <nav className="paper-report-navigation" aria-label="Paper navigation">
        <Link to={{ pathname: '/paper', search }}>← Back to Paper</Link>
      </nav>
      <main><ReportArticle /></main>
      <footer className="paper-report-footer">
        <p>CodeSwitch Bench · Work in progress</p>
        <a href={site.repo}>Source on GitHub</a>
      </footer>
    </div>
  )
}
