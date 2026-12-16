# Servidor de Tactics Arena — listo para subir

Node sin dependencias. Salas en línea con código corto, turnos validados
en el servidor. Probado: `node test.js` → 37/37.

## Cómo ponerlo en línea (Render gratis)

Render NO sube un zip suelto: lee el código desde un repositorio de GitHub.
Esta carpeta ya está en la raíz correcta (render.yaml, package.json y
server.js al mismo nivel).

1. Crear un repositorio nuevo en GitHub (ej. `tactics-arena-server`),
   privado o público, y subir TODOS los archivos de esta carpeta.
   - En la web de GitHub: New repository → "uploading an existing file"
     y arrastrar estos archivos.
2. En render.com crear cuenta gratis (puede ser con GitHub).
3. En Render: New → Web Service → elegir el repositorio `tactics-arena-server`.
   - Build Command: `true`  (o dejar el que ponga el Blueprint)
   - Start Command: `node server.js`
   - Plan: Free
4. Create Web Service. Cuando diga **Live**, la URL será algo como
   `https://tactics-arena-server.onrender.com`
5. Pegar esa URL en la app (modo En línea → Servidor), en tu teléfono y
   en el de tu hermano. Crear sala, compartir el código de 5 letras,
   ¡a jugar!

Notas honestas: en el plan gratis el servidor se duerme sin uso
(la primera conexión tarda ~1 minuto) y las salas viven en memoria;
si reinicia, las partidas en curso se pierden. La colección de piezas
especiales vive en el teléfono de cada jugador.

Probar en local: `node test.js` y `node server.js` (puerto 3000).
