import 'server-only'
import {cookies} from 'next/headers'
import {tech, techs} from './tech'

export const DEFAULT_TECH = 'E085'
export async function currentTech() {
  const id = (await cookies()).get('tech')?.value ?? DEFAULT_TECH
  return (await tech(id)) ?? (await techs())[0]
}
