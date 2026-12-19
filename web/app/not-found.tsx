import {Empty} from '@/components/PageHero'

export default function Missing(){return <div className="grid min-h-[60vh] place-items-center">
  <Empty art="cockpit" title="Cette page n’existe pas ou a été déplacée.">
    <a className="btn primary" href="/">Retour au cockpit</a>
  </Empty>
</div>}
