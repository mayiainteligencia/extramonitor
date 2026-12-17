# Modelo de dominio y datos

Cubre la sección 8 de la plantilla MAYiA. Fuente: `frontendNewGen/src/domain/planeacion/types.ts` y `frontendNewGen/src/infrastructure/planeacion/mock.json`. **Todo son datos de muestra** (`meta.fuentes: ["simulado"]`).

El código no define clases de dominio: son interfaces TypeScript y funciones puras. Por eso se usa `erDiagram` y no `classDiagram`.

## Procedencia de cada dato

Casi todos los registros llevan `origen`:

| Valor | Significado |
|---|---|
| `real` | Vendría de un sistema ya conectado. **Ningún registro de esta rama lo es.** |
| `importado` | Conciliado desde esas fuentes. |
| `simulado` | Dato de ejemplo para la demo. |
| `declarado` | Cifra que la empresa reporta de palabra, sin verificar; nunca se trata como dato real. |

Los registros que crea el usuario durante la demo (borradores de cotización, vales de almacén, cambios de estatus) se guardan como cambios en `localStorage` (clave versionada `…:overrides:v2`) y se descartan con «Restablecer demo».

## Ventas y servicio

```mermaid
erDiagram
  CLIENTE ||--o{ LEAD : "puede originar"
  CLIENTE ||--o{ EQUIPO : "es dueño de"
  CLIENTE ||--o{ SOLICITUD : hace
  CLIENTE ||--o{ COTIZACION : recibe
  CLIENTE ||--o{ ORDEN_TRABAJO : contrata
  EQUIPO ||--o{ ORDEN_TRABAJO : "entra a servicio"
  COTIZACION ||--o{ ITEM_COTIZACION : contiene
  PRODUCTO ||--o{ ITEM_COTIZACION : "se cotiza en"
  ORDEN_TRABAJO ||--o{ HALLAZGO : registra
  ORDEN_TRABAJO ||--o{ TRABAJO_ADICIONAL : genera
  ORDEN_TRABAJO |o--o| COTIZACION : "puede partir de"
  COTIZACION {
    string id PK
    string estatus "Borrador|Enviada|Aceptada|Rechazada|Vencida"
    number total "sin IVA"
    number margenPrevistoPct
    boolean validaInventario
  }
  PRODUCTO {
    string codigo "p. ej. ROD-0003"
    string categoria "Refaccion|Llanta|Equipo"
    number precio
    number costoUnitario
    number disponible
    number stockMinimo
  }
  ORDEN_TRABAJO {
    string estatus "Abierta a Facturada"
    string responsable
    date fechaCierreEstimada
  }
  TRABAJO_ADICIONAL {
    number monto
    string estatus "Pendiente|Autorizado|Rechazado"
  }
```

## Inventario, pedidos, renta y cobranza

```mermaid
erDiagram
  PRODUCTO ||--o{ MOVIMIENTO_INVENTARIO : "tiene"
  PRODUCTO ||--o{ PEDIDO_SEGUIMIENTO : "se pide en"
  CLIENTE ||--o{ PEDIDO_SEGUIMIENTO : hace
  MONTACARGAS_RENTA ||--o{ CONTRATO_RENTA : "se renta con"
  CLIENTE ||--o{ CONTRATO_RENTA : firma
  MONTACARGAS_RENTA ||--o{ MANTENIMIENTO : recibe
  EQUIPO ||--o{ MANTENIMIENTO : recibe
  ORDEN_TRABAJO ||--o{ FACTURA : "se factura en"
  CONTRATO_RENTA ||--o{ FACTURA : "se factura en"
  ORDEN_TRABAJO ||--o{ COSTO : acumula
  CONTRATO_RENTA ||--o{ COSTO : acumula
  MOVIMIENTO_INVENTARIO {
    string tipoMovimiento "Entrada|Salida|Ajuste|Comprometido"
    number cantidad
    number existenciaResultante
  }
  PEDIDO_SEGUIMIENTO {
    string estatus "Cotizacion a Facturado|Cancelado"
    number anticipo
    number saldo
    date fechaCompromiso
  }
  FACTURA {
    string estatus "Pendiente|Validada|Enviada|Pagada|Rechazada"
    number importe
    date fechaVencimiento
  }
  CONTRATO_RENTA {
    string estatus "Activo|Proximo a vencer|Vencido|Cerrado"
    number montoMensual
  }
```

Colecciones sueltas de `mock.json`: `parametros` (margen de venta, IVA, tipo de cambio, familias por prefijo de código, reglas de estatus de pedido), `tarifarioRenta` (tarifa por día, semana y mes por modelo), `tarifarioPrensado` (precio por medida de llanta), `versiones` (autorizaciones en revisión) y `solicitudes`. Conteo actual: 14 clientes, 8 leads, 12 equipos de clientes, 88 productos, 6 cotizaciones, 24 pedidos, 7 órdenes, 48 movimientos de inventario, 8 montacargas de renta, 5 contratos, 5 mantenimientos y 5 facturas.

Convenciones del código de producto: tres letras de familia y cuatro dígitos (`ROD-0003`); la regex de `npm run indexar` exige `^[A-Z]{3}-\d{4}$`. Los prefijos válidos son `FIL, GAS, ENC, ELE, MOT, TRA, HID, FRE, ROD, SEG, LLA, MON, GEN`.

## Roles y secciones

Definidos en `domain/navegacion/secciones.ts` y `domain/auth/types.ts`. El menú de cada rol decide también qué consultas del asistente puede hacer (`consultasPermitidas`).

| Sección | Dirección | Comercial | Servicio | Inventarios | Administración |
|---|:-:|:-:|:-:|:-:|:-:|
| Dashboard ejecutivo | ✔ | | | | |
| CRM inteligente | ✔ | ✔ | | | |
| Cotizador visual | ✔ | ✔ | | ✔ | |
| Órdenes y servicio técnico | ✔ | ✔ | ✔ | | |
| Inventarios y compras | ✔ | | | ✔ | |
| Renta y mantenimiento | ✔ | ✔ | ✔ | | |
| Facturación y rentabilidad | ✔ | | | | ✔ |
| Datos e integración | ✔ | | | | ✔ |
| Widgets (galería de componentes) | ✔ | ✔ | ✔ | ✔ | ✔ |

Costos y márgenes (`puedeVerCostos`): Dirección, Inventarios y Administración. La ubicación en almacén solo aparece a quien tiene la sección de Inventarios.

## Consultas del asistente

19 consultas en `application/asistente/catalogoConsultas.ts`. Cada una tiene `id`, `descripcion` (lo que lee el modelo), `destino` (sección a la que enlaza) y la función que arma las filas; `margenes` además exige `requiereCostos`.

`stock-bajo`, `existencias`, `pedidos-espera`, `pedidos-abiertos`, `ordenes-taller`, `rentas-por-vencer`, `montacargas-disponibles`, `mantenimientos`, `cobranza`, `prospectos`, `margenes`, `historial-equipo`, `equipos-cliente`, `movimientos`, `trabajos-adicionales`, `tarifas-renta`, `precio-prensado`, `cotizaciones`, `facturacion`.

Límite conocido: no hay filtro por fecha. Las consultas de movimientos y facturación declaran el periodo que cubren y avisan si se pidió un periodo que no se pudo filtrar.

## Observaciones sobre el modelo

- **Dinero:** los importes son `number` en pesos. Los cálculos de cotización se hacen en centavos enteros (`calcularImportes`), pero se almacenan en pesos de punto flotante. Pasar a centavos enteros o `numeric(18,2)` es requisito para L1.
- **Estatus de factura:** el tipo admite `Pendiente, Validada, Enviada, Pagada, Rechazada`; la muestra solo usa `Pagada`, `Validada` y `Pendiente`. El asistente no los llama «emitidas». Falta confirmar con el cliente qué significa cada uno.
- **Tipos con el nombre del cliente:** algunos identificadores y comentarios de `types.ts` aún llevan el nombre real de la empresa. La documentación lo evita; el código no se modificó.
