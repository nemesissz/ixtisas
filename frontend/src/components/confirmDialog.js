import Swal from 'sweetalert2';

export const confirmDialog = async (message) => {
  const result = await Swal.fire({
    title: 'Əminsiniz?',
    text: message,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33',
    confirmButtonText: 'Bəli',
    cancelButtonText: 'Xeyr'
  });
  return result.isConfirmed;
};
