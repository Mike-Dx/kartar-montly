import { useState, type ComponentType } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { useTheme } from 'next-themes'
import {
  Calendar,
  CalendarClock,
  ChevronsUpDown,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Settings,
  Sun,
  Users,
  Wallet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/AuthProvider'
import { useSettings } from '@/hooks/useSettings'
import { POSITION_LABEL } from '@/types/models'

interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  adminOnly?: boolean
  end?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pertemuan', label: 'Pertemuan', icon: CalendarClock },
  { to: '/acara', label: 'Acara', icon: Calendar },
  { to: '/iuran', label: 'Iuran', icon: Wallet },
  { to: '/tabungan', label: 'Tabungan', icon: PiggyBank },
  { to: '/anggota', label: 'Anggota', icon: Users, adminOnly: true },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings, adminOnly: true },
]

const MOBILE_PRIMARY = ['/', '/pertemuan', '/iuran', '/tabungan']

export function AppShell() {
  const { member, isAdmin, signOut } = useAuth()
  const { data: settings } = useSettings()
  const { resolvedTheme, setTheme } = useTheme()
  const navigate = useNavigate()
  const [moreOpen, setMoreOpen] = useState(false)

  const orgName = settings?.org_name ?? 'Karang Taruna'
  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin)
  const mobilePrimary = visibleNav.filter((item) => MOBILE_PRIMARY.includes(item.to))
  const mobileExtra = visibleNav.filter((item) => !MOBILE_PRIMARY.includes(item.to))

  const handleSignOut = async () => {
    setMoreOpen(false)
    await signOut()
    navigate('/login', { replace: true })
  }

  const toggleTheme = () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')

  return (
    <div className="bg-background flex min-h-svh flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border hidden w-60 shrink-0 flex-col border-r md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b px-4">
          <div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
            <Users className="size-4" />
          </div>
          <span className="truncate font-semibold">{orgName}</span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                )
              }
            >
              <item.icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="hover:bg-sidebar-accent/60 data-[state=open]:bg-sidebar-accent flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{member?.full_name}</p>
                  <p className="text-muted-foreground truncate text-xs">@{member?.username}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {member && (
                    <Badge variant="secondary" className="shrink-0">
                      {POSITION_LABEL[member.position]}
                    </Badge>
                  )}
                  <ChevronsUpDown className="text-muted-foreground size-3.5 shrink-0" />
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" sideOffset={8}>
              <DropdownMenuItem onClick={() => navigate('/ganti-password')}>
                <KeyRound />
                Ganti Password
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleTheme}>
                {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
                {resolvedTheme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
                <LogOut />
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="bg-background/95 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 backdrop-blur md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <div className="bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-md">
              <Users className="size-3.5" />
            </div>
            <span className="truncate font-semibold">{orgName}</span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Ubah tema" onClick={toggleTheme}>
              {resolvedTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="max-w-[140px] truncate">
                  {member?.full_name.split(' ')[0]}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-medium">{member?.full_name}</p>
                  <p className="text-muted-foreground text-xs">
                    {member ? POSITION_LABEL[member.position] : ''}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/ganti-password')}>
                  <KeyRound className="mr-2 size-4" />
                  Ganti Password
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  <LogOut className="mr-2 size-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-24 md:px-6 md:py-6">
          <Outlet />
        </main>

        {/* Mobile Bottom Nav */}
        <nav className="bg-background/95 supports-[backdrop-filter]:bg-background/80 fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t backdrop-blur md:hidden">
          {mobilePrimary.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground',
                )
              }
            >
              <item.icon className="size-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="text-muted-foreground flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium"
              >
                <Menu className="size-5" />
                <span>Lainnya</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl">
              <SheetHeader>
                <SheetTitle>Menu Lainnya</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-1">
                {mobileExtra.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                        isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60',
                      )
                    }
                  >
                    <item.icon className="size-4" />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
                <Separator className="my-2" />
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false)
                    navigate('/ganti-password')
                  }}
                  className="hover:bg-accent/60 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium"
                >
                  <KeyRound className="size-4" />
                  <span>Ganti Password</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-destructive hover:bg-destructive/10 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium"
                >
                  <LogOut className="size-4" />
                  <span>Keluar</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </nav>
      </div>
    </div>
  )
}

