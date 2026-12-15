import { messages } from '../../../shared/i18n/messages';
import { isIsoDate } from '../../../shared/utils/isoDate';

const t = messages.reports.filters;

/** Validation messages for the optional report date range. */
export interface ReportDateRangeErrors {
  startDate?: string;
  endDate?: string;
}

/** Validates the optional inclusive date range used by report filters. */
export function validateReportDateRange(startDate: string, endDate: string): ReportDateRangeErrors {
  const errors: ReportDateRangeErrors = {};
  if (startDate !== '' && !isIsoDate(startDate)) errors.startDate = t.invalidStartDate;
  if (endDate !== '' && !isIsoDate(endDate)) errors.endDate = t.invalidEndDate;
  if (
    Object.keys(errors).length === 0 &&
    startDate !== '' &&
    endDate !== '' &&
    endDate < startDate
  ) {
    errors.endDate = t.invalidDateRange;
  }
  return errors;
}
