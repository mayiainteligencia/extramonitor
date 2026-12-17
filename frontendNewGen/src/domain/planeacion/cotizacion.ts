// Cálculo del borrador de cotización: determinista y en centavos enteros. La IA no participa.
export interface ImportesCotizacion { subtotal: number; iva: number; total: number }

export function calcularImportes(precioUnitario: number, cantidad: number, ivaPct: number): ImportesCotizacion {
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error('La cantidad debe ser un entero mayor que cero');
  if (!Number.isFinite(precioUnitario) || precioUnitario <= 0) throw new Error('El producto no tiene un precio válido');
  const subtotal = Math.round(precioUnitario * 100) * cantidad;
  const iva = Math.round((subtotal * ivaPct) / 100);
  return { subtotal: subtotal / 100, iva: iva / 100, total: (subtotal + iva) / 100 };
}
