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
- **Resultado en pesos por posición.** La cartera sigue en dólares al blue de cada fecha. Las posiciones compradas solo en pesos muestran además el resultado en pesos nominales, que es el que informa el banco.
- **Comisiones incluidas.** El costo es lo que se pagó. Brubank calcula su rendimiento sin la comisión (cerca de 0,9 %), así que Platita da un poco menos.

## Fuera de alcance

- Cambios de ratio de CEDEARs: ninguno afecta a las tenencias cargadas (SPY cambió en mayo de 2026, después de la venta). Si uno toca una posición abierta, hay que ajustar las unidades.
- Cuentas que rinden (Lemon pesos, Lemon USDT, Cuenta Max): el saldo entra y sale todo el tiempo y un % sobre lo invertido engaña. Se define aparte.
