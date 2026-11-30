import { RequestHandler } from 'express'
import { parseISO } from 'date-fns'
import TestData from '../testutils/testData'

export default class RecordAttendanceController {
  public constructor() {}

  public view(): RequestHandler {
    return async (req, res) => {
      const visitBookingDetails = TestData.visitBookingDetails()
      const startTime = parseISO(visitBookingDetails.startTimestamp)
      const endTime = parseISO(visitBookingDetails.endTimestamp)

      return res.render('pages/recordAttendance/recordAttendance', {
        prisoner: visitBookingDetails.prisoner,
        visitors: visitBookingDetails.visitors,
        startTimeHours: startTime.getHours(),
        startTimeMinutes: startTime.getMinutes(),
        endTimeHours: 13,
        endTimeMinutes: endTime.getMinutes(),
      })
    }
  }
}
