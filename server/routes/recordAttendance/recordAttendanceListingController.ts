import { clamp, format, isFuture, isValid, min, parse, parseISO, startOfToday, subDays } from 'date-fns'
import { RequestHandler } from 'express'
import { body, matchedData, query, ValidationChain, validationResult } from 'express-validator'
import {
  getDateTabs,
  getSelectedOrDefaultSessionSchedule,
  getSessionsSideNav,
} from '../../utils/dateAndSessionNavUtils'
import { DateFormats } from '../../constants/dateFormats'
import { MOJ_DATE_PICKER_DATE } from '../validationChecks'
import { VisitService, VisitSessionsService } from '../../services'

type RecordAttendanceQuery = {
  sessionReference?: string
  selectedDate?: string
  firstTabDate?: string
}

export default class RecordAttendanceListingController {
  public constructor(
    private readonly visitService: VisitService,
    private readonly visitSessionsService: VisitSessionsService,
  ) {}

  private readonly NUM_DAY_TABS = 3

  private readonly PATH = '/record-attendance'

  public view(): RequestHandler {
    return async (req, res) => {
      const { prisonId } = res.locals.selectedEstablishment

      const queryData = matchedData<RecordAttendanceQuery>(req)
      const { selectedDate, firstTabDate } = this.getDatesFromQuery(queryData)

      // Date sub-navigation tabs
      const dateTabs = getDateTabs({
        selectedDate,
        firstTabDate,
        numberOfTabs: this.NUM_DAY_TABS,
        path: this.PATH,
      })

      // Session based left-hand navigation
      // get selected day's session schedules and any 'unknown' visits (migrated data with no session template)
      const [sessionSchedulesForDay, unknownVisits] = await Promise.all([
        this.visitSessionsService.getSessionSchedule({ prisonId, date: selectedDate, includeExcludedSessions: false }),
        this.visitService.getVisitsWithoutSessionTemplate({ prisonId, sessionDate: selectedDate }),
      ])
      // identify if a session schedule has been selected or can be defaulted
      const sessionReference = queryData?.sessionReference ?? ''
      const sessionSchedule = getSelectedOrDefaultSessionSchedule({
        sessionSchedule: sessionSchedulesForDay,
        sessionReference,
        unknownVisits,
      })
      // side nav comprises sessions in schedule and those derived from 'unknown' visits
      const sessionsSideNav = getSessionsSideNav({
        sessionSchedule: sessionSchedulesForDay,
        unknownVisits,
        selectedDate,
        firstTabDate,
        selectedReference: sessionSchedule?.sessionTemplateReference || sessionReference,
        path: this.PATH,
      })

      const today = new Date()

      return res.render('pages/recordAttendance/recordAttendanceListing', {
        errors: req.flash('errors'),
        formValues: req.flash('formValues')?.[0],
        messages: req.flash('messages'),

        // date sub-nav and sessions side navigation
        dateTabs,
        maxDate: format(today, 'dd/MM/yyyy'),
        sessionsSideNav,

        selectedDate,
      })
    }
  }

  public submit(): RequestHandler {
    return async (req, res) => {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        req.flash('errors', errors.array())
        req.flash('formValues', req.body)

        const queryString = new URLSearchParams({
          ...(typeof req.query.sessionReference === 'string' && { sessionReference: req.query.sessionReference }),
          ...(typeof req.query.selectedDate === 'string' && { selectedDate: req.query.selectedDate }),
          ...(typeof req.query.firstTabDate === 'string' && { firstTabDate: req.query.firstTabDate }),
        }).toString()

        return res.redirect(queryString ? `${this.PATH}?${queryString}` : this.PATH)
      }

      const { date } = matchedData<{ date: string }>(req)
      const dateObj = parse(date, 'd/M/yyyy', new Date()) // MoJ Date picker format
      const selectedDate = format(dateObj, DateFormats.API_DATE)

      return res.redirect(`${this.PATH}?selectedDate=${selectedDate}`)
    }
  }

  public validateView(): ValidationChain[] {
    return [
      // Session reference (either a session template reference or time-based string for migrated data)
      query('sessionReference')
        .optional()
        .isString()
        .isLength({ min: 10, max: 20 })
        .matches(/^[\w-\\.\\:]+$/),

      // Date query params are optional; if provided check they are valid dates
      query(['selectedDate', 'firstTabDate']).optional().isString().isDate({ format: 'YYYY-MM-DD', strictMode: true }),
    ]
  }

  public validateSubmit(): ValidationChain[] {
    return [
      body('date')
        .trim()
        .matches(MOJ_DATE_PICKER_DATE)
        .withMessage('Enter a valid date')
        .bail()
        .custom(value => {
          const date = parse(value, 'd/M/yyyy', new Date())
          if (!isValid(date)) {
            throw new Error('Enter a valid date')
          }

          if (isFuture(date)) {
            throw new Error('The date cannot be in the future')
          }
          return true
        }),
    ]
  }

  private getDatesFromQuery(queryData: RecordAttendanceQuery): { selectedDate: string; firstTabDate: string } {
    // Get selectedDate (if not set or in the future, use today as the default)
    const selectedDate =
      !queryData.selectedDate || isFuture(parseISO(queryData.selectedDate))
        ? format(new Date(), DateFormats.API_DATE)
        : queryData.selectedDate

    // First tab date (default: earliest date that still shows selectedDate)
    // clamped so that the tabs always include selectedDate and never extend beyond today
    const selectedDateObj = parseISO(selectedDate)
    const earliest = subDays(selectedDateObj, this.NUM_DAY_TABS - 1)
    const latest = min([selectedDateObj, subDays(startOfToday(), this.NUM_DAY_TABS - 1)])

    const firstTabDate = queryData.firstTabDate
      ? clamp(parseISO(queryData.firstTabDate), { start: earliest, end: latest })
      : earliest

    return {
      selectedDate,
      firstTabDate: format(firstTabDate, DateFormats.API_DATE),
    }
  }
}
