import 'server-only'
import {sql} from '@/lib/db'
import {machineQueries} from '@/lib/queries/machines'

// Requête « fleet » de lib/queries/machines.ts telle quelle, plus un filtre marque ($7).
const ANCHOR='and ($6::boolean is null or under_contract = $6::boolean)'
export const FLEET_BRAND_SQL=machineQueries.fleet.replace(ANCHOR,ANCHOR+'\n  and ($7::text is null or brand = $7::text)')
export const BRANDS_SQL=`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1))
select e.brand, count(*)::int as machines
from brevane.equipment e join gwp g using (refrigerant)
where e.charge_kg * g.gwp / 1000 >= 5 and e.brand is not null and ($1::text is null or e.site = $1::text)
group by e.brand order by machines desc`
type P=string|number|boolean|null
export const fleet=(site:P,late:P,limit:number,offset:number,gas:P,contract:P,brand:P)=>sql.unsafe(FLEET_BRAND_SQL,[site,late,limit,offset,gas,contract,brand])
export const brands=(site:string|null)=>sql.unsafe(BRANDS_SQL,[site])
