# Inversiones: fondos comunes y resultado en pesos

## Pregunta

¿Cuánto gano o pierdo en cada CEDEAR y en cada fondo, con precios que se actualicen solos?

## Fuentes (probadas en vivo el 2026-12-30)

- **CEDEARs:** data912, ya integrada. Cotiza en vivo todos los que hay en cartera. No tiene histórico de NU, SPCX, IBIT, ANT, SHOP, PETR3 ni IVE: en el gráfico, esos meses van al costo, como ya hacía la app.
- **Fondos:** ArgentinaDatos.
  - `/v1/finanzas/fci/fondos/{slug}`: valor de hoy y moneda.
  - `/v1/finanzas/fci/fondos/{slug}/historico`: la serie diaria.
  - `valorCuotaparte` viene **cada 1.000 cuotapartes** (la documentación no lo dice; sale de cuotaparte × cantidad ÷ patrimonio = 1.000, y coincide con lo que muestran Brubank y Lemon).
  - El valor llega con uno o más días hábiles de atraso.
  - Piden una consulta cada 3 horas por serie y citar el servicio.
  - La lista completa (`/fondos`) pesa 31 MB: no se usa.

## Decisiones

- **Tipo de activo `fund`.** El activo se guarda con el nombre completo y la clase («SBS Acciones Argentina - Clase A»), porque cada clase tiene otro valor. El slug sale del nombre. Las unidades son cuotapartes.
- **Cada posición en su moneda.** Lo que se compra solo en pesos (CEDEARs, SBS Acciones) se muestra en pesos nominales, como en el banco, y el resultado en dólares al blue de cada compra queda abajo. El fondo en dólares se muestra en dólares. El valor de la cartera y el resumen también van primero en pesos nominales, igual que el gráfico.
- **Tarjetas de posiciones.** Cerradas muestran cuánto vale y cuánto se gana (en pesos, en dólares y hoy). Al tocarlas se abre el resto: lo pagado, el promedio por unidad, el precio, la fuente y el precio manual. Una posición sin precio aparece abierta.
- **Palabras simples.** «Vas ganando» y «Pagaste» en lugar de «resultado sin realizar» e «invertido».
- **Solo lo que tenés hoy.** La página no muestra lo ganado en ventas ni los activos ya vendidos. El gráfico compara, cada mes, lo que tenías con lo que te había costado: su último punto coincide con «Vas ganando». Las ventas siguen en «Compras y ventas», que es el registro.
- **Torta «Cómo se reparte».** Cuánto pesa cada inversión en la cartera, a su valor de hoy en pesos. Usa el mismo componente que la de Gastos.
- **Rendimiento contra el dólar.** El gráfico suma la línea «Si hubieras comprado dólares»: lo pagado en cada compra, pasado a dólares al blue de ese día y valuado al blue de cada mes. Arranca visible y se oculta con «vs. dolarizado», como en Patrimonio. El último punto da el mismo resultado en dólares que la tarjeta de arriba.
- **Desde cuándo.** El resultado de cada posición cuenta desde que se compró lo que todavía se tiene. Si se vendió todo y se volvió a comprar, arranca de nuevo. El detalle muestra la fecha de esa primera compra.
- **Sin comisiones.** El costo y el resultado no cuentan la comisión (cerca de 0,9 %), igual que Brubank. Se guarda aparte, en `investments.fee` (migración 009); `total_amount` la sigue incluyendo, como en el historial del banco.

## Fuera de alcance

- Cambios de ratio de CEDEARs: ninguno afecta a las tenencias cargadas (SPY cambió en mayo de 2026, después de la venta). Si uno toca una posición abierta, hay que ajustar las unidades.

## Cuentas que rinden

Los pesos y USDT de Lemon y la Cuenta Max van en su propia sección dentro de Inversiones, después de las posiciones.

- **Sin porcentaje sobre lo invertido:** el saldo entra y sale todos los días. Se muestra saldo, ganado, TNA y lo que paga por mes a esa tasa.
- **Carga a mano** (tabla `yield_accounts`, migración 008): se actualiza cuando uno quiere, por ejemplo con el cierre del mes. El formulario acepta montos como los escribe Brubank (`123.456,78`) y como los escribe Lemon (`1,234,567.92`).
- **Suman al valor de la cartera**, a la torta y al porcentaje de cada posición. No entran en «Vas ganando» ni en «Pagaste», que comparan contra un costo, ni en el gráfico de rendimiento, porque solo se conoce su saldo de hoy. En el patrimonio ya están, dentro de los cierres.
- No entran en la exportación de datos, igual que los precios manuales.
