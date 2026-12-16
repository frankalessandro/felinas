import { supabase } from '@/lib/supabase'
import { unwrap, unwrapMaybe } from '@/lib/errors'
import type { NewNoteInput, NoteWithSession, ProgressNote, RosterEntry, StudentBookingRow, StudentContact, Teacher } from '../types'

export async function getTeacherByProfile(profileId: string): Promise<Teacher | null> {
  return unwrapMaybe(await supabase.from('teachers').select('*').eq('profile_id', profileId).is('deleted_at', null).maybeSingle())
}

export async function listActiveTeachers(): Promise<Teacher[]> {
  return unwrap(await supabase.from('teachers').select('*').eq('active', true).is('deleted_at', null).order('full_name'))
}

/**
 * El profe no lee `profiles` directo: `student_contacts` le devuelve solo nombre, celular y foto
 * de quienes reservaron en sus clases. Para el admin devuelve lo mismo.
 */
async function getStudentContacts(ids: string[]): Promise<Map<string, StudentContact>> {
  const unique = [...new Set(ids)]
  if (unique.length === 0) return new Map()
  const contacts = unwrap(await supabase.rpc('student_contacts', { p_ids: unique }))
  return new Map(contacts.map((contact) => [contact.id, contact]))
}

const ROSTER_SELECT = 'id, status, waitlist_position, created_at, student_id, attendance ( status )' as const

export async function listSessionRoster(sessionId: string): Promise<RosterEntry[]> {
  const rows = unwrap(
    await supabase.from('bookings').select(ROSTER_SELECT).eq('session_id', sessionId).neq('status', 'cancelled').order('created_at'),
  )
  const contacts = await getStudentContacts(rows.map((row) => row.student_id))
  return rows.map(({ student_id, ...row }) => ({ ...row, student: contacts.get(student_id) ?? null }))
}

/** Notas que este profe escribió en una sesión (RLS ya limita a las suyas). */
export async function listSessionNotes(sessionId: string): Promise<ProgressNote[]> {
  return unwrap(await supabase.from('progress_notes').select('*').eq('session_id', sessionId).order('created_at', { ascending: false }))
}

const NOTE_WITH_SESSION_SELECT = `
  *,
  session:class_sessions ( id, starts_at, title, class_type:class_types ( name ) )
` as const

export async function listStudentNotes(studentId: string): Promise<NoteWithSession[]> {
  return unwrap(
    await supabase.from('progress_notes').select(NOTE_WITH_SESSION_SELECT).eq('student_id', studentId).order('created_at', { ascending: false }),
  )
}

export async function createNote(input: NewNoteInput): Promise<ProgressNote> {
  return unwrap(
    await supabase
      .from('progress_notes')
      .insert({ student_id: input.studentId, author_id: input.authorId, session_id: input.sessionId, body: input.body })
      .select()
      .single(),
  )
}

/** Fechas de las notas que escribió esta persona (para sus metas y la insignia Mentora). */
export async function listMyNoteDates(authorId: string): Promise<string[]> {
  const rows = unwrap(await supabase.from('progress_notes').select('created_at').eq('author_id', authorId))
  return rows.map((row) => row.created_at)
}

const STUDENT_BOOKINGS_SELECT = 'student_id, session:class_sessions!inner ( starts_at, teacher_id, status )' as const

/** Reservas confirmadas de sesiones de este profe desde `fromIso`. */
export async function listStudentBookings(teacherId: string, fromIso: string): Promise<StudentBookingRow[]> {
  const rows = unwrap(
    await supabase
      .from('bookings')
      .select(STUDENT_BOOKINGS_SELECT)
      .eq('status', 'booked')
      .eq('session.teacher_id', teacherId)
      .eq('session.status', 'scheduled')
      .gte('session.starts_at', fromIso),
  )
  const contacts = await getStudentContacts(rows.map((row) => row.student_id))
  return rows.map((row) => ({ student: contacts.get(row.student_id) ?? null, session: row.session }))
}
