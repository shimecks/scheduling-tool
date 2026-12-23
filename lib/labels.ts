import type { Requirement, Role, VisitStatus, VisitType } from './types.ts'

export const ROLE: Record<Role, string> = {
  aide: 'Aide',
  lpn: 'Practical nurse',
  rn: 'Registered nurse',
}

export const REQUIRES: Record<Requirement, string> = {
  aide: 'Aide or nurse',
  nurse: 'Any nurse',
  rn: 'Registered nurse',
}

export const NEEDS: Record<Requirement, string> = {
  aide: 'Needs aide',
  nurse: 'Needs nurse',
  rn: 'Needs RN',
}

export const VISIT_TYPE: Record<VisitType, string> = {
  intake: 'Intake',
  followup: '60-day follow-up',
  weekly: 'Weekly visit',
}

export const STATUS: Record<VisitStatus, string> = {
  open: 'Needs a caregiver',
  offered: 'Waiting for replies',
  filled: 'Covered',
  arrived: 'In progress',
  pending: 'Pending for 36 hours',
  completed: 'Completed',
  needs_manager: 'Needs a caregiver',
  late: 'Late arrival',
  disputed: 'Disputed',
  missed: 'Missed',
  cancelled: 'Cancelled by patient',
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
