import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { KeyRound, MoreHorizontal, Pencil, Plus, Search, UserCheck, UserX } from 'lucide-react'
import { DatePicker } from '@/components/DatePicker'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  useCreateMember,
  useDeactivateMember,
  useMembers,
  useReactivateMember,
  useResetPassword,
  useUpdateMember,
} from '@/hooks/useMembers'
import { useAuth } from '@/features/auth/AuthProvider'
import { formatTanggal } from '@/lib/format'
import { todayWIB } from '@/lib/period'
import {
  GENDER_LABEL,
  POSITION_LABEL,
  ROLE_LABEL,
  type Gender,
  type Member,
  type Position,
  type Role,
} from '@/types/models'

const usernameRule = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,32}$/, '3–32 karakter: huruf kecil, angka, titik, minus, garis bawah')

const createSchema = z.object({
  full_name: z.string().trim().min(1, 'Nama wajib diisi'),
  username: usernameRule,
  password: z.string().min(6, 'Password minimal 6 karakter'),
  phone: z.string().trim().optional(),
  gender: z.enum(['L', 'P', '']).optional(),
  position: z.enum(['ketua', 'sekretaris', 'bendahara', 'anggota']),
  role: z.enum(['admin', 'anggota']),
})

const editSchema = createSchema.omit({ password: true, role: true }).extend({
  role: z.enum(['super_admin', 'admin', 'anggota']),
})

type CreateForm = z.infer<typeof createSchema>
type EditForm = z.infer<typeof editSchema>

const resetSchema = z.object({
  password: z.string().min(6, 'Password baru minimal 6 karakter'),
})

function roleBadgeVariant(role: Role): 'default' | 'secondary' | 'outline' {
  if (role === 'super_admin') return 'default'
  if (role === 'admin') return 'secondary'
  return 'outline'
}

export function MembersPage() {
  const { member: me, isSuperAdmin, refreshMember } = useAuth()
  const { data: members = [], isLoading } = useMembers()
  const createMember = useCreateMember()
  const updateMember = useUpdateMember()
  const resetPassword = useResetPassword()
  const deactivateMember = useDeactivateMember()
  const reactivateMember = useReactivateMember()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active')
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)
  const [pendingTransfer, setPendingTransfer] = useState<EditForm | null>(null)
  const [resetTarget, setResetTarget] = useState<Member | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<Member | null>(null)
  const [inactiveAt, setInactiveAt] = useState(todayWIB())

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return members.filter((m) => {
      if (statusFilter === 'active' && !m.is_active) return false
      if (statusFilter === 'inactive' && m.is_active) return false
      if (!q) return true
      return (
        m.full_name.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        (m.phone ?? '').toLowerCase().includes(q)
      )
    })
  }, [members, search, statusFilter])

  const createForm = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      full_name: '',
      username: '',
      password: '',
      phone: '',
      gender: '',
      position: 'anggota',
      role: 'anggota',
    },
  })

  const editForm = useForm<EditForm>({
    resolver: zodResolver(editSchema),
  })

  const resetForm = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '' },
  })

  const openEdit = (m: Member) => {
    setEditing(m)
    editForm.reset({
      full_name: m.full_name,
      username: m.username,
      phone: m.phone ?? '',
      gender: m.gender ?? '',
      position: m.position,
      role: m.role,
    })
  }

  const handleCreate = createForm.handleSubmit(async (values) => {
    await createMember.mutateAsync({
      full_name: values.full_name,
      username: values.username,
      password: values.password,
      phone: values.phone || null,
      gender: (values.gender || null) as Gender | null,
      position: values.position,
      role: values.role,
    })
    toast.success(`Akun @${values.username} berhasil dibuat`)
    createForm.reset()
    setCreateOpen(false)
  })

  const executeEdit = async (values: EditForm) => {
    if (!editing) return
    const isTransfer = values.role === 'super_admin' && editing.role !== 'super_admin'
    await updateMember.mutateAsync({
      id: editing.id,
      prevUsername: editing.username,
      username: values.username,
      full_name: values.full_name,
      phone: values.phone || null,
      gender: (values.gender || null) as Gender | null,
      position: values.position,
      role: values.role,
      prevRole: editing.role,
    })
    if (isTransfer) {
      await refreshMember()
      toast.success(`Hak Super Admin berhasil diserahkan ke ${editing.full_name}`)
    } else {
      if (editing.id === me?.id) {
        await refreshMember()
      }
      toast.success('Data anggota diperbarui')
    }
    setPendingTransfer(null)
    setEditing(null)
  }

  const handleEdit = editForm.handleSubmit(async (values) => {
    if (!editing) return
    if (values.role === 'super_admin' && editing.role !== 'super_admin') {
      setPendingTransfer(values)
      return
    }
    await executeEdit(values)
  })

  const handleReset = resetForm.handleSubmit(async ({ password }) => {
    if (!resetTarget) return
    await resetPassword.mutateAsync({ member_id: resetTarget.id, password })
    toast.success(`Password @${resetTarget.username} berhasil direset`)
    resetForm.reset()
    setResetTarget(null)
  })

  const handleDeactivate = async () => {
    if (!deactivateTarget) return
    await deactivateMember.mutateAsync({ member_id: deactivateTarget.id, inactive_at: inactiveAt })
    toast.success(`${deactivateTarget.full_name} dinonaktifkan`)
    setDeactivateTarget(null)
  }

  const handleReactivate = async (m: Member) => {
    await reactivateMember.mutateAsync(m.id)
    toast.success(`${m.full_name} diaktifkan kembali`)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Anggota"
        description={
          isSuperAdmin
            ? 'Kelola data anggota, jabatan, role, dan akun login.'
            : 'Daftar anggota organisasi (hanya lihat).'
        }
        action={
          isSuperAdmin ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Tambah Anggota
            </Button>
          ) : undefined
        }
      />

      {/* Filter bar */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, username, atau no. HP..."
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Aktif saja</SelectItem>
            <SelectItem value="inactive">Nonaktif saja</SelectItem>
            <SelectItem value="all">Semua status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada anggota ditemukan"
          description="Coba ubah filter pencarian atau tambahkan anggota baru."
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-2 md:hidden">
            {filtered.map((m) => (
              <Card key={m.id}>
                <CardContent className="flex items-start justify-between gap-2 p-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium">{m.full_name}</span>
                      <Badge variant="secondary">{POSITION_LABEL[m.position]}</Badge>
                      <Badge variant={roleBadgeVariant(m.role)}>{ROLE_LABEL[m.role]}</Badge>
                      {!m.is_active && <Badge variant="outline">Nonaktif</Badge>}
                    </div>
                    <p className="text-muted-foreground text-xs">
                      @{m.username}
                      {m.phone ? ` · ${m.phone}` : ''}
                      {m.gender ? ` · ${GENDER_LABEL[m.gender]}` : ''}
                    </p>
                    {!m.is_active && m.inactive_at && (
                      <p className="text-muted-foreground text-xs">
                        Nonaktif sejak {formatTanggal(m.inactive_at)}
                      </p>
                    )}
                  </div>
                  {isSuperAdmin && (
                    <MemberRowMenu
                      member={m}
                      isSelf={m.id === me?.id}
                      onEdit={() => openEdit(m)}
                      onReset={() => {
                        resetForm.reset()
                        setResetTarget(m)
                      }}
                      onDeactivate={() => {
                        setInactiveAt(todayWIB())
                        setDeactivateTarget(m)
                      }}
                      onReactivate={() => void handleReactivate(m)}
                    />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden rounded-md border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>No. HP/WA</TableHead>
                  <TableHead>L/P</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  {isSuperAdmin && <TableHead className="w-12" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">@{m.username}</TableCell>
                    <TableCell>{m.phone ?? '–'}</TableCell>
                    <TableCell>{m.gender ?? '–'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{POSITION_LABEL[m.position]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={roleBadgeVariant(m.role)}>{ROLE_LABEL[m.role]}</Badge>
                    </TableCell>
                    <TableCell>
                      {m.is_active ? (
                        <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
                          Aktif
                        </Badge>
                      ) : (
                        <div className="space-y-0.5">
                          <Badge variant="outline">Nonaktif</Badge>
                          {m.inactive_at && (
                            <p className="text-muted-foreground text-[11px]">
                              {formatTanggal(m.inactive_at, 'd MMM yyyy')}
                            </p>
                          )}
                        </div>
                      )}
                    </TableCell>
                    {isSuperAdmin && (
                      <TableCell>
                        <MemberRowMenu
                          member={m}
                          isSelf={m.id === me?.id}
                          onEdit={() => openEdit(m)}
                          onReset={() => {
                            resetForm.reset()
                            setResetTarget(m)
                          }}
                          onDeactivate={() => {
                            setInactiveAt(todayWIB())
                            setDeactivateTarget(m)
                          }}
                          onReactivate={() => void handleReactivate(m)}
                        />
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Anggota</DialogTitle>
            <DialogDescription>Buat data anggota sekaligus akun login-nya.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Nama Lengkap</Label>
              <Input id="c-name" {...createForm.register('full_name')} />
              {createForm.formState.errors.full_name && (
                <p className="text-destructive text-xs">
                  {createForm.formState.errors.full_name.message}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-user">Username</Label>
                <Input id="c-user" autoCapitalize="none" {...createForm.register('username')} />
                {createForm.formState.errors.username && (
                  <p className="text-destructive text-xs">
                    {createForm.formState.errors.username.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-pass">Password Awal</Label>
                <Input id="c-pass" type="password" {...createForm.register('password')} />
                {createForm.formState.errors.password && (
                  <p className="text-destructive text-xs">
                    {createForm.formState.errors.password.message}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-phone">No. HP / WA</Label>
                <Input id="c-phone" placeholder="08..." {...createForm.register('phone')} />
              </div>
              <div className="space-y-1.5">
                <Label>Jenis Kelamin</Label>
                <Select
                  value={createForm.watch('gender') || 'none'}
                  onValueChange={(v) => createForm.setValue('gender', v === 'none' ? '' : (v as Gender))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">–</SelectItem>
                    <SelectItem value="L">Laki-laki</SelectItem>
                    <SelectItem value="P">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Jabatan</Label>
                <Select
                  value={createForm.watch('position')}
                  onValueChange={(v) => createForm.setValue('position', v as Position)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="anggota">Anggota</SelectItem>
                    <SelectItem value="ketua">Ketua</SelectItem>
                    <SelectItem value="sekretaris">Sekretaris</SelectItem>
                    <SelectItem value="bendahara">Bendahara</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Role Akses</Label>
                <Select
                  value={createForm.watch('role')}
                  onValueChange={(v) => createForm.setValue('role', v as 'admin' | 'anggota')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="anggota">Anggota</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createMember.isPending}>
                {createMember.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Anggota</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="e-name">Nama Lengkap</Label>
              <Input id="e-name" {...editForm.register('full_name')} />
              {editForm.formState.errors.full_name && (
                <p className="text-destructive text-xs">
                  {editForm.formState.errors.full_name.message}
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="e-user">Username</Label>
                <Input id="e-user" autoCapitalize="none" {...editForm.register('username')} />
                {editForm.formState.errors.username && (
                  <p className="text-destructive text-xs">
                    {editForm.formState.errors.username.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-phone">No. HP / WA</Label>
                <Input id="e-phone" {...editForm.register('phone')} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Jenis Kelamin</Label>
                <Select
                  value={editForm.watch('gender') || 'none'}
                  onValueChange={(v) => editForm.setValue('gender', v === 'none' ? '' : (v as Gender))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">–</SelectItem>
                    <SelectItem value="L">Laki-laki</SelectItem>
                    <SelectItem value="P">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Jabatan</Label>
                <Select
                  value={editForm.watch('position')}
                  onValueChange={(v) => editForm.setValue('position', v as Position)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="anggota">Anggota</SelectItem>
                    <SelectItem value="ketua">Ketua</SelectItem>
                    <SelectItem value="sekretaris">Sekretaris</SelectItem>
                    <SelectItem value="bendahara">Bendahara</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Role Akses</Label>
              <Select
                value={editForm.watch('role')}
                disabled={editing?.role === 'super_admin'}
                onValueChange={(v) => editForm.setValue('role', v as Role)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="anggota">Anggota</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  {(editing?.is_active || editing?.role === 'super_admin') && (
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                  )}
                </SelectContent>
              </Select>
              {editing?.role === 'super_admin' && (
                <p className="text-muted-foreground text-xs">
                  Untuk melepas Super Admin, ubah role anggota aktif lain menjadi Super Admin.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={updateMember.isPending}>
                {updateMember.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetTarget} onOpenChange={(o) => !o && setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Atur password baru untuk {resetTarget?.full_name} (@{resetTarget?.username}).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReset} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="r-pass">Password Baru</Label>
              <Input id="r-pass" type="password" {...resetForm.register('password')} />
              {resetForm.formState.errors.password && (
                <p className="text-destructive text-xs">
                  {resetForm.formState.errors.password.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={resetPassword.isPending}>
                {resetPassword.isPending ? 'Menyimpan...' : 'Reset Password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deactivate Dialog */}
      <Dialog open={!!deactivateTarget} onOpenChange={(o) => !o && setDeactivateTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nonaktifkan Anggota</DialogTitle>
            <DialogDescription>
              {deactivateTarget?.full_name} tidak akan bisa login dan tagihan berhenti sejak tanggal
              nonaktif. Riwayat tetap tersimpan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="inactive-at">Tanggal Nonaktif</Label>
            <DatePicker
              id="inactive-at"
              value={inactiveAt}
              onChange={setInactiveAt}
              sheetTitle="Tanggal Nonaktif"
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeactivateTarget(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDeactivate()}
              disabled={deactivateMember.isPending}
            >
              {deactivateMember.isPending ? 'Memproses...' : 'Nonaktifkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer Super Admin Confirmation */}
      <AlertDialog open={!!pendingTransfer} onOpenChange={(o) => !o && setPendingTransfer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Serahkan Hak Super Admin?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan menyerahkan hak Super Admin ke <strong>{editing?.full_name}</strong>. Role
              akun Anda otomatis akan berubah menjadi <strong>Admin</strong> dan Anda tidak lagi
              bisa mengelola akun maupun master data. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={updateMember.isPending}
              onClick={() => {
                if (pendingTransfer) void executeEdit(pendingTransfer)
              }}
            >
              {updateMember.isPending ? 'Memproses...' : 'Ya, Serahkan'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function MemberRowMenu({
  member,
  isSelf,
  onEdit,
  onReset,
  onDeactivate,
  onReactivate,
}: {
  member: Member
  isSelf: boolean
  onEdit: () => void
  onReset: () => void
  onDeactivate: () => void
  onReactivate: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Menu anggota">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="mr-2 size-4" />
          Edit Data
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onReset}>
          <KeyRound className="mr-2 size-4" />
          Reset Password
        </DropdownMenuItem>
        {!isSelf && (
          <>
            <DropdownMenuSeparator />
            {member.is_active ? (
              <DropdownMenuItem onClick={onDeactivate} className="text-destructive">
                <UserX className="mr-2 size-4" />
                Nonaktifkan
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={onReactivate}>
                <UserCheck className="mr-2 size-4" />
                Aktifkan Kembali
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

