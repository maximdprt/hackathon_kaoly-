import 'server-only'
import { sql } from '@/lib/db'
import { DAYS, dayJobs } from '../mobile'
import { partsNeeded, repeats, vanStock } from '../tech-app'
import { business } from '@/lib/config/business'

export async function tour(id: string) {
  const [days, parts, stock, actions] = await Promise.all([
    Promise.all(DAYS.map((day) => dayJobs(id, day))),
    partsNeeded(id),
    vanStock(id),
    sql`select a.id::text, a.agent,a.kind,a.status,a.source_id as plan, a.draft->>'texte' as message,
 a.draft->>'objet' as subject,a.draft->'score'->>'total' as score,a.draft->'bon'->>'travail' as work,
 coalesce(c.name,s.client_name) as client,s.scheduled_date::text as day
 from brevane.agent_actions a join brevane.scheduled_interventions s on s.planned_id=a.source_id
 left join brevane.clients c on c.client_id=s.client_id
 where s.technician_id=${id} and a.source_table='bon_vocal' and s.scheduled_date=any(${DAYS}::date[])
 order by a.created_at desc`,
  ])
  const counts = await repeats(days.flat().map((j) => j.equipment_id))
  const jobs = days.flatMap((rows, i) =>
    rows.map((j) => {
      const installed = j.commissioned_on as Date | null
      const months = installed
        ? (Number(DAYS[i].slice(0, 4)) - installed.getFullYear()) * 12 +
          Number(DAYS[i].slice(5, 7)) -
          installed.getMonth() -
          1 -
          Number(installed.getDate() > Number(DAYS[i].slice(-2)))
        : null
      return {
        ...j,
        day: DAYS[i],
        age:
          months === null
            ? null
            : months < 0
              ? 'mise en service à vérifier'
              : months < 12
                ? months + ' mois'
                : Math.floor(months / 12) + (months < 24 ? ' an' : ' ans'),
        repeat: counts[j.equipment_id] || 0,
        part: parts.find((p) => p.planned_id === j.planned_id),
      }
    }),
  )
  return {
    jobs,
    stock,
    days: DAYS,
    actions,
    minutes: actions.reduce((sum, a) => sum + (business.minutes[a.agent] ?? 0), 0),
  }
}
