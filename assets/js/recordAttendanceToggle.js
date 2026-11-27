const recordAttendanceRadio = document.querySelector('.attendance-radios')
const completionCircumstancesAttended = document.querySelector('.attendance-completion-circumstances-attended')
const completionCircumstancesNotAttended = document.querySelector('.attendance-completion-circumstances-not-attended')

function toggleCompletionCircumstances(event) {
  if (event.target.value == 'attended') {
    completionCircumstancesAttended.classList.remove('govuk-!-display-none')
    completionCircumstancesNotAttended.classList.add('govuk-!-display-none')

    for (const input of completionCircumstancesNotAttended.getElementsByTagName('input')) {
      if (input.checked) {
        input.checked = false
      }
    }
  } else {
    completionCircumstancesAttended.classList.add('govuk-!-display-none')
    completionCircumstancesNotAttended.classList.remove('govuk-!-display-none')

    for (const input of completionCircumstancesAttended.getElementsByTagName('input')) {
      if (input.checked) {
        input.checked = false
        toggleAttendedFields({ target: { value: '' } })
      }
    }
  }
}

recordAttendanceRadio.addEventListener('change', toggleCompletionCircumstances)

const attendedFields = document.querySelector('.attendance-attended-fields')
function toggleAttendedFields(event) {
  if (event.target.value !== '') {
    attendedFields.classList.remove('govuk-!-display-none')
  } else {
    attendedFields.classList.add('govuk-!-display-none')
  }
}

completionCircumstancesAttended.addEventListener('change', toggleAttendedFields)
