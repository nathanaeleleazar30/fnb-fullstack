import { config } from 'dotenv';
config({ path: '.env.local' });

async function testAddMenuWithImage() {
  const url = 'https://fnb-fullstack.vercel.app/api/admin/menus';
  console.log(`Pinging ${url}...`);
  try {
    const formData = new FormData();
    formData.append('category_id', '1');
    formData.append('name', 'Menu Test Gambar');
    formData.append('description', 'Deskripsi test gambar');
    formData.append('price', '15000');
    formData.append('is_available', '1');
    
    // Create a dummy text file to act as an image
    const blob = new Blob(['dummy content'], { type: 'image/png' });
    formData.append('image', blob, 'test.png');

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

testAddMenuWithImage();
