import { RequestHandler } from 'express'
import TestData from '../testutils/testData'

export default class RecordAttendanceController {
  public constructor() {}

  public view(): RequestHandler {
    return async (req, res) => {
      const visitBookingDetails = TestData.visitBookingDetails()
      return res.render('pages/recordAttendance/recordAttendance', {
        prisoner: visitBookingDetails.prisoner,
      })
    }
  }
}
