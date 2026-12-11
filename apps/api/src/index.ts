import { createApp } from './app';
import { loadConfig } from './config';
import { createStore, loadDataset } from './store';

const config = loadConfig();
const records = loadDataset(config.dataPath);
const app = createApp({
  store: createStore(records),
  defaultActor: config.defaultActor,
  latencyMs: config.latencyMs,
  corsOrigin: config.corsOrigin,
});

app.listen(config.port, () => {
  console.log(`Access Requests API on http://localhost:${config.port} (${records.length} requests from ${config.dataPath})`);
});
