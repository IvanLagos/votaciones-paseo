# Votación de fin de año

Solo la página de votación. La gente vota desde su computador o celular con un link y cree que es real.
**Lo que vota no se guarda en ningún lado**: el servidor revisa el voto, lo descarta y entrega un comprobante.
No hay panel ni pantalla de resultados; los premios se entregan en persona.

## Probarla en este computador

Doble clic en `iniciar.bat` (no cierres la ventana negra). Se abre `http://localhost:4040`.
La ventana también muestra una dirección para abrirla desde un celular en la misma red.

## Publicarla en internet (para votar por correo)

1. Subir esta carpeta a un repositorio de GitHub (mejor privado).
2. En Render: **New → Blueprint**, elegir el repositorio. Usa `render.yaml` (plan gratis).
3. El link para votar es la dirección que Render entrega (`https://votacion-paseo.onrender.com` o similar).

Con el plan gratis el servicio se duerme tras 15 minutos sin visitas: la primera persona espera cerca de un minuto
(la página reintenta sola). Abre el link tú antes de enviar el correo. No se pierde nada al reiniciarse, porque no se guarda nada.

En Render, pestaña **Logs**, aparece una línea por cada voto recibido (sin decir por quién), útil para saber cuántos han votado.

## Cambiar personas o premios

Editar `config.json`:
- `personas`: aparecen en la papeleta de todos los premios.
- `categorias`: cada premio (puede llevar `extras` opcional: nombres que aparecen solo en ese premio).
Luego reiniciar (o volver a subir a GitHub para que Render se actualice). Las papeletas salen en orden alfabético.

## Cosas a saber

- Un comprobante por dispositivo: si alguien ya votó desde ese navegador, ve su comprobante en vez de la papeleta. Otra persona puede votar desde otro dispositivo; no hay control de duplicados.
- Para volver a ver la papeleta después de haber votado: abre el link agregando `?reiniciar` al final (por ejemplo `http://localhost:4040/?reiniciar`), o usa una ventana de incógnito.
- Pruebas: `node prueba.js`
