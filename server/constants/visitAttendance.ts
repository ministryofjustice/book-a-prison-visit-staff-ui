import { RecordVisitAttendanceDto } from '../data/orchestrationApiTypes'

type VisitAttendanceControlAttributes = Partial<
  Record<'data-option-for' | 'data-show-options' | 'data-show-controls', string>
>

// used for visit attendance; order significant for radio button display
export const visitAttendanceSubStatuses: Partial<
  Record<RecordVisitAttendanceDto['visitSubStatus'], { text: string; attributes: VisitAttendanceControlAttributes }>
> = {
  CONDUCTED: { text: 'The visit took place', attributes: { 'data-show-options': 'CONDUCTED' } },
  NOT_CONDUCTED: { text: 'The visit did not take place', attributes: { 'data-show-options': 'NOT_CONDUCTED' } },
}

// used for visit attendance; order significant for radio button display
export const visitAttendanceCompletionCircumstances: Partial<
  Record<
    RecordVisitAttendanceDto['outcomeStatus'] | 'DIVIDER',
    {
      text: string
      attributes: VisitAttendanceControlAttributes
    }
  >
> = {
  COMPLETED_NORMALLY: {
    text: 'Normal completion',
    attributes: {
      'data-option-for': 'CONDUCTED',
      'data-show-options': 'PRISONER|VISITORS',
      'data-show-controls': 'CONDUCTED',
    },
  },
  PRISONER_COMPLETED_EARLY: {
    text: 'Prisoner completed early',
    attributes: {
      'data-option-for': 'CONDUCTED',
      'data-show-options': 'PRISONER|VISITORS',
      'data-show-controls': 'CONDUCTED',
    },
  },
  TERMINATED_BY_STAFF: {
    text: 'Staff completed early',
    attributes: {
      'data-option-for': 'CONDUCTED',
      'data-show-options': 'PRISONER|VISITORS',
      'data-show-controls': 'CONDUCTED',
    },
  },
  VISITOR_COMPLETED_EARLY: {
    text: 'Visitor completed early',
    attributes: {
      'data-option-for': 'CONDUCTED',
      'data-show-options': 'PRISONER|VISITORS',
      'data-show-controls': 'CONDUCTED',
    },
  },
  PRISONER_REFUSED_TO_ATTEND: {
    text: 'Prisoner refused',
    attributes: {
      'data-option-for': 'NOT_CONDUCTED',
      'data-show-options': 'VISITORS',
      'data-show-controls': 'PRISONER_REFUSED_TO_ATTEND',
    },
  },
  VISITOR_DECLINED_ENTRY: {
    text: 'One or more visitors denied entry',
    attributes: {
      'data-option-for': 'NOT_CONDUCTED',
      'data-show-options': 'PRISONER|VISITORS',
      'data-show-controls': 'VISITOR_DECLINED_ENTRY',
    },
  },
  VISITOR_DID_NOT_ARRIVE: {
    text: 'One or more visitors did not show',
    attributes: {
      'data-option-for': 'NOT_CONDUCTED',
      'data-show-options': 'PRISONER|VISITORS',
      'data-show-controls': 'VISITOR_DID_NOT_ARRIVE',
    },
  },
  DIVIDER: {
    text: 'or',
    attributes: {
      'data-option-for': 'NOT_CONDUCTED',
    },
  },
  NOT_RECORDED: {
    text: 'Not recorded',
    attributes: {
      'data-option-for': 'NOT_CONDUCTED',
      'data-show-options': 'PRISONER|VISITORS',
      'data-show-controls': 'NOT_RECORDED',
    },
  },
}
