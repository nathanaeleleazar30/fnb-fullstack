import { config } from 'dotenv';
config({ path: '.env.local' });

async function testLogin() {
  const payload = {
    email: 'admin@resto.com',
    password: 'admin123'
  };

  console.log("Sending POST to http://localhost:3000/api/auth/login ...");
  try {
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    const text = await response.text();
    console.log("Status:", response.status);
    console.log("Response:", text);
    console.log("Cookies Set:", response.headers.get('set-cookie'));
  } catch (error) {
    console.error("Fetch failed:", error);
  }
}

testLogin();
