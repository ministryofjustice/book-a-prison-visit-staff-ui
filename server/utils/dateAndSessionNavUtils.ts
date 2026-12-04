import { format, parse, add } from 'date-fns'
import { getParsedDateFromQueryString, formatStartToEndTime } from './utils'
import { SessionSchedule, VisitPreview } from '../data/orchestrationApiTypes'

export type SessionSideNavItem = {
  reference: string
  times: string
  href: string
  active: boolean
}

export type SessionSideNav = Map<string, SessionSideNavItem[]>

export const getDateTabs = ({
  selectedDate,
  firstTabDate,
  numberOfTabs,
  defaultDate = new Date(),
  path,
}: {
  selectedDate: string
  firstTabDate: string
  numberOfTabs: number
  defaultDate?: Date
  path: string
}): {
  text: string
  href: string
  active: boolean
}[] => {
  const validFirstTabDate = getParsedDateFromQueryString(firstTabDate, defaultDate)
  const firstTabDateObject = parse(validFirstTabDate, 'yyyy-MM-dd', defaultDate)
  const tabs = []

  for (let tab = 0; tab < numberOfTabs; tab += 1) {
    const dateToUse = add(firstTabDateObject, { days: tab })
    const dateCheck = format(dateToUse, 'yyyy-MM-dd')
    const queryParams = new URLSearchParams({
      selectedDate: dateCheck,
      firstTabDate: validFirstTabDate,
    }).toString()
    const item = {
      text: format(dateToUse, 'EEEE d MMMM yyyy'),
      href: `${path}?${queryParams}`,
      active: dateCheck === selectedDate,
    }

    tabs.push(item)
  }

  return tabs
}

export const getSelectedOrDefaultSessionSchedule = ({
  sessionSchedule,
  sessionReference,
  unknownVisits,
}: {
  sessionSchedule: SessionSchedule[]
  sessionReference: string
  unknownVisits: VisitPreview[]
}): SessionSchedule | null => {
  const isValidUnknownVisitTimeSlot = unknownVisits.some(
    visit => `${visit.visitTimeSlot.startTime}-${visit.visitTimeSlot.endTime}` === sessionReference,
  )

  if (!sessionSchedule.length || isValidUnknownVisitTimeSlot) {
    return null
  }

  const selectedSessionSchedule = sessionSchedule.find(session => session.sessionTemplateReference === sessionReference)

  return selectedSessionSchedule ?? sessionSchedule[0]
}

export const getSessionsSideNav = ({
  sessionSchedule,
  unknownVisits,
  selectedDate,
  firstTabDate,
  selectedReference,
  path,
}: {
  sessionSchedule: SessionSchedule[]
  unknownVisits: VisitPreview[]
  selectedDate: string
  firstTabDate: string
  selectedReference: string
  path: string
}): SessionSideNav => {
  let sessionsSideNav: SessionSideNav = new Map()

  sessionSchedule.forEach(session => {
    if (!sessionsSideNav.has(session.visitRoom)) {
      sessionsSideNav.set(session.visitRoom, [])
    }
    const sideNavForRoom = sessionsSideNav.get(session.visitRoom)

    const times = formatStartToEndTime(session.sessionTimeSlot.startTime, session.sessionTimeSlot.endTime)

    const queryParams = new URLSearchParams({
      sessionReference: session.sessionTemplateReference,
      selectedDate,
      firstTabDate,
    }).toString()

    sideNavForRoom.push({
      times,
      reference: session.sessionTemplateReference,
      href: `${path}?${queryParams}`,
      active: selectedReference === session.sessionTemplateReference,
    })
  })

  // sort alphabetically by room name heading
  sessionsSideNav = new Map([...sessionsSideNav].sort((a, b) => a[0].localeCompare(b[0])))

  if (!unknownVisits.length) {
    return sessionsSideNav
  }

  // build sorted nav item(s) from de-duped times in unknown visit(s)
  const unknownVisitsNavItems: SessionSideNavItem[] = []

  unknownVisits.forEach(visit => {
    const timeSlotReference = `${visit.visitTimeSlot.startTime}-${visit.visitTimeSlot.endTime}`
    const slotRefExists = unknownVisitsNavItems.some(slot => slot.reference === timeSlotReference)

    if (!slotRefExists) {
      const queryParams = new URLSearchParams({
        sessionReference: timeSlotReference,
        selectedDate,
        firstTabDate,
      }).toString()

      unknownVisitsNavItems.push({
        reference: timeSlotReference,
        times: formatStartToEndTime(visit.visitTimeSlot.startTime, visit.visitTimeSlot.endTime),
        href: `${path}?${queryParams}`,
        active: selectedReference === timeSlotReference,
      })
    }
  })

  unknownVisitsNavItems.sort((a, b) => a.reference.localeCompare(b.reference))

  // default first unknown session to selected if no open/closed
  const unknownOnly = sessionsSideNav.size === 0
  const isASelectedUnknownSession = unknownVisitsNavItems.some(u => u.active)
  if (unknownOnly && !isASelectedUnknownSession) {
    unknownVisitsNavItems[0].active = true
  }

  sessionsSideNav.set('All visits', unknownVisitsNavItems)

  return sessionsSideNav
}
