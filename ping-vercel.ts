import { config } from 'dotenv';
config({ path: '.env.local' });

async function verifyRemoteVercel() {
  const domains = [
    'https://fnb-fullstack.vercel.app/api/auth/login',
    'https://fnb-vercel.vercel.app/api/auth/login',
    'https://fnb-nextjs.vercel.app/api/auth/login'
  ];

  for (const url of domains) {
    console.log(`Pinging ${url}...`);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@resto.com', password: 'admin123' })
      });
      const text = await response.text();
      console.log(`Status: ${response.status} | Body: ${text}`);
      if (response.status !== 404) break;
    } catch (e) {
      console.error(e);
    }
  }
}

verifyRemoteVercel();
