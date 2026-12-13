import type { DecisionValue } from '@ping/api-client/access-requests';
import { useMemo, useState } from 'react';
import { statusLabel } from '../../../shared/mappers';
import { useRequest } from '../../api';
import { DecisionDialog } from '../DecisionDialog';
import { RequestContent } from '../RequestDetail';
import type { DetailsProps, RequestReviewProps } from './RequestReview.types';
import { RequestActions } from '../RequestActions';
import { RequestReviewContext, useRequestReview } from './RequestReviewContext';

/**
 * Reviewing one request: loads it and owns the decision flow (the dialog and
 * the announcement). Its parts, Details and Actions, go wherever a screen
 * needs them (the drawer's body and footer, the page's header), and read the
 * request from here, so no screen wires them together.
 */
export function RequestReview({ requestId, children }: RequestReviewProps) {
  const request = useRequest(requestId);
  const [decision, setDecision] = useState<DecisionValue | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const value = useMemo(() => ({ request, startDecision: setDecision, announcement }), [request, announcement]);

  return (
    <RequestReviewContext.Provider value={value}>
      {children}
      {decision && request.data && (
        <DecisionDialog
          key={decision}
          request={request.data}
          decision={decision}
          onClose={() => setDecision(null)}
          refresh={request.refetch}
          onDecided={(updated) => {
            setDecision(null);
            setAnnouncement(`${updated.requestId} ${statusLabel(updated.status).toLowerCase()}.`);
          }}
        />
      )}
    </RequestReviewContext.Provider>
  );
}

/** The request's detail, with loading and error states, in the drawer's or the page's layout. */
function Details(props: DetailsProps) {
  return <RequestContent request={useRequestReview().request} {...props} />;
}

RequestReview.Details = Details;
RequestReview.Actions = RequestActions;
