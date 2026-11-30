import { useMemo } from 'react'
import { Link } from 'react-router'
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  ChevronRight,
  MapPin,
  PiggyBank,
  Wallet,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/AuthProvider'
import { useDuesBills, useDuesPayments } from '@/hooks/useDues'
import { useEvents } from '@/hooks/useEvents'
import { useMeetings } from '@/hooks/useMeetings'
import { useSavingsBalances } from '@/hooks/useSavings'
import { formatRupiah, formatTanggal } from '@/lib/format'
import { periodKey, periodLabel, todayWIB } from '@/lib/period'

export function DashboardPage() {
  const { member, isAdmin } = useAuth()
  const { data: events = [], isLoading: evLoading } = useEvents()
  const { data: meetings = [], isLoading: mtLoading } = useMeetings()
  const { data: bills = [], isLoading: billLoading } = useDuesBills()
  const { data: payments = [], isLoading: payLoading } = useDuesPayments()
  const { data: balances = [], isLoading: balLoading } = useSavingsBalances()

  const today = todayWIB()
  const thisMonth = periodKey(today, 'bulanan')

  const upcomingEvents = useMemo(
    () => events.filter((e) => e.date >= today).slice(0, 5),
    [events, today],
  )
  const lastMeeting = meetings[0] ?? null

  const collectedThisMonth = useMemo(
    () =>
      payments
        .filter((p) => p.paid_at.startsWith(thisMonth))
        .reduce((s, p) => s + Number(p.amount), 0),
    [payments, thisMonth],
  )

  const totalOutstanding = useMemo(
    () => bills.reduce((s, b) => s + Number(b.amount_due), 0),
    [bills],
  )

  const totalSavings = useMemo(
    () => balances.reduce((s, b) => s + Number(b.balance), 0),
    [balances],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${member?.full_name ?? ''}`}
        description={formatTanggal(today, 'EEEE, d MMMM yyyy')}
      />

      {/* Financial summary cards */}
      <div className={isAdmin ? 'grid gap-3 sm:grid-cols-3' : 'grid gap-3 sm:grid-cols-2'}>
        {isAdmin && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-muted-foreground text-xs font-medium">
                Iuran Masuk ({periodLabel(thisMonth)})
              </CardTitle>
              <Wallet className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent>
              {payLoading ? (
                <Skeleton className="h-7 w-28" />
              ) : (
                <p className="text-xl font-bold tabular-nums">{formatRupiah(collectedThisMonth)}</p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              {isAdmin ? 'Total Tunggakan' : 'Tunggakan Anda'}
            </CardTitle>
            <AlertCircle className="text-muted-foreground size-4" />
          </CardHeader>
          <CardContent>
            {billLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p
                className={
                  totalOutstanding > 0
                    ? 'text-destructive text-xl font-bold tabular-nums'
                    : 'text-xl font-bold tabular-nums'
                }
              >
                {formatRupiah(totalOutstanding)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              {isAdmin ? 'Total Tabungan' : 'Saldo Tabungan Anda'}
            </CardTitle>
            <PiggyBank className="text-muted-foreground size-4" />
          </CardHeader>
          <CardContent>
            {balLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              <p className="text-xl font-bold tabular-nums">{formatRupiah(totalSavings)}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming events & Last meeting */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="size-4" />
              Acara Mendatang
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/acara">Semua</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {evLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : upcomingEvents.length === 0 ? (
              <p className="text-muted-foreground text-sm">Belum ada acara mendatang.</p>
            ) : (
              <ul className="divide-y">
                {upcomingEvents.map((ev) => (
                  <li key={ev.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium">{ev.title}</p>
                    <p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
                      <span>{formatTanggal(ev.date, 'EEEE, d MMM yyyy')}</span>
                      {ev.location && (
                        <span className="inline-flex items-center gap-0.5">
                          · <MapPin className="size-3" /> {ev.location}
                        </span>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="size-4" />
              Pertemuan Terakhir
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/pertemuan">Semua</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {mtLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : !lastMeeting ? (
              <p className="text-muted-foreground text-sm">Belum ada pertemuan tercatat.</p>
            ) : (
              <Link
                to={`/pertemuan/${lastMeeting.id}`}
                className="hover:bg-accent/50 flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">
                    {formatTanggal(lastMeeting.date, 'EEEE, d MMMM yyyy')}
                  </p>
                  {lastMeeting.location && (
                    <p className="text-muted-foreground flex items-center gap-1 text-xs">
                      <MapPin className="size-3.5" />
                      {lastMeeting.location}
                    </p>
                  )}
                  {lastMeeting.agenda && (
                    <p className="text-muted-foreground line-clamp-2 text-sm">
                      {lastMeeting.agenda}
                    </p>
                  )}
                </div>
                <ChevronRight className="text-muted-foreground size-4 shrink-0" />
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

