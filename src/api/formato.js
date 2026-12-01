// Traducciones entre lo que devuelve la API (ENVIADA, CANCELADA...) y lo que muestra la pantalla.
export const ESTADOS_SOLICITUD = {
  ENVIADA: 'Enviada',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  ENTREGADA: 'Entregada',
  DEVUELTA: 'Devuelta',
  CANCELADA: 'Retirada', // el estudiante retiró su solicitud
};

export function haceTiempo(iso) {
  const minutos = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutos < 2) return 'Ahora';
  if (minutos < 60) return 'hace ' + minutos + ' min';
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return 'hace ' + horas + ' h';
  return 'hace ' + Math.floor(horas / 24) + ' d';
}
