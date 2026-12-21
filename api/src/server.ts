import { createApp } from './app.js';

const DEFAULT_PORT = 5000;
const port = Number(process.env.PORT) || DEFAULT_PORT;

createApp().listen(port, () => {
  console.log(`SHUNNO API running at http://localhost:${port}`);
});
