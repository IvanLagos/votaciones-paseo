// Servidor de la votación de fin de año. No necesita instalar nada: node server.js
//
// Solo sirve la página de votación. Lo que cada persona vota se valida y se
// descarta: no se guarda en ningún lado (ni en disco ni en memoria).
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PUERTO = Number(process.env.PORT) || 4040;
const ARCHIVO_CONFIG = process.env.CONFIG_ARCHIVO || path.join(__dirname, 'config.json');

const PAGINAS = {
  '/': ['votar.html', 'text/html'],
  '/estilos.css': ['estilos.css', 'text/css'],
};

// Papeleta de cada premio: todas las personas más los "extras" propios del premio.
function cargarPapeleta() {
  const config = JSON.parse(fs.readFileSync(ARCHIVO_CONFIG, 'utf8'));
  const ids = new Set();
  const categorias = config.categorias.map((c) => {
    if (!c.id || ids.has(c.id)) throw new Error(`Premio sin id o repetido: "${c.titulo}"`);
    ids.add(c.id);
    const candidatos = [...new Set([...config.personas, ...(c.extras || [])])].sort((a, b) =>
      a.localeCompare(b, 'es')
    );
    if (candidatos.length < 2) throw new Error(`"${c.titulo}" necesita al menos 2 personas.`);
    return { id: c.id, emoji: c.emoji || '🏆', titulo: c.titulo, candidatos };
  });
  return { titulo: config.titulo, subtitulo: config.subtitulo || '', categorias };
}
const papeleta = cargarPapeleta();

class ErrorHttp extends Error {
  constructor(codigo, mensaje) {
    super(mensaje);
    this.codigo = codigo;
  }
}

let votosEstaSesion = 0;

function registrarVoto({ votos }) {
  const valido =
    votos &&
    typeof votos === 'object' &&
    papeleta.categorias.every(
      (c) => Object.hasOwn(votos, c.id) && c.candidatos.includes(votos[c.id])
    );
  if (!valido) throw new ErrorHttp(409, 'La papeleta cambió. Recarga la página y vota de nuevo.');
  // Lo votado se descarta aquí. Solo se deja constancia de que alguien votó.
  votosEstaSesion += 1;
  console.log(`${new Date().toLocaleString('es-CL')}  Voto recibido (${votosEstaSesion} desde que arrancó el servidor)`);
  return { folio: `FA-${crypto.randomBytes(4).toString('hex').toUpperCase()}` };
}

function leerCuerpo(req) {
  return new Promise((resolver, rechazar) => {
    const partes = [];
    let largo = 0;
    req.on('data', (parte) => {
      largo += parte.length;
      if (largo > 20_000) {
        rechazar(new ErrorHttp(413, 'Demasiada información.'));
        req.destroy();
      } else partes.push(parte);
    });
    req.on('end', () => {
      try {
        resolver(JSON.parse(Buffer.concat(partes).toString('utf8') || '{}') || {});
      } catch {
        rechazar(new ErrorHttp(400, 'Datos mal formados.'));
      }
    });
    req.on('error', rechazar);
  });
}

function responder(res, codigo, datos) {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(datos));
}

async function atender(req, res) {
  const ruta = new URL(req.url, 'http://servidor').pathname.replace(/(.)\/$/, '$1');

  if (req.method === 'GET' && Object.hasOwn(PAGINAS, ruta)) {
    const [archivo, tipo] = PAGINAS[ruta];
    res.writeHead(200, { 'Content-Type': `${tipo}; charset=utf-8`, 'Cache-Control': 'no-cache' });
    return res.end(fs.readFileSync(path.join(__dirname, 'public', archivo)));
  }
  if (req.method === 'GET' && ruta === '/api/papeleta') return responder(res, 200, papeleta);
  if (req.method === 'POST' && ruta === '/api/votar') {
    return responder(res, 200, registrarVoto(await leerCuerpo(req)));
  }
  throw new ErrorHttp(404, 'No encontrado.');
}

const servidor = http.createServer((req, res) => {
  atender(req, res).catch((error) => {
    if (typeof error.codigo !== 'number') console.error(error);
    const codigo = typeof error.codigo === 'number' ? error.codigo : 500;
    if (!res.headersSent) {
      responder(res, codigo, { error: codigo === 500 ? 'Error del servidor.' : error.message });
    }
  });
});

servidor.listen(PUERTO, () => {
  const ips = Object.entries(os.networkInterfaces())
    .filter(([nombre]) => !/virtual|vethernet|vmware|loopback|wsl/i.test(nombre))
    .flatMap(([, lista]) => lista)
    .filter((i) => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.'))
    .map((i) => i.address);
  console.log('\n  VOTACIÓN FIN DE AÑO funcionando\n');
  console.log(`  En este computador:  http://localhost:${PUERTO}`);
  if (ips[0]) console.log(`  Desde la misma red:  http://${ips[0]}:${PUERTO}`);
  console.log('');
});
