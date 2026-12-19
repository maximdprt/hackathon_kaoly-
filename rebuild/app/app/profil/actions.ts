'use server'
import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
export async function pickTech(form: FormData) {
  const id = String(form.get('id') ?? '')
  if (/^E\d{3}$/.test(id)) (await cookies()).set('tech', id, {path: '/', maxAge: 60 * 60 * 24 * 30})
  redirect('/app')
}
