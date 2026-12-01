import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Banknote, Plus, Trash2 } from 'lucide-react'
import { DatePicker } from '@/components/DatePicker'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { useMembers } from '@/hooks/useMembers'
import {
  useCreateSavingsDeposit,
  useDeleteSavingsDeposit,
  useSavingsBalances,
  useSavingsDeposits,
  useSavingsWithdrawals,
  useWithdrawAllSavings,
} from '@/hooks/useSavings'
import { formatRupiah, formatTanggal } from '@/lib/format'
import { todayWIB } from '@/lib/period'

export function SavingsPage() {
  const { isAdmin } = useAuth()
  const { data: members = [] } = useMembers(isAdmin)
  const { data: balances = [], isLoading: balLoading } = useSavingsBalances()
  const { data: deposits = [], isLoading: depLoading } = useSavingsDeposits()
  const { data: withdrawals = [], isLoading: wdLoading } = useSavingsWithdrawals()

  const createDeposit = useCreateSavingsDeposit()
  const deleteDeposit = useDeleteSavingsDeposit()
  const withdrawAll = useWithdrawAllSavings()

  const [depositOpen, setDepositOpen] = useState(false)
  const [memberId, setMemberId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayWIB())
  const [note, setNote] = useState('')

  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [wdDate, setWdDate] = useState(todayWIB())
  const [wdNote, setWdNote] = useState('')

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const totalBalance = useMemo(() => balances.reduce((s, b) => s + b.balance, 0), [balances])

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number(amount)
    if (!memberId || !num || num <= 0) {
      toast.error('Pilih anggota dan isi nominal > 0')
      return
    }
    await createDeposit.mutateAsync({ member_id: memberId, amount: num, date, note: note || null })
    toast.success('Setoran tabungan dicatat')
    setAmount('')
    setNote('')
    setDepositOpen(false)
  }

  const handleWithdrawAll = async (e: React.FormEvent) => {
    e.preventDefault()
    await withdrawAll.mutateAsync({ date: wdDate, note: wdNote || null })
    toast.success('Seluruh saldo tabungan berhasil dicairkan')
    setWdNote('')
    setWithdrawOpen(false)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={isAdmin ? 'Tabungan Pribadi' : 'Tabungan Saya'}
        description={
          isAdmin
            ? 'Catat setoran tabungan anggota dan pencairan massal.'
            : 'Saldo dan riwayat tabungan pribadi Anda.'
        }
        action={
          isAdmin && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                disabled={totalBalance <= 0}
                onClick={() => {
                  setWdDate(todayWIB())
                  setWithdrawOpen(true)
                }}
              >
                <Banknote className="mr-1.5 size-4" />
                Cairkan Semua
              </Button>
              <Button
                onClick={() => {
                  setDate(todayWIB())
                  setDepositOpen(true)
                }}
              >
                <Plus className="mr-1.5 size-4" />
                Catat Setoran
              </Button>
            </div>
          )
        }
      />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-muted-foreground text-sm font-medium">
            {isAdmin ? 'Total Saldo Tabungan Aktif' : 'Saldo Tabungan Anda'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold tabular-nums">{formatRupiah(totalBalance)}</p>
          {isAdmin && (
            <p className="text-muted-foreground mt-0.5 text-xs">
              {balances.length} anggota memiliki saldo aktif
            </p>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue={isAdmin ? 'balances' : 'deposits'}>
        <TabsList>
          {isAdmin && <TabsTrigger value="balances">Saldo ({balances.length})</TabsTrigger>}
          <TabsTrigger value="deposits">Riwayat Setoran ({deposits.length})</TabsTrigger>
          <TabsTrigger value="withdrawals">Pencairan ({withdrawals.length})</TabsTrigger>
        </TabsList>

        {isAdmin && (
          <TabsContent value="balances" className="mt-4">
            {balLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : balances.length === 0 ? (
              <EmptyState title="Belum ada saldo tabungan aktif" />
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Anggota</TableHead>
                      <TableHead className="text-right">Setoran</TableHead>
                      <TableHead>Terakhir</TableHead>
                      <TableHead className="text-right">Saldo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {balances.map((b) => (
                      <TableRow key={b.member_id}>
                        <TableCell className="font-medium">
                          {memberMap.get(b.member_id)?.full_name ?? '–'}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{b.deposit_count}×</TableCell>
                        <TableCell>{formatTanggal(b.last_deposit, 'd MMM yyyy')}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatRupiah(b.balance)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        )}

        <TabsContent value="deposits" className="mt-4">
          {depLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : deposits.length === 0 ? (
            <EmptyState title="Belum ada setoran tabungan" />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    {isAdmin && <TableHead>Anggota</TableHead>}
                    <TableHead>Catatan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                    {isAdmin && <TableHead className="w-10" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deposits.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatTanggal(d.date, 'd MMM yyyy')}
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="font-medium">
                          {memberMap.get(d.member_id)?.full_name ?? '–'}
                        </TableCell>
                      )}
                      <TableCell className="text-muted-foreground">{d.note ?? '–'}</TableCell>
                      <TableCell>
                        <Badge variant={d.withdrawal_id ? 'outline' : 'secondary'}>
                          {d.withdrawal_id ? 'Dicairkan' : 'Aktif'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(d.amount)}
                      </TableCell>
                      {isAdmin && (
                        <TableCell>
                          {!d.withdrawal_id && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              title="Hapus setoran"
                              onClick={async () => {
                                await deleteDeposit.mutateAsync(d.id)
                                toast.success('Setoran dihapus')
                              }}
                            >
                              <Trash2 className="text-destructive size-3.5" />
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="withdrawals" className="mt-4 space-y-3">
          {wdLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : withdrawals.length === 0 ? (
            <EmptyState title="Belum ada riwayat pencairan" />
          ) : (
            withdrawals.map((w) => {
              const total = w.savings_withdrawal_items.reduce((s, i) => s + i.amount, 0)
              return (
                <Card key={w.id}>
                  <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                    <div>
                      <CardTitle className="text-base">
                        {formatTanggal(w.date, 'd MMMM yyyy')}
                      </CardTitle>
                      {w.note && <p className="text-muted-foreground text-xs">{w.note}</p>}
                    </div>
                    <Badge variant="secondary" className="tabular-nums">
                      {formatRupiah(total)}
                    </Badge>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="divide-y rounded-md border text-sm">
                      {w.savings_withdrawal_items.map((item) => (
                        <div
                          key={item.member_id}
                          className="flex items-center justify-between px-3 py-2"
                        >
                          <span>
                            {isAdmin
                              ? (memberMap.get(item.member_id)?.full_name ?? '–')
                              : 'Pencairan Anda'}
                          </span>
                          <span className="font-medium tabular-nums">
                            {formatRupiah(item.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </TabsContent>
      </Tabs>

      {/* Deposit Dialog */}
      <Dialog open={depositOpen} onOpenChange={setDepositOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat Setoran Tabungan</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleDeposit} className="space-y-3">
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="dep-amt">Nominal (Rp)</Label>
                <Input
                  id="dep-amt"
                  type="number"
                  min={1}
                  step={1000}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dep-date">Tanggal</Label>
                <DatePicker
                  id="dep-date"
                  value={date}
                  onChange={setDate}
                  sheetTitle="Tanggal Setoran"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dep-note">Catatan (opsional)</Label>
              <Input id="dep-note" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDepositOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createDeposit.isPending}>
                {createDeposit.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Withdraw All Dialog */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="max-h-[85svh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cairkan Semua Tabungan</DialogTitle>
            <DialogDescription>
              Saldo semua anggota akan menjadi Rp 0 dan dicatat dalam riwayat pencairan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleWithdrawAll} className="space-y-3">
            <div className="max-h-48 divide-y overflow-y-auto rounded-md border text-sm">
              {balances.map((b) => (
                <div key={b.member_id} className="flex items-center justify-between px-3 py-2">
                  <span>{memberMap.get(b.member_id)?.full_name ?? '–'}</span>
                  <span className="font-medium tabular-nums">{formatRupiah(b.balance)}</span>
                </div>
              ))}
              <div className="bg-muted/50 flex items-center justify-between px-3 py-2 font-semibold">
                <span>Total Dicairkan</span>
                <span className="tabular-nums">{formatRupiah(totalBalance)}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wd-date">Tanggal Pencairan</Label>
              <DatePicker
                id="wd-date"
                value={wdDate}
                onChange={setWdDate}
                sheetTitle="Tanggal Pencairan"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wd-note">Keterangan (opsional)</Label>
              <Input
                id="wd-note"
                placeholder="Pencairan menjelang Lebaran 2026"
                value={wdNote}
                onChange={(e) => setWdNote(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setWithdrawOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="destructive" disabled={withdrawAll.isPending}>
                {withdrawAll.isPending ? 'Memproses...' : 'Konfirmasi Pencairan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

