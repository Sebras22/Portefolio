import { Button } from '@mantine/core'
import { useEffect, useRef } from 'react'
import { setConsent, useConsent } from '../../analytics'
import { useI18n } from '../../i18n/context'

export function ConsentBanner() {
  const { t } = useI18n()
  const { open } = useConsent()
  const ref = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    // Ouverture volontaire (lien du pied de page) : on amène le focus sur le bandeau.
    if (open && wasOpen.current) ref.current?.focus()
    wasOpen.current = open
  }, [open])

  if (!open) return null

  return (
    <div
      ref={ref}
      className="consent glass"
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
      tabIndex={-1}
    >
      <h2 id="consent-title" className="consent__title">
        {t.consent.title}
      </h2>
      <p className="consent__text">{t.consent.text}</p>
      <div className="consent__actions">
        <Button className="btn btn--glass" onClick={() => setConsent('denied')}>
          {t.consent.refuse}
        </Button>
        <Button className="btn btn--primary" onClick={() => setConsent('granted')}>
          {t.consent.accept}
        </Button>
      </div>
    </div>
  )
}
