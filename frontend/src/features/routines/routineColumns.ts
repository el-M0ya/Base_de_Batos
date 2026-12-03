import type { ColumnDef } from '../../shared/components/DataTable/columns';
import type { RoutineSummary } from '../../shared/types/routine';
import { messages } from '../../shared/i18n/messages';

const t = messages.routines;

/** Column definitions for the routine list table. */
export const routineColumns: ColumnDef<RoutineSummary>[] = [
  {
    accessor: 'id',
    header: 'ID',
    sortable: true,
  },
  {
    accessor: 'idWorkoutProgram',
    header: t.table.program,
    sortable: true,
  },
  {
    accessor: 'idTrainerCreator',
    header: t.table.creator,
    sortable: true,
  },
  {
    accessor: 'creationDate',
    header: t.table.creationDate,
    sortable: true,
  },
  {
    accessor: 'status',
    header: t.table.status,
    sortable: false,
  },
];
