const list = document.getElementById('cars');
const msg = document.getElementById('msg');
let token = sessionStorage.getItem('token');

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
  });
  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

// Har amaldan keyin ro'yxat serverdan qayta olinadi
async function load() {
  const cars = await api('/api/cars');
  list.replaceChildren(...cars.map(card));
}

function button(text, onClick) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = async () => {
    msg.textContent = '';
    try {
      await onClick();
      await load();
    } catch (e) {
      msg.textContent = e.message;
    }
  };
  return b;
}

function card(car) {
  const div = document.createElement('div');
  div.className = 'card';
  const name = document.createElement('h3');
  name.textContent = car.name;
  const price = document.createElement('p');
  price.textContent = car.price + ' $';

  const edit = button("Narxni o'zgartirish", async () => {
    const value = prompt('Yangi narx:', car.price);
    if (value === null) return;
    await api('/api/cars/' + car.id, { method: 'PUT', body: JSON.stringify({ price: Number(value) }) });
  });
  const remove = button("O'chirish", async () => {
    if (!confirm(car.name + " o'chirilsinmi?")) return;
    await api('/api/cars/' + car.id, { method: 'DELETE' });
  });

  div.append(name, price, edit, remove);
  return div;
}

document.getElementById('login').onsubmit = async (e) => {
  e.preventDefault();
  msg.textContent = '';
  try {
    const data = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.value, password: password.value }),
    });
    token = data.token;
    sessionStorage.setItem('token', token);
    e.target.hidden = true;
  } catch (err) {
    msg.textContent = err.message;
  }
};

if (token) document.getElementById('login').hidden = true;
load().catch((e) => (msg.textContent = e.message));
