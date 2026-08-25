// El estado real vive en NotificationsContext (compartido entre la campana del
// header y la pantalla de notificaciones, para que marcar como leída se vea al
// instante en ambos sitios). Este fichero se mantiene como re-export para no
// tocar los imports existentes.
export { useNotifications } from '../context/NotificationsContext';
