import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ReportArticle, paperTitle } from '@/paper/ReportArticle'
import './paper-report.css'

export default function PaperReport() {
  const { hash } = useLocation()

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
      <ReportArticle />
    </div>
  )
}
