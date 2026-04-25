# Deditos DJ MVP

PoC local para controlar un motor musical interno con la geometria que forman las puntas de los dedos frente a la camara.

## Stack

- `Vite + TypeScript`
- `@mediapipe/tasks-vision` para hand landmarks
- `Tone.js` para audio interno
- `Canvas 2D` para overlay, poligono y debug visual

## Flujo actual

1. Webcam en modo selfie.
2. Deteccion de una mano.
3. Extraccion de las puntas de los dedos.
4. Ordenacion angular para formar el poligono.
5. Calculo de metricas:
   - area
   - perimetro
   - centroide
   - spread
   - rotacion
   - irregularidad
   - velocidad
6. Mapping a un `control bus` abstracto.
7. Aplicacion de esos controles a un motor de audio interno.

## Controles musicales del MVP

- `area -> filterCutoff`
- `centroidX -> balance drums/synth`
- `spread -> bassLevel`
- `centroidY -> fxWet`
- `speed -> stutterAmount`

## Scripts

```bash
npm install
npm run dev
```

Luego abre `http://localhost:5173`.

## Notas

- El audio necesita una interaccion del usuario para arrancar. Usa el boton `Activar audio`.
- La camara necesita permiso del navegador.
- El modelo de MediaPipe se descarga desde la URL oficial de Google en tiempo de ejecucion.
- El video se muestra en espejo para que el gesto resulte mas natural.

## Siguiente paso previsto

Cuando este MVP quede afinado, la idea es mantener intactas las capas de tracking y mapping y cambiar solo la salida:

- hoy: `audio interno`
- despues: `Waveform Free` via MIDI
