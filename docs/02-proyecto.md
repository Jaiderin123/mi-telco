# 02 · El proyecto: "Mi Telco" — portal de autogestión

Portal pequeño donde un cliente de telefonía móvil ve **sus datos** y **su consumo** (datos y minutos) por línea,
típico de los portales de autogestión de operadores móviles.

> 📌 Este documento es la **visión general**. Los contratos exactos, datos semilla, textos de UI y reglas detalladas
> están en la **[especificación (12)](12-especificacion.md)**, que manda ante cualquier diferencia.

## Alcance

### MVP (obligatorio)

| # | Componente | Puerto | Responsabilidad |
|---|---|---|---|
| 1 | `ms-clientes` | 9001 | Datos del cliente |
| 2 | `ms-lineas` | 9002 | Líneas y consumo del cliente (**lento a propósito**: 0–4 s aleatorio) |
| 3 | `bff-consumo` | 8081 | Compone cliente + líneas para la pantalla "Mi Consumo"; resiliente |
| 6 | `shell` | 4200 | App host: header, menú, rutas |
| 7 | `mf-consumo` | 4201 | Remote "Mi Consumo" |

### Extensión (si sobra tiempo)

| Componente | Puerto | Responsabilidad |
|---|---|---|
| `ms-facturas` | 9003 | Facturas del cliente |
| `bff-facturacion` | 8082 | Compone cliente + facturas |
| `mf-facturas` | 4202 | Remote "Mis Facturas" |

## Historias de usuario

1. **Como cliente**, quiero ver mi nombre y documento al entrar a "Mi Consumo", para confirmar que es mi cuenta.
2. **Como cliente**, quiero ver cada una de mis líneas con su plan y una **barra de % de datos usados**, para saber cuánto me queda.
3. **Como cliente**, si el consumo no está disponible, quiero ver **un aviso amigable** y al menos mis datos personales,
   en lugar de una pantalla de error.

Criterio de aceptación clave (la "respuesta degradada"): **si `ms-lineas` tarda más de 2 s o falla, la pantalla igual carga**.

## Contratos de API

### `ms-clientes` — `GET /clientes/{id}`

```json
{ "id": "1", "nombre": "Ana Quispe", "documento": "45879632", "email": "ana.quispe@mitelco.dev" }
```

- `404` → `ProblemDetail` si no existe.

### `ms-lineas` — `GET /clientes/{id}/lineas`

```json
[
  { "numero": "987654321", "tipo": "POSTPAGO", "plan": "Postpago Ilimitado 69.90", "datosUsadosGB": 18.5, "datosTotalesGB": 40.0, "minutosUsados": 320 },
  { "numero": "912345678", "tipo": "PREPAGO", "plan": "Prepago Recarga 10", "datosUsadosGB": 2.1, "datosTotalesGB": 3.0, "minutosUsados": 45 }
]
```

- Retraso aleatorio de **0 a 4 s** en cada llamada (simula servicio lento).
- Cliente sin líneas → `[]`.

### `bff-consumo` — `GET /bff/consumo/{clienteId}`

Respuesta **pensada para la pantalla** (no es un "proxy" de los microservicios):

**Caso normal**
```json
{
  "cliente": { "id": "1", "nombre": "Ana Quispe", "documentoEnmascarado": "****9632" },
  "consumoDisponible": true,
  "mensaje": null,
  "lineas": [
    { "numero": "987654321", "tipo": "POSTPAGO", "plan": "Postpago Ilimitado 69.90", "datosUsadosGB": 18.5,
      "datosTotalesGB": 40.0, "porcentajeDatosUsados": 46.3, "minutosUsados": 320 }
  ]
}
```

**Caso degradado** (ms-lineas lento / caído / circuito abierto)
```json
{
  "cliente": { "id": "1", "nombre": "Ana Quispe", "documentoEnmascarado": "****9632" },
  "consumoDisponible": false,
  "mensaje": "Tu consumo no está disponible en este momento. Inténtalo en unos minutos.",
  "lineas": []
}
```

**Errores**
- Cliente no existe → `404` con `ProblemDetail` (no se degrada: sin cliente no hay pantalla).
- `ms-clientes` caído → `503` con `ProblemDetail` (es dependencia **crítica**).

> 💡 Distinción clave del diseño: **dependencia crítica** (clientes → si falla, error) vs **dependencia
> no crítica** (líneas → si falla, respuesta degradada).

## Datos en memoria (semilla)

4 clientes (uno sin líneas, uno con una línea al 95 %, uno con un plan solo de voz) y el id `99` para probar el 404.
Tabla completa con el porcentaje esperado de cada línea en [12 §4](12-especificacion.md#4-datos-semilla-idénticos-en-todos-los-servicios).

## Reglas de negocio (viven en el dominio)

- `porcentajeDatosUsados = datosUsadosGB / datosTotalesGB * 100`, redondeado a 1 decimal, **acotado a 0–100**.
- Si `datosTotalesGB == 0` → porcentaje `0` (evita división por cero).
- Umbral visual (frontend): `< 70 %` normal, `70–89 %` advertencia, `≥ 90 %` crítico.
