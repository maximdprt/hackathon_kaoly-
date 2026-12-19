import {Empty} from '@/components/PageHero'

export default function Missing(){return <div className="grid min-h-[60vh] place-items-center">
  <Empty art="cockpit" title="This page doesn’t exist or has moved.">
    <a className="btn primary" href="/">Back to the cockpit</a>
  </Empty>
</div>}
