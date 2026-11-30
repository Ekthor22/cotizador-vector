# Cotizador Vector

App Android de cotización comercial de **Grupo Vector**: es el cotizador del Dashboard Vector como app independiente para el celular. Se instala como app (PWA), funciona sin conexión y genera los PDF en el mismo teléfono.

## Qué hace

| Sección | Contenido |
|---|---|
| **Cliente** | Búsqueda por nombre, RUT, comuna o vendedor. Muestra RUT, dirección, lista de precios que le corresponde (LP01 / LP07), vendedor, deuda total y vencida, y la fecha de su última compra. Lista los **precios de última compra del año** por SKU (fecha, factura, cantidad, precio; en perfil Gerencia también costo y margen) con la variación contra la lista vigente. |
| **Producto** | Búsqueda por código o descripción. La ficha del SKU tiene precios LP01 / LP07 / LP Base / Cadenas, clase ABCD, stock (disponible, físico, reservado, OC y ETA), rotación de 90 días, unidades por pallet, y la última compra del cliente y de la compañía. En perfil Gerencia también muestra costo base, costo de inventario, reposición y planta, precio piso 35% y **costo manual / nuevo costo**. |
| **Línea** | Lista de precios, cantidad en UM o **en pallets**, descuento % o precio manual. Calcula en vivo el precio, el subtotal, el margen (o la clase ABCD) y la comparación con la última compra, y muestra las alertas: bajo piso, clase C con descuento, clase D, stock insuficiente y pallet incompleto. |
| **Cotización** | Encabezado (N°, validez, OC, observaciones, descuento global), líneas editables y totales (neto, IVA, total). **Margen de la cotización**: mix %, margen $, margen cedido vs lista, descuento adicional máximo sin bajar del piso y barra de mix ABCD. Además: **descuento por política** (tramos por monto, fidelidad, pago contado y tope del 35%), **autorización** (mix A/B, revisión con Gerencia General y clase D) y **margen del vendedor** (venta y margen del mes, con y sin la cotización, % de la meta y mes a mes). |
| **PDF** | **Vendedor**: cotización con precios y clase ABCD, sin costos ni márgenes. **Para el cliente**: igual, sin ABCD. **Gerencia** (uso interno): KPI de margen, autorización, líneas con costo, piso, margen % y $, precio de última compra, margen del vendedor y efecto en el margen del subgrupo. Se comparten por WhatsApp o correo desde el menú de Android. |
| **Más** | Carga del archivo de datos, historial de cotizaciones (abrir, copiar, borrar), datos del emisor para el PDF, costos manuales activos y vista "como vendedor". |

## Reglas que aplica (política comercial)

- Piso de margen **35%**, sobre el precio de venta. Es una referencia y no cambia el precio cotizado.
- **ABCD**: A ≥44% · B ≥35% · C ≥25% · D <25%. La clase C va a precio lista, sin descuentos. La clase D requiere autorización de Gerencia General.
- **Descuento por monto** (con facturas al día): <$0,5 MM 2% · $0,5–2 MM 3% · $2–5 MM 5% · $5–10 MM 8% · ≥$10 MM 10%. Suma +1 por fidelidad y +2 por pago contado, con un máximo de 13%. Si el descuento deja el mix bajo 35%, se baja hasta el mayor que mantiene el 35%. Si el cliente tiene deuda vencida, no hay descuento.
- **Mix bajo clase B en operaciones sobre $5 MM**: se revisa con Gerencia General.
- **Costo base**: el costo manual, si hay uno. Si no, el mayor entre el costo real de 90 días y el de reposición; si no hay ninguno, el costo de inventario.

## Datos (no están en este repositorio)

Los costos, márgenes y clientes **no se suben a GitHub**. Funciona así:

1. En el **Dashboard Vector (v324 o superior)**, en la pestaña Cotizador, se toca **📱 Datos Cotizador Android**.
2. Se elige el perfil:
   - **Gerencia**: con costos y margen.
   - **Vendedor**: sin costos ni márgenes, solo ABCD. Se puede limitar a la cartera de un vendedor.
3. El archivo `cotizador_vector_datos_….json` se pasa al teléfono por WhatsApp, Drive, correo o cable. La app también lo lee comprimido (.zip, .gz) y dentro del `winmail.dat` que genera Outlook cuando el correo sale en texto enriquecido.
4. En la app: **Más → Cargar archivo de datos**. Atajo: en WhatsApp, Gmail o Drive, mantén presionado el archivo → **Compartir → Cotizador** (no hace falta guardarlo antes). Queda guardado solo en el teléfono (IndexedDB) hasta que se cargue uno nuevo.

El archivo incluye SKU (precios, ABCD, stock, OC/ETA, pallets, rotación y última venta), clientes (lista LP01/LP07 según región y vendedor, deuda), última compra del año por cliente y SKU, venta y margen por vendedor (mes y año) con su meta, y el margen del mes por subgrupo del canal Ferretería.

## Instalar en el celular

Abre **https://ekthor22.github.io/cotizador-vector/** en Chrome para Android y toca **Instalar app** (o, en el menú ⋮, *Instalar aplicación*). Queda como app en el inicio y funciona sin conexión.

## Desarrollo

HTML, CSS y JavaScript sin dependencias ni compilación.

- `index.html`: interfaz.
- `app.js`: pantallas y estado.
- `core.js`: cálculos y reglas comerciales; se puede probar en Node.
- `docs.js`: PDF Vendedor y Gerencia.
- `pdf.js`: generador PDF vectorial propio (Helvetica, tildes y ñ), sin librerías externas.
- `sw.js`: funcionamiento sin conexión.

Para probarlo en el PC: `python -m http.server` en la carpeta y abrir `http://localhost:8000`.
