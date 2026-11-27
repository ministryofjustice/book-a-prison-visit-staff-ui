import { Router } from 'express'
import { Services } from '../../services'
import RecordAttendanceListingController from './recordAttendanceListingController'
import RecordAttendanceController from './recordAttendanceController'
import config from '../../config'

export default function routes(_services: Services): Router {
  const router = Router()

  if (config.features.recordAttendance) {
    const recordAttendanceListing = new RecordAttendanceListingController()
    const recordAttendanceController = new RecordAttendanceController()

    router.get('/', recordAttendanceListing.view())

    router.get('/:reference', recordAttendanceController.view())
  }

  return router
}
