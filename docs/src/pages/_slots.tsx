'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

function GlobeIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="18"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="18"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  )
}

// vocs's socials row (sidebar bottom) only accepts a closed set of brand
// icons — there is no generic "website" icon. This portals a globe link into
// that row, matching its markup, so it sits next to the GitHub icon.
function SocialsGlobe() {
  const [target, setTarget] = useState<Element | null>(null)

  useEffect(() => {
    setTarget(document.querySelector('[data-v-socials]'))
  }, [])

  if (!target) return null
  return createPortal(
    <>
      <div className="vocs:w-px vocs:h-4 vocs:bg-primary vocs:mx-1" />
      <a
        aria-label="Personal website"
        className="vocs:flex vocs:items-center vocs:justify-center vocs:size-7 vocs:text-primary/60 vocs:hover:text-primary vocs:transition-colors vocs:duration-150"
        href="https://jacobdcastro.com"
        rel="noopener noreferrer"
        target="_blank"
        title="jacobdcastro.com"
      >
        <GlobeIcon />
      </a>
    </>,
    target,
  )
}

export function Footer() {
  return (
    <>
      <div style={{ fontSize: '0.875rem', opacity: 0.7 }}>
        Built by <a href="https://jacobdcastro.com">Jacob D. Castro</a>
      </div>
      <SocialsGlobe />
    </>
  )
}
