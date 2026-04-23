async function verifyRemoteVercelMenus() {
  const url = 'https://fnb-fullstack.vercel.app/api/menus';
  console.log(`Pinging ${url}...`);
  try {
    const response = await fetch(url);
    const text = await response.text();
    console.log(`Status: ${response.status} | Body: ${text}`);
  } catch (e) {
    console.error(e);
  }
}

verifyRemoteVercelMenus();
