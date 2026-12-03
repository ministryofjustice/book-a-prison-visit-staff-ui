import { RequestHandler } from 'express'
import { parseISO } from 'date-fns'
import { matchedData, param, ValidationChain } from 'express-validator'
import { VisitService } from '../../services'
import { VisitReferenceParams } from '../../@types/requestTypes'
import { isValidVisitReference } from '../validationChecks'
import { visitAttendanceSubStatuses, visitAttendanceCompletionCircumstances } from '../../constants/visitAttendance'

export default class RecordAttendanceController {
  public constructor(private readonly visitService: VisitService) {}

  public view(): RequestHandler<VisitReferenceParams> {
    return async (req, res) => {
      const { reference } = matchedData<{ reference: string }>(req)

      const visitBookingDetails = await this.visitService.getVisitDetailed({ reference })
      const startTime = parseISO(visitBookingDetails.startTimestamp)
      const endTime = parseISO(visitBookingDetails.endTimestamp)

      return res.render('pages/recordAttendance/recordAttendance', {
        prisoner: visitBookingDetails.prisoner,
        visitors: visitBookingDetails.visitors,
        startTimeHours: startTime.getHours(),
        startTimeMinutes: startTime.getMinutes(),
        endTimeHours: endTime.getHours(),
        endTimeMinutes: endTime.getMinutes(),
        visitAttendanceSubStatuses,
        visitAttendanceCompletionCircumstances,
      })
    }
  }

  public validateView(): ValidationChain[] {
    return [
      param('reference')
        .isString()
        .notEmpty()
        .custom(reference => {
          return isValidVisitReference(reference)
        }),
    ]
  }
}
