# Guía de uso del panel de pedidos

Para quienes atienden los pedidos de PROTENICE. El panel funciona en el teléfono y en la computadora.

## Al empezar el día

1. Abrir el panel e ingresar con el email y la contraseña. Conviene que cada persona tenga su propia cuenta.
2. Tocar cualquier parte de la pantalla: el navegador no permite reproducir sonido hasta ese primer toque. Si el
   botón del sonido dice «Tocá para habilitar el sonido», tocarlo.
3. Revisar que arriba (o en el menú lateral) diga **En vivo**.
4. Si aparece el aviso «La tienda web está cerrada», abrirla desde **Configuración** cuando corresponda.
5. Dejar la pantalla abierta y el dispositivo sin suspender.

En el teléfono, las pantallas que no se ven en la barra de abajo están en **Más**.

Para instalarlo como una aplicación: en el menú del navegador del teléfono, elegir «Agregar a la pantalla de inicio».

## Recibir un pedido

- Un pedido nuevo de la web suena, muestra un aviso y vuelve a sonar cada 30 segundos hasta que alguien lo abra,
  silencie el aviso o lo pase a preparación.
- Aparece en **Pedidos**, en **Nuevos**. Al tocarlo se ven los productos, el cliente, la dirección y las notas.
- Con **Escribir por WhatsApp** se puede confirmar con el cliente.
- Si el pedido llega por teléfono o por mensaje, se carga desde **Nuevo**. Estos pedidos no suenan.

En los pedidos con envío «A coordinar», cargar el costo en **Editar envío o descuento** una vez acordado.

## Preparar

1. Tocar **Preparar** cuando se empieza.
2. Tocar **Marcar listo** cuando está terminado.

**Producción** muestra cuántos potes hay que preparar de cada sabor y tamaño, y se puede imprimir. Desde el detalle de
un pedido se puede **Imprimir ticket**.

Si se avanzó un pedido por error, usar el botón **Volver a…** del detalle. Un pedido entregado ya no se puede cambiar
de estado.

## Cobrar

En el detalle del pedido, en **Pago**, tocar el medio con el que pagó: **Efectivo**, **Transferencia** u **Otro**.
Si se marcó por error, tocar **Marcar como no pagado**.

El panel no cobra: solo registra el pago. Verificar que el dinero haya llegado antes de marcarlo.

## Entregar

Tocar **Marcar entregado** y confirmar. Revisar antes si falta cobrar.

Los pedidos del Club tienen varias entregas. Cada una se marca por separado en **Club**.

## Cancelar

Abrir el pedido, tocar **Cancelar pedido** y confirmar. **No se puede deshacer.** El stock reservado vuelve y se anulan
las entregas pendientes del Club. Avisar al cliente.

## Stock

- En **Stock**, después de producir, escribir la cantidad en el casillero del sabor y tocar **Sumar**.
- Si el número no coincide con lo que hay, tocar **Corregir**, escribir cuánto sumar o restar (por ejemplo, -2) y el
  motivo.
- **Activar control** hace que cada pedido descuente potes y que se rechacen los pedidos cuando no alcanza. Sin control,
  el número es solo informativo.
- Si el panel avisa que no sabe si un cambio se guardó, seguir las indicaciones de la pantalla y revisar el número antes
  de volver a sumar.

Para dejar de ofrecer un sabor o un combo, un dueño puede pausarlo en **Productos**.

## Cerrar la tienda

Solo pueden hacerlo los dueños.

1. Ir a **Configuración**.
2. Revisar el **Mensaje cuando está cerrada**, que es lo que ve el cliente.
3. Tocar **Cerrar pedidos web** y confirmar.
4. Para volver a recibir pedidos, tocar **Abrir pedidos web**.

Mientras está cerrada, un aviso se mantiene en todas las pantallas. Los pedidos cargados a mano siguen funcionando. La
web tarda alrededor de medio minuto en reflejar el cambio. El texto de horarios todavía no se muestra en la web.

## Si no suena

1. Tocar la pantalla y revisar el botón del sonido: tiene que decir «Sonido activado».
2. En **Configuración > Este dispositivo**, tocar **Probar sonido**.
3. Revisar el volumen y que el teléfono no esté en silencio o en «No molestar».
4. Confirmar que la pestaña sigue abierta. Con el teléfono bloqueado o el navegador cerrado, el panel no puede avisar.
5. Recargar la página y volver a tocar la pantalla.

## Si falla la conexión

- **Actualizando cada 10 s**: los pedidos siguen llegando, con algo de demora.
- **Sin conexión** o **Error al actualizar**: la lista puede estar desactualizada. Revisar el wifi o los datos móviles y
  recargar la página.
- Los pedidos de la web se guardan aunque el panel esté sin conexión, y aparecen al recuperarla.
- Si falló al guardar un pedido cargado a mano, volver al formulario y reintentar: no se duplica. No cargarlo de nuevo
  desde cero.
- Ante cualquier otro cambio que haya fallado, revisar el estado actual antes de repetirlo.

## Resumen de ventas

**Resumen** muestra pedidos, ventas, lo cobrado y lo que falta cobrar, por día o por período. Los pedidos cancelados no
cuentan, y los envíos todavía «A coordinar» no están incluidos.

## Costos

Solo lo ven los dueños. En el teléfono está en **Más**.

### Calculadora

Sirve para saber cuánto cuesta hacer un pote de cada sabor y cuánto queda vendiéndolo.

1. Tocar **Agregar** por cada ingrediente o insumo (leche, proteína, pote, etiqueta…).
2. Completar cuánto se pagó, cuánto trae esa compra y cuánto se usa en un pote de 1/4 y en uno de 1/2. Se pueden
   escribir decimales con coma (0,5). Si un tamaño no lo usa, dejar el casillero vacío.
3. En **¿Para qué sabor?** dejar **Todos los sabores** si va en todos, o elegir uno.
4. Elegir el sabor arriba: aparece cuánto **cuesta hacerlo**, el precio de **retiro** y cuánto **queda**.

Cuando cambia un precio, tocar el lápiz del ingrediente y corregirlo. La cuenta se actualiza sola.

### Gastos del mes

Para anotar lo que se gasta (luz, alquiler, compras). Tocar **Agregar gasto** y completar en qué, cuánto y la fecha.
Con las flechas se cambia de mes, y arriba se ve el **total** de ese mes.

Estos gastos no se suman al costo de cada pote: son dos cuentas separadas.

## Sumar una persona al equipo

Un dueño crea primero la cuenta en Supabase (Authentication > Users) y después la agrega por email en
**Configuración > Vendedores**. La pantalla explica los pasos. Cuando alguien deja de atender, desactivar su cuenta
desde la misma lista.
