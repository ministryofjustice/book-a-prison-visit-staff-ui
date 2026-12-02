function uncheckInput(input) {
  if (!input) return
  input.parentElement.classList.add('govuk-!-display-none')
  if (input.checked) {
    input.checked = false
    const inputSibling = input.parentElement.nextElementSibling
    if (inputSibling && inputSibling.classList.contains('govuk-radios__conditional')) {
      inputSibling.classList.add('govuk-radios__conditional--hidden')
      const checkedConditionalInput = inputSibling.querySelector('input:checked')
      if (checkedConditionalInput) {
        checkedConditionalInput.checked = false
      }
    }
  }
}

function showHideRelatedOptions(showOptionsKeys, optionsContainer) {
  const toggableOptions = Array.from(optionsContainer.querySelectorAll('input[data-option-for]'))
  const showKeys = showOptionsKeys.split('|')

  for (const input of toggableOptions) {
    const inputKeys = input.getAttribute('data-option-for').split('|')
    if (showKeys.some(key => inputKeys.indexOf(key) !== -1)) {
      input.parentElement.classList.remove('govuk-!-display-none')
      input.removeAttribute('aria-hidden')
    } else {
      uncheckInput(input)
      input.parentElement.classList.add('govuk-!-display-none')
      input.setAttribute('aria-hidden', 'true')
    }
  }

  optionsContainer.classList.remove('govuk-!-display-none')
}

function showHideRelatedControls(showControlsKeys) {
  const togglableControls = Array.from(document.querySelectorAll('[data-control-for]'))
  const showKeys = showControlsKeys.split('|')

  for (const control of togglableControls) {
    const controlKeys = control.getAttribute('data-control-for').split('|')
    if (showKeys.some(key => controlKeys.indexOf(key) !== -1)) {
      control.classList.remove('govuk-!-display-none')
    } else {
      uncheckInput(control.querySelector('input:checked'))
      control.classList.add('govuk-!-display-none')
    }
  }
}

const recordAttendanceRadio = document.querySelector('.attendance-radios')
const completionCircumstances = document.querySelector('.completion-circumstances-radios')
const completionCircumstancesDivider = completionCircumstances.getElementsByClassName('govuk-radios__divider')[0]

function toggleCompletionCircumstances(event) {
  showHideRelatedOptions(event.target.getAttribute("data-show-options"), completionCircumstances)

  // Divider handles as an unexception as unable to add classes or attributes directly in the GOV.UK component.
  if (event.target.value == 'attended') {
    completionCircumstancesDivider.classList.add('govuk-!-display-none')
  } else {
    completionCircumstancesDivider.classList.remove('govuk-!-display-none')
  }
  showHideRelatedControls('')
}

recordAttendanceRadio.addEventListener('change', toggleCompletionCircumstances)

const searchTypeRadios = document.querySelector('.search-type-radios')

function toggleDetailsFields(event) {
  if (event.target.value !== '') {
    showHideRelatedOptions(event.target.getAttribute("data-show-options"), searchTypeRadios)
    showHideRelatedControls(event.target.getAttribute("data-show-controls"))
  }
}

completionCircumstances.addEventListener('change', toggleDetailsFields)
