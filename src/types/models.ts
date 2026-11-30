export type Position = 'ketua' | 'sekretaris' | 'bendahara' | 'anggota'
export type Role = 'super_admin' | 'admin' | 'anggota'
export type Gender = 'L' | 'P'
export type PeriodType = 'bulanan' | 'tahunan' | 'sekali' | 'sukarela'

export const POSITION_LABEL: Record<Position, string> = {
  ketua: 'Ketua',
  sekretaris: 'Sekretaris',
  bendahara: 'Bendahara',
  anggota: 'Anggota',
}

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  anggota: 'Anggota',
}

export const GENDER_LABEL: Record<Gender, string> = {
  L: 'Laki-laki',
  P: 'Perempuan',
}

export const PERIOD_TYPE_LABEL: Record<PeriodType, string> = {
  bulanan: 'Bulanan',
  tahunan: 'Tahunan',
  sekali: 'Sekali',
  sukarela: 'Sukarela',
}

export interface Member {
  id: string
  auth_user_id: string | null
  username: string
  full_name: string
  phone: string | null
  gender: Gender | null
  position: Position
  role: Role
  is_active: boolean
  inactive_at: string | null
  created_at: string
}

export interface Meeting {
  id: string
  date: string
  location: string | null
  agenda: string | null
  minutes_html: string | null
  created_at: string
}

export interface Attendance {
  meeting_id: string
  member_id: string
  present: boolean
}

export interface MeetingGuest {
  id: string
  meeting_id: string
  name: string
}

export interface MeetingNote {
  id: string
  meeting_id: string
  content: string
  sort_order: number
}

export interface EventItem {
  id: string
  title: string
  date: string
  location: string | null
  description: string | null
  meeting_id: string | null
  created_at: string
}

export interface DuesCategory {
  id: string
  name: string
  period_type: PeriodType
  amount: number | null
  start_date: string
  is_active: boolean
  created_at: string
}

export interface DuesParticipant {
  category_id: string
  member_id: string
  start_date: string
}

export interface DuesPayment {
  id: string
  category_id: string
  member_id: string
  period_key: string
  amount: number
  paid_at: string
  note: string | null
  recorded_by: string | null
  created_at: string
}

export interface DuesBill {
  category_id: string
  category_name: string
  period_type: PeriodType
  member_id: string
  period_key: string
  period_start: string
  amount_billed: number
  paid: boolean
  amount_paid: number | null
  paid_at: string | null
  amount_due: number
}

export interface SavingsDeposit {
  id: string
  member_id: string
  amount: number
  date: string
  note: string | null
  recorded_by: string | null
  withdrawal_id: string | null
  created_at: string
}

export interface SavingsWithdrawal {
  id: string
  date: string
  note: string | null
  recorded_by: string | null
  created_at: string
}

export interface SavingsWithdrawalItem {
  withdrawal_id: string
  member_id: string
  amount: number
}

export interface SavingsBalance {
  member_id: string
  balance: number
  deposit_count: number
  last_deposit: string
}

export interface AttendanceRecapRow {
  member_id: string
  full_name: string
  is_active: boolean
  present: number
  total: number
  percentage: number | null
}

export interface Settings {
  id: number
  org_name: string
}

