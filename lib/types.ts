export type Role = 'aide' | 'lpn' | 'rn'
export type Requirement = 'aide' | 'nurse' | 'rn'
export type VisitType = 'intake' | 'followup' | 'weekly'
export type VisitStatus =
  | 'open' | 'offered' | 'filled' | 'arrived' | 'pending' | 'completed'
  | 'needs_manager' | 'late' | 'disputed' | 'missed' | 'cancelled'
export type Point = { lat: number; lng: number }
