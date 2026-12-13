// What other features may use from the detail route; everything else here is internal.
// (The page itself is loaded by the router, so it isn't exported here: it would pull the whole page into other routes' chunks.)
export { useRequest } from './api';
export { DecisionControls } from './components/DecisionControls';
export { RequestContent } from './components/RequestDetail';
