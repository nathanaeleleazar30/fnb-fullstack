import { config } from 'dotenv';
config({ path: '.env.local' });

async function testAddMenu() {
  const url = 'https://fnb-fullstack.vercel.app/api/admin/menus';
  console.log(`Pinging ${url}...`);
  try {
    const formData = new FormData();
    formData.append('category_id', '1');
    formData.append('name', 'Menu Test Vercel');
    formData.append('description', 'Deskripsi test');
    formData.append('price', '10000');
    formData.append('is_available', '1');

    const response = await fetch(url, {
      method: 'POST',
      body: formData
    });
    const text = await response.text();
    console.log(`Status: ${response.status} | Body: ${text}`);
  } catch (e) {
    console.error(e);
  }
}

testAddMenu();
