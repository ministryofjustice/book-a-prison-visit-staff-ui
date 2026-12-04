// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { type Locator, type Page } from '@playwright/test'
import AbstractPage from '../abstractPage'

export default class RecordAttendanceListingPage extends AbstractPage {
  readonly axeDisabledRules = [
    // Known issue with MoJ Side navigation component when using section headers. See:
    // https://design-patterns.service.justice.gov.uk/components/side-navigation/
    'heading-order',
  ]

  constructor(page: Page) {
    super(page, 'Record attendance')
  }
}
