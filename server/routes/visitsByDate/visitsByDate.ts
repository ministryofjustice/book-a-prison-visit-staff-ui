import { Router } from 'express'
import { body, matchedData, validationResult } from 'express-validator'
import { format, isFuture, isToday, isValid, parse } from 'date-fns'
import { getParsedDateFromQueryString } from '../../utils/utils'
import {
  getDateTabs,
  getSelectedOrDefaultSessionSchedule,
  getSessionsSideNav,
  type SessionSideNav,
} from '../../utils/dateAndSessionNavUtils'
import type { Services } from '../../services'
import { getFlashFormValues } from '../visitorUtils'
import { Visit, VisitPreview, VisitRestriction } from '../../data/orchestrationApiTypes'
import { DateFormats } from '../../constants/dateFormats'
import { MOJ_DATE_PICKER_DATE } from '../validationChecks'

export default function routes({
  auditService,
  blockDatesOrSessionsService,
  visitNotificationsService,
  visitService,
  visitSessionsService,
}: Services): Router {
  const router = Router()

  router.get('/', async (req, res) => {
    const { prisonId } = res.locals.selectedEstablishment
    const { username } = res.locals.user

    const { sessionReference = '', selectedDate = '', firstTabDate = '' } = req.query

    const selectedSessionReference = sessionReference.toString()
    const selectedDateString = getParsedDateFromQueryString(selectedDate.toString())
    const firstTabDateString = getParsedDateFromQueryString(firstTabDate.toString())

    // get selected day's session schedules and any 'unknown' visits (migrated data with no session template)
    const [sessionSchedulesForDay, unknownVisits] = await Promise.all([
      visitSessionsService.getSessionSchedule({ prisonId, date: selectedDateString, includeExcludedSessions: false }),
      visitService.getVisitsWithoutSessionTemplate({ prisonId, sessionDate: selectedDateString }),
    ])

    // identify if a session schedule has been selected or can be defaulted
    const sessionSchedule = getSelectedOrDefaultSessionSchedule({
      sessionSchedule: sessionSchedulesForDay,
      sessionReference: selectedSessionReference,
      unknownVisits,
    })

    // side nav comprises sessions in schedule and those derived from 'unknown' visits
    const sessionsSideNav = getSessionsSideNav({
      sessionSchedule: sessionSchedulesForDay,
      unknownVisits,
      selectedDate: selectedDateString,
      firstTabDate: firstTabDateString,
      selectedReference: sessionSchedule?.sessionTemplateReference || selectedSessionReference,
      path: '/visits',
    })
    const selectedTimeSlotLabel = getSelectedTimeSlotLabel(sessionsSideNav)

    // data structure for any possible set of visits
    const visits: Record<VisitRestriction, { numVisitors: number; visits: VisitPreview[] }> = {
      CLOSED: { numVisitors: 0, visits: [] },
      OPEN: { numVisitors: 0, visits: [] },
      UNKNOWN: { numVisitors: 0, visits: [] },
    }

    // fetch visits if a known session is selected and split into open/closed
    if (sessionSchedule) {
      const allowedSubStatuses: Partial<Visit['visitSubStatus']>[] = ['APPROVED', 'AUTO_APPROVED', 'REQUESTED']
      const openAndClosedVisits = (
        await visitService.getVisitsBySessionTemplate({
          prisonId,
          reference: sessionSchedule.sessionTemplateReference,
          sessionDate: selectedDateString,
        })
      ).filter(visit => allowedSubStatuses.includes(visit.visitSubStatus))

      openAndClosedVisits.forEach(visit => {
        visits[visit.visitRestriction].visits.push(visit)
        visits[visit.visitRestriction].numVisitors += visit.visitorCount
      })
    }

    // if there are unknown visits, filter these by the selected time slot reference
    const selectedTimeSlotRef = sessionsSideNav.get('All visits')?.find(s => s.active)?.reference
    if (selectedTimeSlotRef) {
      unknownVisits.forEach(visit => {
        if (`${visit.visitTimeSlot.startTime}-${visit.visitTimeSlot.endTime}` === selectedTimeSlotRef) {
          visits.UNKNOWN.visits.push(visit)
          visits.UNKNOWN.numVisitors += visit.visitorCount
        }
      })
    }

    // if no visits, check if this is an exclude date - and if so are there any notifications
    const areNoVisits = !Object.keys(visits).some((visitType: keyof typeof visits) => visits[visitType].visits.length)
    const isAnExcludeDate =
      areNoVisits && (await blockDatesOrSessionsService.isBlockedDate(prisonId, selectedDateString))
    const isAnExcludeDateWithVisitNotifications =
      isAnExcludeDate && (await visitNotificationsService.dateHasNotifications(prisonId, selectedDateString))

    const queryParamsForBackLink = new URLSearchParams({
      query: new URLSearchParams({
        sessionReference: sessionSchedule?.sessionTemplateReference || selectedTimeSlotRef || 'NONE',
        selectedDate: selectedDateString,
        firstTabDate: firstTabDateString,
      }).toString(),
      from: 'visits',
    }).toString()

    const showPrintPassesButton = !isAnExcludeDate && (isToday(selectedDateString) || isFuture(selectedDateString))

    await auditService.viewedVisits({
      viewDate: selectedDateString,
      prisonId,
      username,
      operationId: res.locals.appInsightsOperationId,
    })

    return res.render('pages/visitsByDate/visitsByDate', {
      errors: req.flash('errors'),
      messages: req.flash('messages'),
      formValues: getFlashFormValues(req),
      dateTabs: getDateTabs({
        selectedDate: selectedDateString,
        firstTabDate: firstTabDateString,
        numberOfTabs: 3,
        path: '/visits',
      }),
      selectedDateString,
      sessionSchedule,
      sessionsSideNav,
      selectedTimeSlotLabel,
      queryParamsForBackLink,
      showPrintPassesButton,
      visits,
      isAnExcludeDate,
      isAnExcludeDateWithVisitNotifications,
    })
  })

  router.post('/', async (req, res) => {
    await body('date', 'Enter a valid date')
      .trim()
      .matches(MOJ_DATE_PICKER_DATE)
      .bail()
      .custom(value => {
        return isValid(parse(value, 'd/M/yyyy', new Date()))
      })
      .run(req)

    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      req.flash('errors', errors.array() as [])
      req.flash('formValues', req.body)
      return res.redirect('/visits')
    }

    const date = matchedData<{ date: string }>(req)
    const selectedDateString = format(parse(date.date, 'd/M/yyyy', new Date()), DateFormats.API_DATE)

    const queryParams = new URLSearchParams({
      selectedDate: selectedDateString,
      firstTabDate: selectedDateString,
    }).toString()

    return res.redirect(`/visits?${queryParams}`)
  })

  return router
}

// Get label of selected ('active') time slot
function getSelectedTimeSlotLabel(sessionsSideNav: SessionSideNav): string {
  return (
    sessionsSideNav
      .values()
      .find(sideNavItems => sideNavItems.find(item => item.active))
      ?.find(item => item.active)?.times ?? ''
  )
}
