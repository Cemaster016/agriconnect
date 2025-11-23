// Authentication JavaScript

// Redirect if already authenticated
if (window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html')) {
    utils.redirectIfAuthenticated();
}

// Registration Form Handler
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const fullName = document.getElementById('fullName').value.trim();
        const email = document.getElementById('email').value.trim();
        const phone = document.getElementById('phone').value.trim();
        const location = document.getElementById('location').value.trim();
        const userRole = document.getElementById('userRole').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const registerBtn = document.getElementById('registerBtn');

        // Validation
        if (!fullName || !email || !phone || !location || !userRole || !password) {
            utils.showAlert('Please fill in all required fields', 'danger');
            return;
        }

        if (!utils.isValidEmail(email)) {
            utils.showAlert('Please enter a valid email address', 'danger');
            return;
        }

        if (!utils.isValidPhone(phone)) {
            utils.showAlert('Please enter a valid phone number', 'danger');
            return;
        }

        if (password.length < 6) {
            utils.showAlert('Password must be at least 6 characters long', 'danger');
            return;
        }

        if (password !== confirmPassword) {
            utils.showAlert('Passwords do not match', 'danger');
            return;
        }

        // Disable button and show loading
        registerBtn.disabled = true;
        registerBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span> Creating Account...';

        try {
            const { response, data } = await utils.apiRequest('/auth/register', {
                method: 'POST',
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    phone: phone,
                    location: location,
                    user_role: userRole,
                    password: password
                })
            });

            if (response.ok && data.success) {
                // Save authentication data
                utils.saveAuthData(data.data.token, data.data.user);

                // Show success message
                utils.showAlert('Registration successful! Redirecting...', 'success');

                // Redirect to dashboard after 1.5 seconds
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1500);
            } else {
                // Handle errors
                const errorMessage = data.message || 'Registration failed. Please try again.';
                utils.showAlert(errorMessage, 'danger');
                registerBtn.disabled = false;
                registerBtn.innerHTML = '<i class="bi bi-person-check"></i> Create Account';
            }
        } catch (error) {
            utils.showAlert('Network error. Please check your connection and try again.', 'danger');
            registerBtn.disabled = false;
            registerBtn.innerHTML = '<i class="bi bi-person-check"></i> Create Account';
        }
    });
}

// Login Form Handler
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const loginBtn = document.getElementById('loginBtn');

        // Validation
        if (!email || !password) {
            utils.showAlert('Please enter both email and password', 'danger');
            return;
        }

        if (!utils.isValidEmail(email)) {
            utils.showAlert('Please enter a valid email address', 'danger');
            return;
        }

        // Disable button and show loading
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span> Logging in...';

        try {
            const { response, data } = await utils.apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            if (response.ok && data.success) {
                // Save authentication data
                utils.saveAuthData(data.data.token, data.data.user);

                // Show success message
                utils.showAlert('Login successful! Redirecting...', 'success');

                // Redirect to dashboard after 1 second
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            } else {
                // Handle errors
                const errorMessage = data.message || 'Login failed. Please check your credentials.';
                utils.showAlert(errorMessage, 'danger');
                loginBtn.disabled = false;
                loginBtn.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> Login';
            }
        } catch (error) {
            utils.showAlert('Network error. Please check your connection and try again.', 'danger');
            loginBtn.disabled = false;
            loginBtn.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> Login';
        }
    });
}

// Password visibility toggle (if needed)
function togglePasswordVisibility(inputId) {
    const input = document.getElementById(inputId);
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}
