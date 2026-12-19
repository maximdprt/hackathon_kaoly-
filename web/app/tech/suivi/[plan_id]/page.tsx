// Repli si le serveur ne publie pas encore la route publique /suivi.
export { default } from '@/app/suivi/[plan_id]/page'
export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Suivi de votre intervention · Brévane',
  robots: { index: false, follow: false },
}
