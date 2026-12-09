// Prueba que la votación funcione y que no quede nada más expuesto.
// Arranca el servidor en un puerto aparte y lo apaga al terminar.
const assert = require('assert');
const { spawn } = require('child_process');
const path = require('path');

const puerto = 4900 + Math.floor(Math.random() * 90);
const base = `http://localhost:${puerto}`;
const servidor = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
  env: { ...process.env, PORT: String(puerto) },
  stdio: ['ignore', 'pipe', 'inherit'],
});

async function esperarServidor() {
  for (let i = 0; i < 50; i++) {
    try { return await fetch(`${base}/api/papeleta`); } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  throw new Error('El servidor no arrancó.');
}

const enviar = (cuerpo) =>
  fetch(`${base}/api/votar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });

(async () => {
  const papeleta = await (await esperarServidor()).json();
  assert(papeleta.categorias.length > 0);
  assert(papeleta.categorias.every((c) => c.candidatos.length >= 2));
  assert(!JSON.stringify(papeleta).includes('ganador'), 'la papeleta no debe mencionar ganadores');

  const votos = Object.fromEntries(papeleta.categorias.map((c) => [c.id, c.candidatos[0]]));
  const bueno = await enviar({ votos });
  assert.strictEqual(bueno.status, 200);
  assert.match((await bueno.json()).folio, /^FA-[0-9A-F]{8}$/);

  assert.strictEqual((await enviar({ votos: {} })).status, 409, 'papeleta incompleta');
  assert.strictEqual((await enviar({ votos: { ...votos, [papeleta.categorias[0].id]: 'Nadie' } })).status, 409, 'persona inexistente');
  assert.strictEqual((await enviar({})).status, 409);

  for (const ruta of ['/admin', '/resultados', '/api/admin/datos', '/api/estado', '/config.json', '/server.js']) {
    assert.strictEqual((await fetch(base + ruta)).status, 404, `${ruta} no debe existir`);
  }
  assert.strictEqual((await fetch(base + '/')).status, 200);
  console.log('OK: votación correcta y nada más expuesto.');
})()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => servidor.kill());
