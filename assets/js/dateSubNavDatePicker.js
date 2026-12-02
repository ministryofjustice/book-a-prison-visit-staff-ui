const viewAnotherDateToggle = document.querySelector('.bapv-another-date__toggle button')
const datePicker = document.querySelector('.bapv-another-date__form')

if (viewAnotherDateToggle) {
  function toggleDatePicker(event) {
    event.preventDefault()

    if (datePicker.classList.contains('moj-js-hidden')) {
      datePicker.classList.remove('moj-js-hidden')
      viewAnotherDateToggle.setAttribute('aria-expanded', 'true')
      document.querySelector('.moj-js-datepicker-toggle').click()
    } else {
      datePicker.classList.add('moj-js-hidden')
      viewAnotherDateToggle.setAttribute('aria-expanded', 'false')
    }
  }

  viewAnotherDateToggle.addEventListener('click', toggleDatePicker)

  if (document.querySelector('.govuk-error-summary') !== null) {
    viewAnotherDateToggle.setAttribute('aria-expanded', 'true')
    document.querySelector('.bapv-another-date__form').classList.remove('moj-js-hidden')
  }
}
