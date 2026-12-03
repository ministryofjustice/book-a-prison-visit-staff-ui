import { test, expect } from '@playwright/test'
import { format, add } from 'date-fns'
import TestData from '../../../server/routes/testutils/testData'
import VisitDetailsPage from '../../pages/visit/details/visitDetailsPage'
import ClearNotificationsPage from '../../pages/visit/clearNotifications/clearNotificationsPage'
import eventAuditTypes from '../../../server/constants/eventAudit'
import { notificationTypeAlerts, notificationTypes } from '../../../server/constants/notifications'
import orchestrationApi from '../../mockApis/orchestration'
import { resetStubs, login } from '../../testUtils'

test.describe('Review a visit', () => {
  const shortDateFormat = 'yyyy-MM-dd'
  const today = new Date()
  const futureVisitDate = format(add(today, { months: 1 }), shortDateFormat)

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await orchestrationApi.stubSupportedPrisonIds()
    await orchestrationApi.stubGetPrison()
    await orchestrationApi.stubGetNotificationCount()
    await orchestrationApi.stubGetVisitorRequestCount()
    await orchestrationApi.stubGetVisitRequestCount()

    await login(page)
  })

  test('should dismiss notifications when a visit is marked as not needing to be updated or cancelled', async ({
    page,
  }) => {
    const visitDetails = TestData.visitBookingDetailsRaw({
      startTimestamp: `${futureVisitDate}T12:00:00`,
      endTimestamp: `${futureVisitDate}T14:00:00`,
      events: [
        {
          type: 'BOOKED_VISIT',
          applicationMethodType: 'PHONE',
          actionedByFullName: 'User One',
          userType: 'STAFF',
          createTimestamp: '2024-04-11T09:00:00',
          auditAttributes: [],
        },
        {
          type: 'PRISONER_RECEIVED_EVENT',
          applicationMethodType: 'NOT_APPLICABLE',
          actionedByFullName: '',
          userType: 'SYSTEM',
          createTimestamp: '2024-04-11T10:00:00',
          auditAttributes: [],
        },
      ],
      notifications: [{ type: 'PRISONER_RECEIVED_EVENT', createdDateTime: '', additionalData: [] }],
    })

    const visit = TestData.visit({
      startTimestamp: `${futureVisitDate}T12:00:00`,
      endTimestamp: `${futureVisitDate}T14:00:00`,
    })

    await orchestrationApi.stubGetVisitDetailed(visitDetails)

    // Visit booking summary page
    await page.goto('/visit/ab-cd-ef-gh')

    const visitDetailsPage = await VisitDetailsPage.verifyOnPage(page, 'Visit booking details')

    await expect(visitDetailsPage.messages.first()).toContainText(notificationTypeAlerts.PRISONER_RECEIVED_EVENT.title)

    await expect(visitDetailsPage.eventDescription(0)).toContainText(notificationTypes.PRISONER_RECEIVED_EVENT)

    await expect(visitDetailsPage.updateBooking).toHaveCount(0)
    await expect(visitDetailsPage.cancelBooking).toBeVisible()
    await expect(visitDetailsPage.clearNotifications).toBeVisible()
    await visitDetailsPage.clearNotifications.click()

    // Stub ignore notifications
    await orchestrationApi.stubIgnoreNotifications({
      ignoreVisitNotificationsDto: { reason: 'some reason', actionedBy: 'USER1' },
      visit,
    })

    const clearNotificationsPage = await ClearNotificationsPage.verifyOnPage(page)

    await clearNotificationsPage.selectYes()
    await clearNotificationsPage.enterReason('some reason')

    const visitDetailsUpdated = TestData.visitBookingDetailsRaw({
      ...visitDetails,
      notifications: [],
      events: [
        ...visitDetails.events,
        {
          type: 'IGNORE_VISIT_NOTIFICATIONS_EVENT',
          applicationMethodType: 'NOT_APPLICABLE',
          text: 'some reason',
          actionedByFullName: 'User One',
          userType: 'STAFF',
          createTimestamp: '2024-04-11T11:00:00',
          auditAttributes: [],
        },
      ],
    })

    await orchestrationApi.stubGetVisitDetailed(visitDetailsUpdated)

    await clearNotificationsPage.submit()

    await expect(visitDetailsPage.messages).toContainText('You confirmed the visit does not need to change')
    await expect(visitDetailsPage.eventHeader(0)).toContainText(eventAuditTypes.IGNORE_VISIT_NOTIFICATIONS_EVENT)
    await expect(visitDetailsPage.actionedBy(0)).toContainText('User One')
    await expect(visitDetailsPage.eventTime(0)).toContainText('Thursday 11 April 2024 at 11am')
    await expect(visitDetailsPage.eventDescription(0)).toContainText('some reason')
  })

  test('should not render "Do not change" button if there is a visitor unapproved event', async ({ page }) => {
    const visitDetails = TestData.visitBookingDetailsRaw({
      startTimestamp: `${futureVisitDate}T12:00:00`,
      endTimestamp: `${futureVisitDate}T14:00:00`,
      events: [
        {
          type: 'BOOKED_VISIT',
          applicationMethodType: 'PHONE',
          actionedByFullName: 'User One',
          userType: 'STAFF',
          createTimestamp: '2024-04-11T09:00:00',
          auditAttributes: [],
        },
        {
          type: 'VISITOR_UNAPPROVED_EVENT',
          applicationMethodType: 'NOT_APPLICABLE',
          actionedByFullName: '',
          userType: 'SYSTEM',
          createTimestamp: '2024-04-11T10:00:00',
          auditAttributes: [],
        },
      ],
      notifications: [
        {
          type: 'VISITOR_UNAPPROVED_EVENT',
          createdDateTime: '',
          additionalData: [{ attributeName: 'VISITOR_ID', attributeValue: '4321' }],
        },
      ],
    })

    await orchestrationApi.stubGetVisitDetailed(visitDetails)

    // Visit booking summary page
    await page.goto('/visit/ab-cd-ef-gh')

    const visitDetailsPage = await VisitDetailsPage.verifyOnPage(page, 'Visit booking details')

    await expect(visitDetailsPage.messages.first()).toContainText('This visit needs review')

    await expect(visitDetailsPage.eventDescription(0)).toContainText(notificationTypes.VISITOR_UNAPPROVED_EVENT)

    await expect(visitDetailsPage.updateBooking).toBeVisible()
    await expect(visitDetailsPage.cancelBooking).toBeVisible()
    await expect(visitDetailsPage.clearNotifications).toHaveCount(0)

    await expect(visitDetailsPage.messages).toBeVisible()
    await expect(visitDetailsPage.eventHeader(0)).toContainText(eventAuditTypes.VISITOR_UNAPPROVED_EVENT)
    await expect(visitDetailsPage.eventTime(0)).toContainText('Thursday 11 April 2024 at 10am')
    await expect(visitDetailsPage.eventDescription(0)).toContainText('Reason: Visitor unapproved')
  })
})
