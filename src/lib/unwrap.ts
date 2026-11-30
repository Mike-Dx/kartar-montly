/** Throw on a Supabase `{ data, error }` result and return the data. */
export function unwrap<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error
  return res.data
}

