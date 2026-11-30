import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/features/auth/AuthProvider'
import { useSettings, useUpdateSettings } from '@/hooks/useSettings'

const schema = z.object({
  org_name: z.string().trim().min(1, 'Nama organisasi wajib diisi').max(100),
})

type SettingsForm = z.infer<typeof schema>

export function SettingsPage() {
  const { isSuperAdmin } = useAuth()
  const { data: settings } = useSettings()
  const updateSettings = useUpdateSettings()

  const form = useForm<SettingsForm>({
    resolver: zodResolver(schema),
    defaultValues: { org_name: settings?.org_name ?? '' },
  })

  useEffect(() => {
    if (settings) form.reset({ org_name: settings.org_name })
  }, [settings, form])

  const onSubmit = form.handleSubmit(async ({ org_name }) => {
    if (!isSuperAdmin) return
    await updateSettings.mutateAsync(org_name)
    toast.success('Pengaturan disimpan')
  })

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <PageHeader
        title="Pengaturan"
        description={
          isSuperAdmin
            ? 'Identitas organisasi yang tampil di aplikasi.'
            : 'Identitas organisasi yang tampil di aplikasi (hanya lihat).'
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profil Organisasi</CardTitle>
          <CardDescription>Nama ini tampil di halaman login, header, dan sidebar.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="org-name">Nama Organisasi</Label>
              <Input id="org-name" disabled={!isSuperAdmin} {...form.register('org_name')} />
              {form.formState.errors.org_name && (
                <p className="text-destructive text-xs">
                  {form.formState.errors.org_name.message}
                </p>
              )}
            </div>
            {isSuperAdmin ? (
              <Button type="submit" disabled={updateSettings.isPending}>
                {updateSettings.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
            ) : (
              <p className="text-muted-foreground text-xs">
                Hanya Super Admin yang dapat mengubah pengaturan organisasi.
              </p>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

