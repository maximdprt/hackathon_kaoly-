import { recomputeBon } from '@/lib/agents/bon'
import { team, technician, findClients, clientCard } from '@/lib/queries/mobile'
import { tour } from '@/lib/queries/tech'
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams,
    id = params.get('id'),
    client = params.get('client')
  const json = (data: unknown) => Response.json(data, { headers: { 'Cache-Control': 'private, no-store' } })
  if (!id) return json(await team())
  const tech = await technician(id)
  if (!tech) return new Response(null, { status: 404 })
  if (client) {
    const card = await clientCard(client)
    if (card?.client.site !== tech.site) return new Response(null, { status: 404 })
    const { name, address, city, postal_code, phone, email, contact_name } = card.client
    return json({ ...card, client: { name, address, city, postal_code, phone, email, contact_name } })
  }
  if (params.has('q')) return json(await findClients(params.get('q')!.slice(0, 100), tech.site))
  return json(await tour(id))
}

// Correction avant validation, sans créer d'action au bureau.
export async function POST(req: Request) {
  try {
    const result = await req.json()
    if (!result?.bon?.planned_id || !Array.isArray(result.bon.pieces))
      return new Response(null, { status: 400 })
    return Response.json(await recomputeBon(result))
  } catch {
    return new Response(null, { status: 422 })
  }
}
