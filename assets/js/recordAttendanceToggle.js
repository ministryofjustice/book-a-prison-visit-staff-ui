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
    const parentWrapper = input.parentElement
    if (showKeys.some(key => inputKeys.indexOf(key) !== -1)) {
      parentWrapper.classList.remove('govuk-!-display-none')
      input.removeAttribute('aria-hidden')
    } else {
      uncheckInput(input)
      parentWrapper.classList.add('govuk-!-display-none')
      input.setAttribute('aria-hidden', 'true')
    }
  }

  // Check for divider with all options below hidden and hide it
  const dividers = optionsContainer.querySelectorAll('.govuk-radios__divider')
  if (dividers.length) {
    for (let i = dividers.length - 1; i >= 0; i--) {
      const divider = dividers[i]
      let hasShownSiblingAfter = false
      let siblingToCheck = divider.nextElementSibling
      while (siblingToCheck && !hasShownSiblingAfter) {
        if (
          !siblingToCheck.classList.contains('govuk-!-display-none') &&
          !siblingToCheck.classList.contains('govuk-radios__divider')
        ) {
          hasShownSiblingAfter = true
        }
        siblingToCheck = siblingToCheck.nextElementSibling
      }
      if (!hasShownSiblingAfter) {
        divider.classList.add('govuk-!-display-none')
      } else {
        divider.classList.remove('govuk-!-display-none')
      }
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

const recordAttendanceRadio = document.querySelector('.bapv-attendance__attendance-radios')
const completionCircumstances = document.querySelector('.bapv-attendance__completion-circumstances-radios')

function toggleCompletionCircumstances(event) {
  showHideRelatedOptions(event.target.getAttribute('data-show-options'), completionCircumstances)
  showHideRelatedControls('')
}

recordAttendanceRadio.addEventListener('change', toggleCompletionCircumstances)

const searchTypeRadios = document.querySelector('.bapv-attendance__search-type-radios')

function toggleDetailsFields(event) {
  if (event.target.value !== '') {
    showHideRelatedOptions(event.target.getAttribute('data-show-options'), searchTypeRadios)
    showHideRelatedControls(event.target.getAttribute('data-show-controls'))
  }
}

completionCircumstances.addEventListener('change', toggleDetailsFields)
