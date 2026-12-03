import { Router } from 'express'
import { Services } from '../../services'
import RecordAttendanceListingController from './recordAttendanceListingController'
import RecordAttendanceController from './recordAttendanceController'
import config from '../../config'

export default function routes(services: Services): Router {
  const router = Router()

  if (config.features.recordAttendance) {
    const recordAttendanceListing = new RecordAttendanceListingController()
    const recordAttendanceController = new RecordAttendanceController(services.visitService)

    router.get('/', recordAttendanceListing.validateView(), recordAttendanceListing.view())
    router.post('/', recordAttendanceListing.validateSubmit(), recordAttendanceListing.submit())

    router.get('/:reference', recordAttendanceController.validateView(), recordAttendanceController.view())
  }

  return router
}
