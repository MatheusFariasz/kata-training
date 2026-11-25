/** Logo "Mar raso": sol vermelho sobre ondas, no selo azul (protótipo). */
export function Logo({ size = 76 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="Kata">
      <rect width="100" height="100" rx="22" fill="#F4EFE3" />
      <defs>
        <clipPath id="kata-logo-clip">
          <circle cx="50" cy="50" r="31" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="44" fill="#1B3A5C" />
      <circle cx="50" cy="50" r="35" fill="none" stroke="#3A6A9A" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="31" fill="#F4EFE3" />
      <g clipPath="url(#kata-logo-clip)">
        <circle cx="62" cy="34" r="8" fill="#C8281E" />
        <path d="M10 66 Q22 59 34 66 T58 66 T82 66 T106 66 V100 H10Z" fill="#2F5F8F" opacity=".18" />
        <path d="M10 66 Q22 59 34 66 T58 66 T82 66 T106 66" fill="none" stroke="#2F5F8F" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M10 75 Q22 68 34 75 T58 75 T82 75 T106 75" fill="none" stroke="#2F5F8F" strokeWidth="3.6" strokeLinecap="round" />
      </g>
      <circle cx="50" cy="50" r="7.5" fill="#1B3A5C" />
      <circle cx="50" cy="50" r="3.2" fill="#F4EFE3" />
    </svg>
  )
}
