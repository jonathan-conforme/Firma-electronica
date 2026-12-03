import Swal from 'sweetalert2';

// Instancia base reusable para notificaciones tipo Toast
const ToastMixin = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timerProgressBar: true,
    didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer);
        toast.addEventListener('mouseleave', Swal.resumeTimer);
    }
});

export const toast = {
    success(message) {
        return ToastMixin.fire({
            icon: 'success',
            title: message,
            timer: 3000,
        });
    },

    error(message) {
        return ToastMixin.fire({
            icon: 'error',
            title: message,
            timer: 4000,
        });
    },

    // Puedes agregar fácilmente otros tipos si los necesitas
    info(message) {
        return ToastMixin.fire({
            icon: 'info',
            title: message,
            timer: 3000,
        });
    },

    warning(message) {
        return ToastMixin.fire({
            icon: 'warning',
            title: message,
            timer: 3000,
        });
    }
};

export const confirm = ({
    title = '¿Estás seguro?',
    text = 'Esta acción no se puede deshacer.',
    confirmButtonText = 'Sí, eliminar',
    cancelButtonText = 'Cancelar',
    icon = 'warning'
} = {}) => {
    return Swal.fire({
        title,
        text,
        icon,
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText,
        cancelButtonText,
        reverseButtons: true,
    });
};
