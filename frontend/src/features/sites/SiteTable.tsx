import { DataTable } from '../../shared/components/DataTable/DataTable';
import { actionsColumn } from '../../shared/components/DataTable/actionsColumn';
import type { ColumnDef } from '../../shared/components/DataTable/columns';
import { messages } from '../../shared/i18n/messages';
import type { Site } from '../../shared/types/site';
import styles from './SiteTable.module.css';

const t = messages.sites;

/** Writes a stored date as "15 ene 2026", or "—" when there is none. */
function dateText(value: string | undefined): string {
  return value === undefined
    ? messages.common.emptyValue
    : new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(new Date(value));
}

/** Props for the gym-site table. */
export interface SiteTableProps {
  /** Records to display. */
  data: readonly Site[];
  /** Whether the catalog request is in progress. */
  isLoading?: boolean;
  /** Opens the edit form for a site. */
  onEdit: (site: Site) => void;
  /** Starts the delete flow for a site. */
  onDelete: (site: Site) => void;
}

/**
 * Catalog table for gym sites.
 *
 * @remarks
 * This wrapper adapts the feature model to the official shared DataTable.
 */
export function SiteTable({ data, isLoading = false, onEdit, onDelete }: SiteTableProps) {
  const columns: ColumnDef<Site>[] = [
    { accessor: 'name', header: messages.common.columns.name },
    { accessor: 'address', header: t.table.address },
    {
      accessor: 'registrationDate',
      header: t.table.registered,
      // Secondary information in subtle gray, like the dates of the other tables.
      render: (site) => <span className={styles.date}>{dateText(site.registrationDate)}</span>,
    },
    actionsColumn({ onEdit, onDelete }),
  ];

  return (
    <DataTable columns={columns} data={[...data]} loading={isLoading} ariaLabel={t.tableLabel} />
  );
}
