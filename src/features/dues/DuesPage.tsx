import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Check, Pencil, Plus, Trash2, Users, X } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { DatePicker } from '@/components/DatePicker'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/features/auth/AuthProvider'
import {
  useAddDuesParticipants,
  useCreateDuesCategory,
  useDeleteDuesCategory,
  useDeleteDuesPayment,
  useDuesBills,
  useDuesCategories,
  useDuesParticipants,
  useDuesPayments,
  useRecordDuesPayment,
  useRemoveDuesParticipant,
  useUpdateDuesCategory,
  useUpdateParticipantStartDate,
} from '@/hooks/useDues'
import { useMembers } from '@/hooks/useMembers'
import { formatRupiah, formatTanggal, namaBulan } from '@/lib/format'
import { monthKeysOfYear, periodLabel, todayWIB, wibParts } from '@/lib/period'
import {
  PERIOD_TYPE_LABEL,
  type DuesCategory,
  type Member,
  type PeriodType,
} from '@/types/models'

export function DuesPage() {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <MemberDuesView />
  return <AdminDuesView />
}

function MemberDuesView() {
  const { data: bills = [], isLoading: billsLoading } = useDuesBills()
  const { data: payments = [], isLoading: payLoading } = useDuesPayments()
  const { data: categories = [] } = useDuesCategories()

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const unpaid = useMemo(() => bills.filter((b) => !b.paid), [bills])
  const totalDue = useMemo(() => unpaid.reduce((s, b) => s + Number(b.amount_due), 0), [unpaid])

  return (
    <div className="space-y-4">
      <PageHeader title="Iuran Saya" description="Ringkasan tagihan dan riwayat pembayaran Anda." />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-muted-foreground text-sm font-medium">Total Tunggakan</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold tabular-nums">{formatRupiah(totalDue)}</p>
          <p className="text-muted-foreground mt-0.5 text-xs">
            {unpaid.length === 0 ? 'Semua tagihan lunas.' : `${unpaid.length} periode belum dibayar`}
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="unpaid">
        <TabsList>
          <TabsTrigger value="unpaid">Belum Lunas ({unpaid.length})</TabsTrigger>
          <TabsTrigger value="history">Riwayat Bayar ({payments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="unpaid" className="mt-4">
          {billsLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : unpaid.length === 0 ? (
            <EmptyState title="Tidak ada tunggakan" description="Semua tagihan iuran Anda sudah lunas." />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Periode</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {unpaid.map((b) => (
                    <TableRow key={`${b.category_id}-${b.period_key}`}>
                      <TableCell className="font-medium">{b.category_name}</TableCell>
                      <TableCell>{periodLabel(b.period_key)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(b.amount_due)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          {payLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : payments.length === 0 ? (
            <EmptyState title="Belum ada riwayat pembayaran" />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Periode</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{formatTanggal(p.paid_at, 'd MMM yyyy')}</TableCell>
                      <TableCell className="font-medium">
                        {catMap.get(p.category_id)?.name ?? '–'}
                      </TableCell>
                      <TableCell>{periodLabel(p.period_key)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(p.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function AdminDuesView() {
  const { isSuperAdmin } = useAuth()
  const { data: categories = [], isLoading: catLoading } = useDuesCategories()
  const { data: members = [] } = useMembers()
  const { data: allParticipants = [] } = useDuesParticipants()
  const { data: allBills = [] } = useDuesBills()
  const { data: payments = [] } = useDuesPayments()

  const deletePayment = useDeleteDuesPayment()
  const deleteCategory = useDeleteDuesCategory()

  const billableCategories = useMemo(
    () => categories.filter((c) => c.period_type !== 'sukarela'),
    [categories],
  )

  const [selectedCatId, setSelectedCatId] = useState<string>('')
  const currentYear = wibParts().year
  const [matrixYear, setMatrixYear] = useState(currentYear)

  const [payOpen, setPayOpen] = useState(false)
  const [catDialogOpen, setCatDialogOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<DuesCategory | null>(null)
  const [deletingCat, setDeletingCat] = useState<DuesCategory | null>(null)
  const [participantCat, setParticipantCat] = useState<DuesCategory | null>(null)

  useEffect(() => {
    if (!selectedCatId && billableCategories.length > 0) {
      setSelectedCatId(billableCategories[0].id)
    }
  }, [billableCategories, selectedCatId])

  const selectedCat = billableCategories.find((c) => c.id === selectedCatId) ?? null
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  // Matrix rows for selectedCat
  const matrixData = useMemo(() => {
    if (!selectedCat) return { rows: [], years: [currentYear] }
    const catBills = allBills.filter((b) => b.category_id === selectedCat.id)
    const catParticipants = allParticipants.filter((p) => p.category_id === selectedCat.id)

    const yearSet = new Set<number>([currentYear])
    for (const b of catBills) {
      if (b.period_start) yearSet.add(Number(b.period_start.slice(0, 4)))
    }
    const years = Array.from(yearSet).sort((a, b) => b - a)

    const byMember = new Map<string, Map<string, { paid: boolean; due: number }>>()
    for (const b of catBills) {
      if (!byMember.has(b.member_id)) byMember.set(b.member_id, new Map())
      byMember.get(b.member_id)!.set(b.period_key, { paid: b.paid, due: Number(b.amount_due) })
    }

    const rows = catParticipants
      .map((p) => {
        const m = memberMap.get(p.member_id)
        const cells = byMember.get(p.member_id) ?? new Map()
        let totalDue = 0
        for (const v of cells.values()) totalDue += v.due
        return {
          member_id: p.member_id,
          name: m?.full_name ?? '–',
          is_active: m?.is_active ?? true,
          cells,
          totalDue,
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))

    return { rows, years }
  }, [selectedCat, allBills, allParticipants, memberMap, currentYear])

  const monthKeys = useMemo(() => monthKeysOfYear(matrixYear), [matrixYear])

  return (
    <div className="space-y-4">
      <PageHeader
        title="Iuran"
        description="Kelola kategori, peserta, pembayaran, dan matriks iuran."
        action={
          <Button onClick={() => setPayOpen(true)} disabled={categories.length === 0}>
            <Plus className="mr-1.5 size-4" />
            Catat Pembayaran
          </Button>
        }
      />

      <Tabs defaultValue="matrix">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="matrix">Matriks</TabsTrigger>
          <TabsTrigger value="payments">Pembayaran ({payments.length})</TabsTrigger>
          <TabsTrigger value="categories">Kategori ({categories.length})</TabsTrigger>
        </TabsList>

        {/* MATRIX TAB */}
        <TabsContent value="matrix" className="mt-4 space-y-3">
          {billableCategories.length === 0 ? (
            <EmptyState
              title="Belum ada kategori iuran wajib"
              description="Buat kategori bulanan, tahunan, atau sekali bayar di tab Kategori."
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={selectedCatId} onValueChange={setSelectedCatId}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {billableCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({PERIOD_TYPE_LABEL[c.period_type]})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedCat?.period_type === 'bulanan' && (
                  <Select
                    value={String(matrixYear)}
                    onValueChange={(v) => setMatrixYear(Number(v))}
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {matrixData.years.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {selectedCat && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setParticipantCat(selectedCat)}
                  >
                    <Users className="mr-1.5 size-3.5" />
                    Kelola Peserta
                  </Button>
                )}
              </div>

              {matrixData.rows.length === 0 ? (
                <EmptyState
                  title="Belum ada peserta pada kategori ini"
                  action={
                    selectedCat && (
                      <Button variant="outline" onClick={() => setParticipantCat(selectedCat)}>
                        Tambah Peserta
                      </Button>
                    )
                  }
                />
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="bg-background sticky left-0 z-10 min-w-[150px]">
                          Anggota
                        </TableHead>
                        {selectedCat?.period_type === 'bulanan' &&
                          monthKeys.map((k, i) => (
                            <TableHead key={k} className="text-center text-xs">
                              {namaBulan(i + 1, true)}
                            </TableHead>
                          ))}
                        {selectedCat?.period_type === 'tahunan' &&
                          matrixData.years.map((y) => (
                            <TableHead key={y} className="text-center text-xs">
                              {y}
                            </TableHead>
                          ))}
                        {selectedCat?.period_type === 'sekali' && (
                          <TableHead className="text-center text-xs">Status</TableHead>
                        )}
                        <TableHead className="text-right">Tunggakan</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {matrixData.rows.map((row) => (
                        <TableRow key={row.member_id}>
                          <TableCell className="bg-background sticky left-0 z-10 font-medium">
                            {row.name}
                            {!row.is_active && (
                              <Badge variant="outline" className="ml-1.5 text-[10px]">
                                Nonaktif
                              </Badge>
                            )}
                          </TableCell>
                          {selectedCat?.period_type === 'bulanan' &&
                            monthKeys.map((k) => {
                              const cell = row.cells.get(k)
                              return (
                                <TableCell key={k} className="text-center">
                                  <MatrixCell cell={cell} />
                                </TableCell>
                              )
                            })}
                          {selectedCat?.period_type === 'tahunan' &&
                            matrixData.years.map((y) => {
                              const cell = row.cells.get(String(y))
                              return (
                                <TableCell key={y} className="text-center">
                                  <MatrixCell cell={cell} />
                                </TableCell>
                              )
                            })}
                          {selectedCat?.period_type === 'sekali' && (
                            <TableCell className="text-center">
                              <MatrixCell cell={row.cells.get('once')} />
                            </TableCell>
                          )}
                          <TableCell className="text-right font-medium tabular-nums">
                            {row.totalDue > 0 ? (
                              <span className="text-destructive">{formatRupiah(row.totalDue)}</span>
                            ) : (
                              <span className="text-muted-foreground">Rp 0</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          )}
        </TabsContent>

        {/* PAYMENTS TAB */}
        <TabsContent value="payments" className="mt-4">
          {payments.length === 0 ? (
            <EmptyState title="Belum ada pembayaran tercatat" />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Anggota</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Periode</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatTanggal(p.paid_at, 'd MMM yyyy')}
                      </TableCell>
                      <TableCell className="font-medium">
                        {memberMap.get(p.member_id)?.full_name ?? '–'}
                      </TableCell>
                      <TableCell>{catMap.get(p.category_id)?.name ?? '–'}</TableCell>
                      <TableCell>{periodLabel(p.period_key)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(p.amount)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Hapus pembayaran"
                          onClick={async () => {
                            await deletePayment.mutateAsync(p.id)
                            toast.success('Pembayaran dihapus')
                          }}
                        >
                          <Trash2 className="text-destructive size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* CATEGORIES TAB */}
        <TabsContent value="categories" className="mt-4 space-y-3">
          {isSuperAdmin && (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => {
                  setEditingCat(null)
                  setCatDialogOpen(true)
                }}
              >
                <Plus className="mr-1.5 size-4" />
                Tambah Kategori
              </Button>
            </div>
          )}

          {catLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : categories.length === 0 ? (
            <EmptyState title="Belum ada kategori iuran" />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {categories.map((c) => {
                const pCount = allParticipants.filter((p) => p.category_id === c.id).length
                return (
                  <Card key={c.id}>
                    <CardContent className="flex items-start justify-between gap-3 p-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium">{c.name}</span>
                          <Badge variant="secondary">{PERIOD_TYPE_LABEL[c.period_type]}</Badge>
                          {!c.is_active && <Badge variant="outline">Nonaktif</Badge>}
                        </div>
                        <p className="text-muted-foreground text-xs">
                          {c.period_type === 'sukarela'
                            ? 'Nominal bebas'
                            : formatRupiah(c.amount)}{' '}
                          · Mulai {formatTanggal(c.start_date, 'd MMM yyyy')}
                          {c.period_type !== 'sukarela' ? ` · ${pCount} peserta` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {c.period_type !== 'sukarela' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setParticipantCat(c)}
                          >
                            <Users className="mr-1 size-3.5" />
                            Peserta
                          </Button>
                        )}
                        {isSuperAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => {
                                setEditingCat(c)
                                setCatDialogOpen(true)
                              }}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => setDeletingCat(c)}>
                              <Trash2 className="text-destructive size-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <RecordPaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        members={members}
        categories={categories.filter((c) => c.is_active)}
        allBills={allBills}
      />

      <CategoryFormDialog
        open={catDialogOpen}
        onOpenChange={setCatDialogOpen}
        initial={editingCat}
      />

      {participantCat && (
        <ParticipantsDialog
          category={participantCat}
          members={members}
          onClose={() => setParticipantCat(null)}
        />
      )}

      <AlertDialog open={!!deletingCat} onOpenChange={(o) => !o && setDeletingCat(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kategori?</AlertDialogTitle>
            <AlertDialogDescription>
              Kategori "{deletingCat?.name}" hanya bisa dihapus jika belum memiliki pembayaran.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deletingCat) return
                await deleteCategory.mutateAsync(deletingCat.id)
                toast.success('Kategori dihapus')
                setDeletingCat(null)
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function MatrixCell({ cell }: { cell?: { paid: boolean; due: number } }) {
  if (!cell) return <span className="text-muted-foreground">–</span>
  if (cell.paid) {
    return (
      <span
        className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        title="Lunas"
      >
        <Check className="size-3.5" />
      </span>
    )
  }
  return (
    <span
      className="bg-destructive/15 text-destructive inline-flex size-6 items-center justify-center rounded-full"
      title={`Belum bayar (${formatRupiah(cell.due)})`}
    >
      <X className="size-3.5" />
    </span>
  )
}

function CategoryFormDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial: DuesCategory | null
}) {
  const createCat = useCreateDuesCategory()
  const updateCat = useUpdateDuesCategory()

  const [name, setName] = useState('')
  const [periodType, setPeriodType] = useState<PeriodType>('bulanan')
  const [amount, setAmount] = useState('25000')
  const [startDate, setStartDate] = useState(todayWIB())
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (!open) return
    setName(initial?.name ?? '')
    setPeriodType(initial?.period_type ?? 'bulanan')
    setAmount(initial?.amount ? String(initial.amount) : '25000')
    setStartDate(initial?.start_date ?? todayWIB())
    setIsActive(initial?.is_active ?? true)
  }, [open, initial])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const numAmount = periodType === 'sukarela' ? null : Number(amount)
    if (periodType !== 'sukarela' && (!numAmount || numAmount <= 0)) {
      toast.error('Nominal harus lebih dari 0')
      return
    }
    const payload = {
      name,
      period_type: periodType,
      amount: numAmount,
      start_date: startDate,
      is_active: isActive,
    }
    if (initial) {
      await updateCat.mutateAsync({ id: initial.id, ...payload })
      toast.success('Kategori diperbarui')
    } else {
      await createCat.mutateAsync(payload)
      toast.success('Kategori ditambahkan')
    }
    onOpenChange(false)
  }

  const pending = createCat.isPending || updateCat.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit Kategori Iuran' : 'Tambah Kategori Iuran'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Nama Kategori</Label>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kas Bulanan / Iuran 17 Agustus"
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Tipe Periode</Label>
              <Select value={periodType} onValueChange={(v) => setPeriodType(v as PeriodType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bulanan">Bulanan</SelectItem>
                  <SelectItem value="tahunan">Tahunan</SelectItem>
                  <SelectItem value="sekali">Sekali</SelectItem>
                  <SelectItem value="sukarela">Sukarela</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-start">Tanggal Mulai</Label>
              <DatePicker
                id="cat-start"
                value={startDate}
                onChange={setStartDate}
                sheetTitle="Tanggal Mulai"
                required
              />
            </div>
          </div>
          {periodType !== 'sukarela' && (
            <div className="space-y-1.5">
              <Label htmlFor="cat-amt">Nominal (Rp)</Label>
              <Input
                id="cat-amt"
                type="number"
                min={1}
                step={500}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
          )}
          <div className="flex items-center justify-between rounded-md border p-3">
            <Label htmlFor="cat-active" className="cursor-pointer">
              Kategori Aktif
            </Label>
            <Switch id="cat-active" checked={isActive} onCheckedChange={setIsActive} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ParticipantsDialog({
  category,
  members,
  onClose,
}: {
  category: DuesCategory
  members: Member[]
  onClose: () => void
}) {
  const { data: participants = [] } = useDuesParticipants(category.id)
  const addParticipants = useAddDuesParticipants()
  const updateStart = useUpdateParticipantStartDate()
  const removeParticipant = useRemoveDuesParticipant()

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [defaultStart, setDefaultStart] = useState(todayWIB())

  const participantMap = useMemo(
    () => new Map(participants.map((p) => [p.member_id, p])),
    [participants],
  )
  const available = useMemo(
    () => members.filter((m) => m.is_active && !participantMap.has(m.id)),
    [members, participantMap],
  )

  const handleAdd = async () => {
    if (selectedIds.length === 0) return
    await addParticipants.mutateAsync(
      selectedIds.map((member_id) => ({
        category_id: category.id,
        member_id,
        start_date: defaultStart,
      })),
    )
    setSelectedIds([])
    toast.success(`${selectedIds.length} peserta ditambahkan`)
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Peserta: {category.name}</DialogTitle>
          <DialogDescription>
            Tagihan setiap peserta dihitung mulai dari tanggal mulai masing-masing.
          </DialogDescription>
        </DialogHeader>

        {/* Add new participants */}
        {available.length > 0 && (
          <div className="space-y-2 rounded-md border p-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-semibold">Tambah Peserta Baru</Label>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === available.length ? [] : available.map((m) => m.id),
                  )
                }
              >
                {selectedIds.length === available.length ? 'Batal semua' : 'Pilih semua'}
              </Button>
            </div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
              {available.map((m) => (
                <label key={m.id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={selectedIds.includes(m.id)}
                    onCheckedChange={(v) =>
                      setSelectedIds((prev) =>
                        v ? [...prev, m.id] : prev.filter((id) => id !== m.id),
                      )
                    }
                  />
                  <span>{m.full_name}</span>
                </label>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <DatePicker
                value={defaultStart}
                onChange={setDefaultStart}
                displayFormat="d MMM yyyy"
                sheetTitle="Tanggal Mulai Peserta"
                className="flex-1"
                required
              />
              <Button
                size="sm"
                disabled={selectedIds.length === 0 || addParticipants.isPending}
                onClick={() => void handleAdd()}
              >
                Tambah ({selectedIds.length})
              </Button>
            </div>
          </div>
        )}

        {/* Current participants */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold">
            Peserta Terdaftar ({participants.length})
          </Label>
          {participants.length === 0 ? (
            <p className="text-muted-foreground text-sm">Belum ada peserta.</p>
          ) : (
            <div className="divide-y rounded-md border">
              {participants.map((p) => {
                const m = members.find((x) => x.id === p.member_id)
                return (
                  <div key={p.member_id} className="flex items-center justify-between gap-2 p-2.5">
                    <span className="truncate text-sm font-medium">{m?.full_name ?? '–'}</span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <DatePicker
                        value={p.start_date}
                        displayFormat="d MMM yyyy"
                        sheetTitle={`Tanggal Mulai · ${m?.full_name ?? 'Peserta'}`}
                        className="h-8 w-36 text-xs"
                        required
                        onChange={async (nextDate) => {
                          if (nextDate && nextDate !== p.start_date) {
                            await updateStart.mutateAsync({
                              category_id: category.id,
                              member_id: p.member_id,
                              start_date: nextDate,
                            })
                            toast.success('Tanggal mulai diperbarui')
                          }
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={async () => {
                          await removeParticipant.mutateAsync({
                            category_id: category.id,
                            member_id: p.member_id,
                          })
                          toast.success('Peserta dihapus')
                        }}
                      >
                        <X className="text-destructive size-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function RecordPaymentDialog({
  open,
  onOpenChange,
  members,
  categories,
  allBills,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  members: Member[]
  categories: DuesCategory[]
  allBills: ReturnType<typeof useDuesBills>['data']
}) {
  const recordPayment = useRecordDuesPayment()
  const [memberId, setMemberId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>([])
  const [amount, setAmount] = useState('')
  const [paidAt, setPaidAt] = useState(todayWIB())
  const [note, setNote] = useState('')

  const category = categories.find((c) => c.id === categoryId) ?? null
  const isVoluntary = category?.period_type === 'sukarela'

  const unpaidPeriods = useMemo(() => {
    if (!memberId || !categoryId || isVoluntary) return []
    return (allBills ?? [])
      .filter((b) => b.member_id === memberId && b.category_id === categoryId && !b.paid)
      .sort((a, b) => a.period_key.localeCompare(b.period_key))
  }, [allBills, memberId, categoryId, isVoluntary])

  useEffect(() => {
    if (!open) return
    setPaidAt(todayWIB())
    setNote('')
    setSelectedPeriods([])
  }, [open])

  useEffect(() => {
    setSelectedPeriods([])
    if (category) {
      setAmount(category.amount ? String(category.amount) : '')
    }
  }, [categoryId, memberId, category])

  const numAmount = Number(amount) || 0
  const totalPay = isVoluntary ? numAmount : numAmount * selectedPeriods.length

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!memberId || !categoryId) return
    if (numAmount <= 0) {
      toast.error('Nominal harus lebih dari 0')
      return
    }
    if (!isVoluntary && selectedPeriods.length === 0) {
      toast.error('Pilih minimal satu periode tagihan')
      return
    }
    await recordPayment.mutateAsync({
      member_id: memberId,
      category_id: categoryId,
      period_keys: isVoluntary ? ['sukarela'] : selectedPeriods,
      paid_at: paidAt,
      amount_per_period: numAmount,
      note: note || null,
    })
    toast.success('Pembayaran berhasil dicatat')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Catat Pembayaran Iuran</DialogTitle>
          <DialogDescription>
            Pilih beberapa periode sekaligus untuk pembayaran rapel.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label>Anggota</Label>
            <Select value={memberId} onValueChange={setMemberId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih anggota" />
              </SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.full_name}
                    {!m.is_active ? ' (Nonaktif)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Kategori</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} ({PERIOD_TYPE_LABEL[c.period_type]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {memberId && categoryId && !isVoluntary && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Periode Belum Lunas ({unpaidPeriods.length})</Label>
                {unpaidPeriods.length > 0 && (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() =>
                      setSelectedPeriods(
                        selectedPeriods.length === unpaidPeriods.length
                          ? []
                          : unpaidPeriods.map((b) => b.period_key),
                      )
                    }
                  >
                    {selectedPeriods.length === unpaidPeriods.length ? 'Batal semua' : 'Pilih semua'}
                  </Button>
                )}
              </div>
              {unpaidPeriods.length === 0 ? (
                <p className="text-muted-foreground rounded-md border p-3 text-xs">
                  Tidak ada tagihan belum lunas (atau anggota bukan peserta kategori ini).
                </p>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-md border p-2.5">
                  {unpaidPeriods.map((b) => (
                    <label key={b.period_key} className="flex cursor-pointer items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <Checkbox
                          checked={selectedPeriods.includes(b.period_key)}
                          onCheckedChange={(v) =>
                            setSelectedPeriods((prev) =>
                              v
                                ? [...prev, b.period_key]
                                : prev.filter((k) => k !== b.period_key),
                            )
                          }
                        />
                        {periodLabel(b.period_key)}
                      </span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {formatRupiah(b.amount_due)}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pay-amt">
                {isVoluntary ? 'Nominal (Rp)' : 'Nominal per Periode (Rp)'}
              </Label>
              <Input
                id="pay-amt"
                type="number"
                min={1}
                step={500}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pay-date">Tanggal Bayar</Label>
              <DatePicker
                id="pay-date"
                value={paidAt}
                onChange={setPaidAt}
                sheetTitle="Tanggal Bayar"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-note">Catatan (opsional)</Label>
            <Input id="pay-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          {totalPay > 0 && (
            <div className="bg-muted/50 flex items-center justify-between rounded-md px-3 py-2 text-sm">
              <span>Total Dibayar</span>
              <span className="font-semibold tabular-nums">{formatRupiah(totalPay)}</span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={recordPayment.isPending}>
              {recordPayment.isPending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

