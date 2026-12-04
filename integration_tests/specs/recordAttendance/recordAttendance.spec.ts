import { test } from '@playwright/test'
import { format } from 'date-fns'
import HomePage from '../../pages/homePage'
import orchestrationApi from '../../mockApis/orchestration'
import { resetStubs, login } from '../../testUtils'
import RecordAttendanceListingPage from '../../pages/recordAttendance/recordAttendanceListingPage'
import TestData from '../../../server/routes/testutils/testData'
import { DateFormats } from '../../../server/constants/dateFormats'

test.describe('Record visit attendance', () => {
  const prisonId = 'HEI'
  const today = new Date()
  const todayApiFormat = format(today, DateFormats.API_DATE)

  const sessionSchedule = [
    TestData.sessionSchedule(),
    TestData.sessionSchedule({
      sessionTemplateReference: '-bfe.dcc.0f',
      sessionTimeSlot: { startTime: '10:00', endTime: '11:00' },
      capacity: { open: 20, closed: 5 },
      visitRoom: 'Visits hall 2',
    }),
    TestData.sessionSchedule({
      sessionTemplateReference: '-cfe.dcc.0f',
      sessionTimeSlot: { startTime: '13:00', endTime: '14:00' },
      capacity: { open: 0, closed: 10 },
      visitRoom: 'Visits hall 2',
    }),
  ]

  const visits = [TestData.visitPreview()]

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await orchestrationApi.stubSupportedPrisonIds()
    await orchestrationApi.stubGetPrison()
    await orchestrationApi.stubGetNotificationCount()
    await orchestrationApi.stubGetVisitorRequestCount()
    await orchestrationApi.stubGetVisitRequestCount()

    await login(page)
  })

  test('should record attendance for a visit', async ({ page }) => {
    await orchestrationApi.stubSessionSchedule({
      prisonId,
      date: todayApiFormat,
      includeExcludedSessions: false,
      sessionSchedule,
    })
    await orchestrationApi.stubGetVisitsBySessionTemplate({
      prisonId,
      reference: sessionSchedule[0].sessionTemplateReference,
      sessionDate: todayApiFormat,
      visits,
    })
    await orchestrationApi.stubGetVisitsWithoutSessionTemplate({ prisonId, sessionDate: todayApiFormat, visits: [] })

    // Start on Home page
    const homePage = await HomePage.verifyOnPage(page)

    // Navigate to Record attendance page
    await homePage.recordAttendanceTile.click()
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const recordAttendanceListingPage = await RecordAttendanceListingPage.verifyOnPage(page)

    // TODO flesh out journey as it is implemented
  })
})
