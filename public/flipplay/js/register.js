import { clearFieldErrors, showFieldErrors } from './api.js';
import { registerRequest, setAuthNotice } from './auth.js';

const form = document.getElementById('register-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const submitBtn = document.getElementById('register-submit-btn');
const alertEl = document.getElementById('register-alert');

const ALERT_CLASSES = {
    info: 'bg-blue-50 border border-blue-200 text-blue-800',
    success: 'bg-green-50 border border-green-200 text-green-800',
    error: 'bg-red-50 border border-red-200 text-red-700',
};

function showAlert(message, type = 'error') {
    if (!message) {
        alertEl.className = 'hidden mb-4 p-3 rounded text-sm font-semibold';
        alertEl.textContent = '';
        return;
    }

    const style = ALERT_CLASSES[type] || ALERT_CLASSES.error;
    alertEl.className = `${style} mb-4 p-3 rounded text-sm font-semibold`;
    alertEl.textContent = message;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    showAlert('');

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mendaftarkan akun...';

    try {
        const email = emailInput.value.trim();
        await registerRequest({
            name: nameInput.value.trim(),
            email,
            password: passwordInput.value,
        });

        sessionStorage.setItem('registeredEmail', email);
        setAuthNotice(
            'Registrasi berhasil! Silakan login menggunakan akun yang baru kamu buat.',
            'success'
        );
        window.location.href = './login.html?registered=1';
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(form, error.body.errors);
            showAlert('Registrasi gagal. Periksa pesan validasi di bawah setiap kolom.', 'error');
        } else {
            showAlert(error.message || 'Terjadi kesalahan saat registrasi.', 'error');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
});
