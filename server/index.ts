import { app } from './app';
import { PORT } from './config';

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[NISHIRO STUDIO API] Listening on http://0.0.0.0:${PORT}`);
});
