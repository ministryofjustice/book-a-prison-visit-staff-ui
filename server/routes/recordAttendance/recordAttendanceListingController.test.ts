import type { Express } from 'express'
import request from 'supertest'
import * as cheerio from 'cheerio'
import { FieldValidationError } from 'express-validator'
import { appWithAllRoutes, FlashData, flashProvider } from '../testutils/appSetup'
import TestData from '../testutils/testData'
import { setFeature } from '../../data/testutils/mockFeature'
import { createMockVisitService, createMockVisitSessionsService } from '../../services/testutils/mocks'

let app: Express
let flashData: FlashData

const visitService = createMockVisitService()
const visitSessionsService = createMockVisitSessionsService()

const url = '/record-attendance'
const fakeDateTime = new Date('2026-12-01T09:00')

beforeEach(() => {
  setFeature('recordAttendance', true)
  jest.useFakeTimers({ advanceTimers: true, now: fakeDateTime })
})

afterEach(() => {
  jest.resetAllMocks()
  jest.useRealTimers()
})

describe('Feature flag FEATURE_RECORD_ATTENDANCE', () => {
  it('should return a 404 if the feature is not enabled (GET)', () => {
    setFeature('recordAttendance', false)
    app = appWithAllRoutes({ services: { visitService, visitSessionsService } })

    return request(app).get(url).expect(404)
  })

  it('should return a 404 if the feature is not enabled (POST)', () => {
    setFeature('recordAttendance', false)
    app = appWithAllRoutes({ services: { visitService, visitSessionsService } })

    return request(app).post(url).expect(404)
  })
})

describe('RecordAttendanceListingController - record visit attendance', () => {
  describe(`GET ${url}`, () => {
    const sessionSchedule = [TestData.sessionSchedule({ capacity: { open: 20, closed: 5 } })]
    const visits = [TestData.visitPreview()]

    beforeEach(() => {
      flashData = {}
      flashProvider.mockImplementation((key: keyof FlashData) => flashData[key])

      visitSessionsService.getSessionSchedule.mockResolvedValue(sessionSchedule)
      visitService.getVisitsBySessionTemplate.mockResolvedValue(visits)
      visitService.getVisitsWithoutSessionTemplate.mockResolvedValue([])

      app = appWithAllRoutes({ services: { visitService, visitSessionsService } })
    })

    it('should render the record attendance listing page', () => {
      return request(app)
        .get(url)
        .expect('Content-Type', /html/)
        .expect(res => {
          const $ = cheerio.load(res.text)
          expect($('.govuk-breadcrumbs li').length).toBe(2)
          expect($('.moj-alert').length).toBe(0)
          expect($('h1').text()).toBe('Record attendance')

          // Date sub-nav tabs (no query params so rightmost tab is today)
          // Tab 1
          expect($('.moj-sub-navigation__link').length).toBe(3)
          expect($('.moj-sub-navigation__link').eq(0).text()).toBe('Sunday 29 November 2026')
          expect($('.moj-sub-navigation__link').eq(0).attr('href')).toBe(
            `${url}?selectedDate=2026-11-29&firstTabDate=2026-11-29`,
          )
          expect($('.moj-sub-navigation__link').eq(0).attr('aria-current')).toBeUndefined()
          // Tab 2
          expect($('.moj-sub-navigation__link').eq(1).text()).toBe('Monday 30 November 2026')
          expect($('.moj-sub-navigation__link').eq(1).attr('href')).toBe(
            `${url}?selectedDate=2026-11-30&firstTabDate=2026-11-29`,
          )
          expect($('.moj-sub-navigation__link').eq(1).attr('aria-current')).toBeUndefined()
          // Tab 3 (today)
          expect($('.moj-sub-navigation__link').eq(2).text()).toBe('Tuesday 1 December 2026')
          expect($('.moj-sub-navigation__link').eq(2).attr('href')).toBe(
            `${url}?selectedDate=2026-12-01&firstTabDate=2026-11-29`,
          )
          expect($('.moj-sub-navigation__link').eq(2).attr('aria-current')).toBe('page') // i.e. selected tab

          // Date picker with max date (today)
          expect($('.moj-datepicker').attr('data-max-date')).toBe('01/12/2026')

          // Sessions side-nav
          expect($('.moj-side-navigation h4').eq(0).text()).toBe('Visits hall')
          expect($('.moj-side-navigation ul').eq(0).find('a').text()).toBe('1:45pm to 3:45pm - Visits hall')
          expect($('.moj-side-navigation ul').eq(0).find('a').first().attr('href')).toBe(
            `${url}?sessionReference=-afe.dcc.0f&selectedDate=2026-12-01&firstTabDate=2026-11-29`,
          )
          expect($('.moj-side-navigation__item--active a').attr('href')).toBe(
            `${url}?sessionReference=-afe.dcc.0f&selectedDate=2026-12-01&firstTabDate=2026-11-29`,
          )

          // TODO flesh out test visit listing implemented
          expect($('h2').text()).toBe('Tuesday 1 December 2026')
        })
    })

    // TODO test visits without session template when listing implemented
    // TODO test visits with & without session template when listing implemented
    // TODO test handling of blocked dates and sessions when implemented

    it('should show messages set in flash', () => {
      const message = TestData.mojAlert()
      flashData.messages = [message]

      return request(app)
        .get(url)
        .expect('Content-Type', /html/)
        .expect(res => {
          const $ = cheerio.load(res.text)
          expect($('.moj-alert').text()).toContain(message.title)
          expect($('.moj-alert').text()).toContain(message.text)
          expect($('h1').text()).toBe('Record attendance')
        })
    })

    it('should render validation errors and pre-populate with formValues', () => {
      const validationError: FieldValidationError = {
        type: 'field',
        location: 'body',
        path: 'date',
        value: 'invalid-value',
        msg: 'validation message',
      }
      const formValues = { date: 'invalid-value' }
      flashData = { errors: [validationError], formValues: [formValues] }

      return request(app)
        .get(url)
        .expect('Content-Type', /html/)
        .expect(res => {
          const $ = cheerio.load(res.text)
          expect($('h1').text()).toBe('Record attendance')

          expect($('.govuk-error-summary a[href="#date-error"]').text()).toBe(validationError.msg)
          expect($('#date-error').text()).toContain(validationError.msg)
          expect($('input[name=date]').val()).toBe('invalid-value')
        })
    })

    describe('Date tabs sub-navigation', () => {
      it.each([
        {
          scenario: 'defaults the first tab to two days before a selected date',
          query: { selectedDate: '2026-11-20' },
          dates: ['2026-11-18', '2026-11-19', '2026-11-20'],
          selectedTab: 2,
        },
        {
          scenario: 'preserves a first tab date that includes the selected date',
          query: { selectedDate: '2026-11-20', firstTabDate: '2026-11-19' },
          dates: ['2026-11-19', '2026-11-20', '2026-11-21'],
          selectedTab: 1,
        },
        {
          scenario: 'clamps an earlier first tab date to include the selected date',
          query: { selectedDate: '2026-11-20', firstTabDate: '2026-11-10' },
          dates: ['2026-11-18', '2026-11-19', '2026-11-20'],
          selectedTab: 2,
        },
        {
          scenario: 'clamps a later first tab date to include the selected date',
          query: { selectedDate: '2026-11-20', firstTabDate: '2026-11-25' },
          dates: ['2026-11-20', '2026-11-21', '2026-11-22'],
          selectedTab: 0,
        },
        {
          scenario: 'clamps the first tab date so tabs do not extend beyond today',
          query: { selectedDate: '2026-11-30', firstTabDate: '2026-11-30' },
          dates: ['2026-11-29', '2026-11-30', '2026-12-01'],
          selectedTab: 1,
        },
        {
          scenario: 'defaults a future selected date to today',
          query: { selectedDate: '2026-12-02', firstTabDate: '2026-11-30' },
          dates: ['2026-11-29', '2026-11-30', '2026-12-01'],
          selectedTab: 2,
        },
        {
          scenario: 'defaults an invalid selected date to today',
          query: { selectedDate: 'invalid', firstTabDate: '2026-11-29' },
          dates: ['2026-11-29', '2026-11-30', '2026-12-01'],
          selectedTab: 2,
        },
        {
          scenario: 'defaults an invalid first tab date relative to the selected date',
          query: { selectedDate: '2026-11-20', firstTabDate: '2026-11-31' },
          dates: ['2026-11-18', '2026-11-19', '2026-11-20'],
          selectedTab: 2,
        },
        {
          scenario: 'defaults a missing selected date to today',
          query: { firstTabDate: '2026-11-01' },
          dates: ['2026-11-29', '2026-11-30', '2026-12-01'],
          selectedTab: 2,
        },
      ])('$scenario', ({ query, dates, selectedTab }) => {
        return request(app)
          .get(url)
          .query(query)
          .expect(200)
          .expect(res => {
            const $ = cheerio.load(res.text)
            const tabs = $('.moj-sub-navigation__link')
            expect(tabs).toHaveLength(3)
            dates.forEach((date, index) => {
              expect(tabs.eq(index).attr('href')).toBe(`${url}?selectedDate=${date}&firstTabDate=${dates[0]}`)
              expect(tabs.eq(index).attr('aria-current')).toBe(index === selectedTab ? 'page' : undefined)
            })
          })
      })
    })
  })

  describe(`POST ${url}`, () => {
    beforeEach(() => {
      flashData = {}

      app = appWithAllRoutes({})
    })

    it('should redirect to the selected date for a valid input date', () => {
      return request(app)
        .post(url)
        .send({ date: '01/11/2026' }) // date picker date format
        .expect(302)
        .expect('Location', `${url}?selectedDate=2026-11-01`)
        .expect(() => {
          expect(flashProvider).not.toHaveBeenCalled()
        })
    })

    describe('Validation errors', () => {
      const error = {
        location: 'body',
        path: 'date',
        type: 'field',
      } as FieldValidationError

      it('should set error and redirect to back listing page for a date with an invalid format', () => {
        const expectedError: FieldValidationError = {
          ...error,
          msg: 'Enter a valid date',
          value: '1/2/26',
        }
        return request(app)
          .post(url)
          .send({ date: ' 1/2/26 ' })
          .expect(302)
          .expect('Location', url)
          .expect(() => {
            expect(flashProvider).toHaveBeenCalledWith('errors', [expectedError])
            expect(flashProvider).toHaveBeenCalledWith('formValues', { date: '1/2/26' })
          })
      })

      it('should set error and redirect to back listing page for an invalid date', () => {
        const expectedError: FieldValidationError = {
          ...error,
          msg: 'Enter a valid date',
          value: '31/02/2026',
        }
        return request(app)
          .post(url)
          .send({ date: ' 31/02/2026 ' })
          .expect(302)
          .expect('Location', url)
          .expect(() => {
            expect(flashProvider).toHaveBeenCalledWith('errors', [expectedError])
            expect(flashProvider).toHaveBeenCalledWith('formValues', { date: '31/02/2026' })
          })
      })

      it('should set error and redirect to back listing page for a future date', () => {
        const expectedError: FieldValidationError = {
          ...error,
          msg: 'The date cannot be in the future',

          value: '02/12/2026',
        }
        return request(app)
          .post(url)
          .send({ date: ' 02/12/2026 ' })
          .expect(302)
          .expect('Location', url)
          .expect(() => {
            expect(flashProvider).toHaveBeenCalledWith('errors', [expectedError])
            expect(flashProvider).toHaveBeenCalledWith('formValues', { date: '02/12/2026' })
          })
      })

      it('should preserve recognised query parameters when redirecting due to validation errors', () => {
        return request(app)
          .post(
            `${url}?sessionReference=session-reference&selectedDate=selected-date&firstTabDate=first-tab-date&randomParam=random-value`,
          )
          .send({})
          .expect(302)
          .expect(
            'Location',
            `${url}?sessionReference=session-reference&selectedDate=selected-date&firstTabDate=first-tab-date`,
          )
      })
    })
  })
})
