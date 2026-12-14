import { Building2 } from 'lucide-react';
import { RowActions } from '../../shared/components/actions/RowActions';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { RoundIcon } from '../../shared/components/identity/RoundIcon';
import { RecordCard } from '../../shared/components/lists/RecordCard';
import { RecordList } from '../../shared/components/lists/RecordList';
import { formatDate } from '../../shared/i18n/formatDate';
import { messages } from '../../shared/i18n/messages';
import type { Site } from '../../shared/types/site';
import { sortAlphabetically } from '../../shared/utils/sortAlphabetically';

const t = messages.sites.cards;

/** Props of the site cards. */
export interface SiteCardListProps {
  /** Every site. */
  sites: readonly Site[];
  /** Whether the catalog request is in progress. */
  isLoading: boolean;
  /** Opens the edit form for a site. */
  onEdit: (site: Site) => void;
  /** Starts the delete flow for a site. */
  onDelete: (site: Site) => void;
}

/**
 * The gym sites as a column of cards, one below the other, on every screen.
 *
 * @remarks
 * Building icon, name with the address under it and the "⋯" menu (Editar,
 * Eliminar) on top; the registration date in gray below, left out when the
 * backend did not send one. Sorted by name, like the table it replaces.
 *
 * @param props - List properties.
 */
export function SiteCardList({ sites, isLoading, onEdit, onDelete }: SiteCardListProps) {
  if (sites.length === 0) {
    return isLoading ? (
      <LoadingState message={t.loading} />
    ) : (
      <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
    );
  }

  return (
    <RecordList label={t.listLabel} count={t.count(sites.length)}>
      {sortAlphabetically(sites, (site) => site.name).map((site) => (
        <RecordCard
          key={site.id}
          leading={<RoundIcon icon={Building2} />}
          title={site.name}
          subtitle={site.address}
          trailing={
            <RowActions
              label={messages.common.rowActions(site.name)}
              onEdit={() => onEdit(site)}
              onDelete={() => onDelete(site)}
            />
          }
          note={
            site.registrationDate === undefined
              ? undefined
              : t.registered(formatDate(site.registrationDate))
          }
        />
      ))}
    </RecordList>
  );
}
