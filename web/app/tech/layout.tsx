import './tech.css'
export const metadata = { title: 'Sentinel · Technicien' }
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="field-app">
      <div className="field-phone">{children}</div>
    </div>
  )
}
