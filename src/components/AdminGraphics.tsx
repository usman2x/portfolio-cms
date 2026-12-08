// The site's monogram and name, replacing Payload's logo (login page) and nav icon.
const Monogram = ({ size }: { size: number }) => (
  <svg aria-hidden="true" height={size} viewBox="0 0 64 64" width={size} xmlns="http://www.w3.org/2000/svg">
    <rect fill="#1e1e24" height="64" rx="14" width="64" />
    <path d="M15 43V20h7l10 14 10-14h7v23h-7V31L32 44 22 31v12z" fill="#f28c28" />
  </svg>
)

export const AdminLogo = () => (
  <div className="admin-logo">
    <Monogram size={44} />
    <span className="admin-logo__name">Muhammad Usman</span>
    <span className="admin-logo__label">CMS</span>
  </div>
)

export const AdminIcon = () => <Monogram size={28} />
