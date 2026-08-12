import type { SVGProps } from 'react'

export type IconName =
  | 'cable'
  | 'reset'
  | 'download'
  | 'length'
  | 'impedance'
  | 'power'
  | 'target'
  | 'material'
  | 'scale'
  | 'wave'
  | 'clipboard'
  | 'chevron'
  | 'copy'
  | 'print'

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName
}

export function Icon({ name, ...props }: IconProps) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props} {...common}>
      {name === 'cable' && (
        <>
          <path d="M7 4.5h10M7 19.5h10" />
          <path d="M8.5 4.5c-2 2.2-2 12.8 0 15M15.5 4.5c2 2.2 2 12.8 0 15" />
          <path d="M10 7.5h4M9.5 10.5h5M9.5 13.5h5M10 16.5h4" />
          <path d="M17 15.5h2.5v4H22" />
        </>
      )}
      {name === 'reset' && (
        <>
          <path d="M4 8V4h4" />
          <path d="M5.3 5.3A8 8 0 1 1 4.7 17" />
        </>
      )}
      {name === 'download' && (
        <>
          <path d="M12 3v12" />
          <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
          <path d="M4 20h16" />
        </>
      )}
      {name === 'length' && (
        <>
          <path d="m5 17 12-12 3 3L8 20z" />
          <path d="m10 12 2 2M13 9l2 2M7 15l2 2" />
        </>
      )}
      {name === 'impedance' && (
        <>
          <path d="M5 18h14" />
          <path d="M7 15a5 5 0 1 1 10 0" />
          <path d="M7 15v3M17 15v3" />
        </>
      )}
      {name === 'power' && <path d="m13.5 2-8 12h6l-1 8 8-12h-6z" />}
      {name === 'target' && (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
        </>
      )}
      {name === 'material' && (
        <>
          <path d="M4 17 14 7M7 20 17 10M3 13l8-8M11 21l10-10" />
          <path d="M4 17c2 2 5 3 7 4M3 13c2-4 4-6 8-8M14 7c2 0 5 1 7 4" />
        </>
      )}
      {name === 'scale' && (
        <>
          <path d="M12 4v16M5 7h14" />
          <path d="m7 7-4 7h8zM17 7l-4 7h8z" />
        </>
      )}
      {name === 'wave' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M5 12h3l2-5 4 10 2-5h3" />
        </>
      )}
      {name === 'clipboard' && (
        <>
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4" />
        </>
      )}
      {name === 'chevron' && <path d="m7 9 5 5 5-5" />}
      {name === 'copy' && (
        <>
          <rect x="8" y="8" width="11" height="11" rx="2" />
          <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
        </>
      )}
      {name === 'print' && (
        <>
          <path d="M7 8V3h10v5M7 17H4V9h16v8h-3" />
          <path d="M7 14h10v7H7z" />
          <path d="M17 11h.01" />
        </>
      )}
    </svg>
  )
}

