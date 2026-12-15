import { describe, expect, it } from 'vitest';
import { formatDate } from '../../../shared/i18n/formatDate';
import { messages } from '../../../shared/i18n/messages';
import type { AssignableRoutine } from '../api/types';
import {
  enrollmentCheck,
  initialAssignmentValues,
  routineOptionLabel,
  routinesOfferedTo,
  routinesOfProgram,
  toAssignmentInput,
  validateAssignment,
  type AssignmentFormValues,
} from './assignmentForm';

const t = messages.routineAssignment.form;

/** Builds a routine of a program; the rest of the fields do not matter here. */
function routine(id: string, programId: string): AssignableRoutine {
  return {
    id,
    name: `Rutina demo ${id}`,
    programId,
    programName: programId === '11' ? 'Fuerza' : 'Movilidad',
    creatorName: 'Marcos García',
    creationDate: '2026-11-25',
    status: 'APPROVED',
    totalExercises: 8,
    intensity: 'MEDIUM',
    distribution: { strength: 50, cardio: 30, flexibility: 20 },
  };
}

const routines = [routine('1007', '11'), routine('1004', '10'), routine('1001', '11')];

/** Valid values: routine picked, open-ended. */
const valid: AssignmentFormValues = {
  programId: '',
  routineId: '1001',
  startDate: '2026-12-07',
  endDate: '',
};

describe('initialAssignmentValues', () => {
  it('starts on every program, without a routine, from today and open-ended', () => {
    expect(initialAssignmentValues('2026-12-07')).toEqual({
      programId: '',
      routineId: '',
      startDate: '2026-12-07',
      endDate: '',
    });
  });
});

describe('routinesOfferedTo', () => {
  const mixed: AssignableRoutine[] = [
    routine('1007', '11'),
    { ...routine('1004', '10'), status: 'PENDING_REVIEW' },
    { ...routine('998', '11'), status: 'REJECTED' },
  ];

  it('offers trainers only the approved routines', () => {
    expect(routinesOfferedTo('trainer', mixed).map((r) => r.id)).toEqual(['1007']);
  });

  it('offers administrators every status', () => {
    expect(routinesOfferedTo('administrator', mixed)).toHaveLength(3);
  });
});

describe('routinesOfProgram', () => {
  it('keeps every routine without a filter and only the program ones with it', () => {
    expect(routinesOfProgram(routines, '')).toHaveLength(3);
    expect(routinesOfProgram(routines, '11').map((r) => r.id)).toEqual(['1007', '1001']);
  });
});

describe('routineOptionLabel', () => {
  it('names the routine by id, program and creation date', () => {
    expect(routineOptionLabel(routine('1001', '11'))).toBe(
      `Rutina demo 1001 · Fuerza · ${formatDate('2026-11-25')}`,
    );
  });
});

describe('enrollmentCheck', () => {
  it("compares the routine's program with the client's programs", () => {
    expect(enrollmentCheck(routine('1001', '11'), new Set(['11']))).toBe('enrolled');
    expect(enrollmentCheck(routine('1004', '10'), new Set(['11']))).toBe('notEnrolled');
    expect(enrollmentCheck(routine('1001', '11'), undefined)).toBe('unknown');
  });
});

describe('validateAssignment', () => {
  it('accepts a routine with a start date, with or without an end', () => {
    expect(validateAssignment(valid)).toEqual({});
    expect(validateAssignment({ ...valid, endDate: '2026-12-07' })).toEqual({});
  });

  it.each([
    ['no routine', { routineId: '' }, { routineId: t.routineRequired }],
    ['no start date', { startDate: '' }, { startDate: t.startDateRequired }],
    ['an impossible end date', { endDate: '2027-02-30' }, { endDate: t.endDateInvalid }],
    ['an end before the start', { endDate: '2026-12-06' }, { endDate: t.endBeforeStart }],
  ] as const)('rejects %s', (_case, change, expected) => {
    expect(validateAssignment({ ...valid, ...change })).toEqual(expected);
  });
});

describe('toAssignmentInput', () => {
  it('sends a missing end date as null', () => {
    expect(toAssignmentInput('5', valid)).toEqual({
      clientId: '5',
      routineId: '1001',
      startDate: '2026-12-07',
      endDate: null,
    });
    expect(toAssignmentInput('5', { ...valid, endDate: '2027-01-31' }).endDate).toBe('2027-01-31');
  });
});
