import { Express } from 'express'
import request from 'supertest'
import * as cheerio from 'cheerio'
import { setFeature } from '../../data/testutils/mockFeature'
import { appWithAllRoutes } from '../testutils/appSetup'
import { createMockVisitService } from '../../services/testutils/mocks'
import TestData from '../testutils/testData'

let app: Express

const visitService = createMockVisitService()

beforeEach(() => {
  setFeature('recordAttendance', true)

  visitService.getVisitDetailed.mockResolvedValue(TestData.visitBookingDetails())
  app = appWithAllRoutes({ services: { visitService } })
})

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET /record-attendance/:reference - Record attendance for supplied visit', () => {
  it('should return a 404 if the feature is not enabled', () => {
    setFeature('recordAttendance', false)
    app = appWithAllRoutes({})

    return request(app).get('/record-attendance/test').expect(404)
  })

  it('should render form with initial attendance question', () => {
    return request(app)
      .get('/record-attendance/ab-cd-ef-gh')
      .expect('Content-Type', /html/)
      .expect(res => {
        const $ = cheerio.load(res.text)
        expect($('h1').text()).toBe('Record attendance for Smith, John')

        expect($('form[method=POST]').length).toBe(1)
        expect($('.bapv-attendance__attendance-radios').length).toBe(1)

        // TODO add more
      })
  })
})
