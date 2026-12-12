import { BulkActions } from './bulk/action/BulkActions';
import { RequestDrawer } from './drawer/RequestDrawer';
import { useRequestDrawer } from './drawer/useRequestDrawer';
import { QueueHeader } from './header/QueueHeader';
import { QueueTable } from './table/QueueTable';
import { useQueue } from './table/hooks/useQueue';
import styles from './QueuePage.module.css';

/**
 * The triage dashboard: composition only.
 * - URL: the queue query (filters, search, sort, page, page size) and the open request
 * - server (TanStack Query, each capability's api.ts): the page, the header counts, the open record
 * - local: bulk selection and the decision dialogs
 */
export function QueuePage() {
  const queue = useQueue();
  const drawer = useRequestDrawer();

  return (
    <div className={styles.page}>
      <div className={styles.main}>
        <QueueHeader {...queue.header} />
        <QueueTable queue={queue} drawer={drawer} />
      </div>
      <BulkActions bulk={queue.selection} />
      {drawer.selected && <RequestDrawer key={drawer.selected} requestId={drawer.selected} onClose={drawer.close} />}
    </div>
  );
}
