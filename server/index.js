import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import router from './routes.js';
import { count } from './repo.js';
import { buildSeed } from './seed.js';
import { expectedKey } from './auth.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'egs-server', time: Date.now() });
});

app.use('/api', router);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error', detail: err.message });
});

// Auto-seed if the store is empty so first boot is ready to go.
if (count('students') === 0) {
  console.log('🌱 First boot detected — seeding demo data…');
  buildSeed();
  console.log('✅ Demo data ready.');
}

app.listen(PORT, () => {
  console.log(`🚀 EGS dev mock server running at http://localhost:${PORT}`);
  console.log(`   Sync contract mirrored for the WordPress plugin.`);
  console.log(`   Required header:  X-EGS-Key: ${expectedKey}`);
});
