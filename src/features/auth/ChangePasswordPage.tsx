import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { errorMessage } from '@/lib/query'

const passwordSchema = z
  .object({
    password: z.string().min(6, 'Password baru minimal 6 karakter'),
    confirm: z.string().min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: 'Konfirmasi password tidak cocok',
  })

type PasswordForm = z.infer<typeof passwordSchema>

export function ChangePasswordPage() {
  const [submitting, setSubmitting] = useState(false)
  const form = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirm: '' },
  })

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setSubmitting(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      toast.success('Password berhasil diperbarui')
      form.reset()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  })

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Ganti Password</h1>
        <p className="text-muted-foreground text-sm">Perbarui password akun Anda.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Password Baru</CardTitle>
          <CardDescription>Gunakan minimal 6 karakter.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">Password Baru</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                {...form.register('password')}
              />
              {form.formState.errors.password && (
                <p className="text-destructive text-xs">{form.formState.errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Ulangi Password Baru</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                {...form.register('confirm')}
              />
              {form.formState.errors.confirm && (
                <p className="text-destructive text-xs">{form.formState.errors.confirm.message}</p>
              )}
            </div>

            <Button type="submit" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

