import { clearFieldErrors, showFieldErrors } from './api.js';
import { consumeAuthNotice, loginRequest } from './auth.js';

const form = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const submitBtn = document.getElementById('login-submit-btn');
const alertEl = document.getElementById('login-alert');

const ALERT_CLASSES = {
    info: 'bg-blue-50 border border-blue-200 text-blue-800',
    success: 'bg-green-50 border border-green-200 text-green-800',
    warning: 'bg-yellow-50 border border-yellow-300 text-yellow-800',
    error: 'bg-red-50 border border-red-200 text-red-700',
};

function showAlert(message, type = 'info') {
    if (!message) {
        alertEl.className = 'hidden mb-4 p-3 rounded text-sm font-semibold';
        alertEl.textContent = '';
        return;
    }

    const style = ALERT_CLASSES[type] || ALERT_CLASSES.info;
    alertEl.className = `${style} mb-4 p-3 rounded text-sm font-semibold`;
    alertEl.textContent = message;
}

function showRedirectNotice() {
    const notice = consumeAuthNotice();
    if (notice?.message) {
        showAlert(notice.message, notice.type || 'info');
    } else {
        const params = new URLSearchParams(window.location.search);
        const reason = params.get('reason');
        if (reason === 'expired') {
            showAlert('Sesi kamu telah berakhir atau token tidak valid. Silakan login kembali.', 'warning');
        } else if (reason === 'forbidden') {
            showAlert('Akses ditolak (403): Halaman Creator Studio hanya untuk role creator.', 'error');
        } else if (reason === 'unauthorized') {
            showAlert('Silakan login terlebih dahulu untuk mengakses halaman tersebut.', 'warning');
        } else if (reason === 'logout') {
            showAlert('Kamu telah keluar dari FlipPlay.', 'success');
        } else if (reason === 'logout_unverified') {
            showAlert(
                'Sesi lokal dibersihkan, tetapi server tidak dapat dihubungi sehingga pencabutan token di server belum terkonfirmasi.',
                'warning'
            );
        } else if (params.get('registered') === '1') {
            showAlert('Registrasi berhasil! Silakan login dengan akun barumu.', 'success');
        }
    }

    const prefillEmail = sessionStorage.getItem('registeredEmail');
    if (prefillEmail) {
        emailInput.value = prefillEmail;
        sessionStorage.removeItem('registeredEmail');
    }
}

document.querySelectorAll('[data-fill-email]').forEach((btn) => {
    btn.addEventListener('click', () => {
        emailInput.value = btn.dataset.fillEmail || '';
        passwordInput.value = btn.dataset.fillPass || '';
        clearFieldErrors(form);
        showAlert('');
    });
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    showAlert('');

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses login...';

    try {
        await loginRequest(emailInput.value.trim(), passwordInput.value);
        window.location.href = './index.html';
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(form, error.body.errors);
            showAlert('Periksa kembali data login yang kamu masukkan.', 'error');
        } else if (error.status === 401) {
            showAlert(error.message || 'Email atau password salah.', 'error');
        } else {
            showAlert(error.message || 'Gagal melakukan login.', 'error');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
});

showRedirectNotice();
