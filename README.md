# Guardianes del Cóndor · Cumbres Low-Poly

Juego web educativo sobre el cóndor andino, hecho con **HTML, CSS, JavaScript y Python (Flask + SQLite)**.
Todo el arte está dibujado con triángulos de colores planos (estilo Low-Poly) en canvas.

## 1. Grupo e integrantes

**Grupo 3:** Guardianes del Cóndor

**Proyecto:** Aplicaciones Web · FABLAB

**Repositorio:** https://github.com/kenichi-50/Juego_Condor

| Integrante | Usuario de GitHub |
|---|---|
| Lenin Amangandi | Lenin27Amangandi |
| Camila Caicedo | dxcam |
| Marco Marcillo | Alejandro0122 |
| Joel Tinitana | kenichi-50 |

## 2. ¿Cómo ejecutar el juego?

Con el servidor de Python:

```bash
pip install -r requirements.txt
python app.py
```

Luego abre en el navegador: <http://127.0.0.1:5000>

Sin Python: Se abre static/index.html directamente en el navegador. El juego funciona igual y guarda los puntajes.

## 3. Cómo jugarlo

**Objetivo:** vuela como un cóndor andino, administra tu energía, limpia el páramo comiendo carroña segura y llega al nido de cada uno de los 4 niveles.

| Acción | 1 jugador | Jugador 1 | Jugador 2 |
|---|---|---|---|
| Aletear / despegar | ↑ / W / Espacio | W | ↑ |
| Ir a la derecha | → / D | D | → |
| Ir a la izquierda | ← / A | A | ← |
| Picada | ↓ / S | S | ↓ |
| Vista de cóndor | V / E | E | L |
| Pausa / Sonido | Esc o P / M | Esc o P / M | Esc o P / M |

Reglas básicas:

- **Planear gasta menos energía; aletear cansa.** Despegar del suelo cuesta el triple de energía.
- **Térmicas:** Columnas de aire caliente. Frena (←) dentro de ellas y subes gastando muy poca energía.
- **Comer:** Baja en picada a la carroña y quédate quieto hasta completar el anillo. Recupera 45 de energía.
- **Carroña morada = envenenada.** No la comas. La Vista de cóndor (V) y los gallinazos son pistas.
- **Amenazas:** Veneno, cables eléctricos, cazadores (el láser se fija: muévete) y tormentas con rayos.
- **Combo de planeo:** Cuanto más tiempo sin aletear, más puntos.
- **Muerte definitiva:** Si la energía llega a cero o pierdes todas las vidas, el cóndor muere.
- **Puntos de control:** 3 banderas por nivel; cada una devuelve 25 de energía y reapareces en el último punto de control alcanzado en lugar de al inicio de la partida.
- **Poderes:** Escudo, corriente de cola, térmica portátil, imán de plumas y recarga de energía.
- **Macho o hembra:** El macho es más grande y resistente; la hembra, más ágil.

## 4. Mejoras aplicadas respecto al prototipo (observaciones del FabLab)

- **Distribución adaptable:** La interfaz y el escenario aprovechan el espacio de cualquier pantalla (CSS Grid y Flexbox) sin deformar el juego.
- **Movimiento terrestre:** El cóndor camina hacia ambos lados con patas alternadas, alas plegadas y aceleración progresiva.
- **Aterrizaje y despegue animados:** El cuerpo y las alas cambian de posición de forma progresiva, con estados propios en el HUD.
- **Diferencia entre aleteo y planeo:** Se observa dos de los principales estados del cóndor. Cuando el cóndor sube (↑), aletea. Al soltar, extiende las alas y planea.
- **Consumo de energía y muerte definitiva:** Cada actividad gasta energía y el cóndor muere si se agota o pierde todas sus vidas.
- **Carroña envenenada de color morado:** Para distinguirla de la carroña segura.
- **Cóndor 3D:** Visor del macho y la hembra en el menú, y el mismo modelo dentro de la partida. Pueden incluir accesorios.
- **Mostrar el final:** Al pasar los 4 niveles, aparece una animación con la historia del juego.
- **Notas educativas:** Aparecen brevemente en un lado de la pantalla en lugar de aparecer en la mitad y tardar segundos en ocultarse.

## 5. Aporte de cada integrante

| Integrante | Aporte |
|---|---|
| **Lenin Amangandi** (Lenin27Amangandi) | Nuevas características del juego como son artefactos visuales (sombrero y gorro) para cada condor e investigación correpopndiente al condor. Documentación del funcionamiento del juego. |
| **Camila Caicedo** (dxcam) | Actualización a la versión con Python y aplicación de los cambios sugeridos. Incorporación del diseño 3D de los personajes con giro 360º. Historia con animación al final del juego. |
| **Marco Marcillo** (Alejandro0122) | Implementación de poderes en cada nivel para complementar la jugabilidad dentro de datos.js (escudo, recarga de energía, imán, velocidad, térmica). Logros y notas educativas. |
| **Joel Tinitana** (kenichi-50) | Nueva versión y distribución mejorada, distribución adaptativa, movimiento terrestre y animación de caminata, consumo de energía y muerte definitiva.|

## 6. Herramientas de IA utilizadas

| Herramienta | Para qué se usó |
|---|---|
| Claude (Anthropic) | Modificar el juego a partir del prototipo: picada más fluida, carroña envenenada de color morado, plumas doradas temporales con datos reales, aro dorado con quiz e impulso y retiro temporal del ranking y de Python.
| ChatGPT (OpenAI) | Análisis y revisión de código, optimización de la interfaz responsiva mediante CSS Grid y Flexbox, implementación de animaciones tridimensionales de caminata, mejora de las transiciones de aterrizaje y despegue, diseño del sistema de consumo energético, gestión de estados del personaje, implementación de la muerte definitiva. |
