import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export function errorMessage(err: unknown): string {
  if (!err) return 'Terjadi kesalahan'
  if (typeof err === 'string') return err
  if (err instanceof Error) return err.message
  if (typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message
  }
  return 'Terjadi kesalahan'
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
  queryCache: new QueryCache({
    onError: (err) => toast.error(errorMessage(err)),
  }),
  mutationCache: new MutationCache({
    onError: (err, _vars, _ctx, mutation) => {
      // Mutations that handle their own errors can opt out with meta.silent.
      if (mutation.meta?.silent) return
      toast.error(errorMessage(err))
    },
  }),
})

