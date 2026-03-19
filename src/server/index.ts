import 'dotenv/config';
import { createApp } from './app';
const PORT = parseInt(process.env.CREATIVE_MAKER_PORT || '3101', 10);
const app = createApp();

app.listen(PORT, () => {
  console.log(`Creative Maker server running on http://localhost:${PORT}`);
});

// Cleanup on exit
process.on('SIGINT', async () => {
  const { closeBrowser } = await import('../renderer');
  await closeBrowser();
  process.exit(0);
});
