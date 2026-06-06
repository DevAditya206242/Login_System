// Toggle between login and register forms
function toggleForms(e) {
  e.preventDefault();
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  
  loginForm.classList.toggle('active');
  registerForm.classList.toggle('active');
  
  // Clear forms
  document.getElementById('login').reset();
  document.getElementById('register').reset();
  document.getElementById('loginError').textContent = '';
  document.getElementById('registerError').textContent = '';
}

function backToLogin(e) {
  e.preventDefault();
  const loginForm = document.getElementById('loginForm');
  const twoFAForm = document.getElementById('twoFAForm');
  
  loginForm.classList.add('active');
  twoFAForm.classList.remove('active');
  
  document.getElementById('twoFA').reset();
  document.getElementById('twoFAError').textContent = '';
}

// Login form submission
document.getElementById('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorDiv = document.getElementById('loginError');
  const successDiv = document.getElementById('loginSuccess');
  
  errorDiv.textContent = '';
  successDiv.textContent = '';
  
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    
    if (data.success) {
      if (data.requiresAuthenticator) {
        // Show 2FA form
        document.getElementById('loginForm').classList.remove('active');
        document.getElementById('twoFAForm').classList.add('active');
      } else {
        successDiv.textContent = 'Login successful! Redirecting...';
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1500);
      }
    } else {
      errorDiv.textContent = data.message || 'Login failed';
    }
  } catch (error) {
    console.error('Login error:', error);
    errorDiv.textContent = 'Network error. Please try again.';
  }
});

// 2FA verification during login
document.getElementById('twoFA').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const code = document.getElementById('twoFACode').value.trim();
  const errorDiv = document.getElementById('twoFAError');
  
  errorDiv.textContent = '';
  
  try {
    const response = await fetch('/api/auth/verify-2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    
    const data = await response.json();
    
    if (data.success) {
      errorDiv.textContent = '';
      errorDiv.classList.remove('error-message');
      errorDiv.classList.add('success-message');
      errorDiv.textContent = 'Verification successful! Redirecting...';
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);
    } else {
      errorDiv.textContent = data.message || '2FA verification failed';
    }
  } catch (error) {
    console.error('2FA error:', error);
    errorDiv.textContent = 'Network error. Please try again.';
  }
});

// Register form submission
document.getElementById('register').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const username = document.getElementById('registerUsername').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  const errorDiv = document.getElementById('registerError');
  const successDiv = document.getElementById('registerSuccess');
  
  errorDiv.textContent = '';
  successDiv.textContent = '';
  
  if (password !== confirmPassword) {
    errorDiv.textContent = 'Passwords do not match';
    return;
  }
  
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, confirmPassword })
    });
    
    const data = await response.json();
    
    if (data.success) {
      successDiv.textContent = data.message;
      document.getElementById('register').reset();
      setTimeout(() => {
        toggleForms({ preventDefault: () => {} });
      }, 2000);
    } else {
      if (data.errors) {
        errorDiv.textContent = data.errors.map(e => e.message).join(', ');
      } else {
        errorDiv.textContent = data.message || 'Registration failed';
      }
    }
  } catch (error) {
    console.error('Registration error:', error);
    errorDiv.textContent = 'Network error. Please try again.';
  }
});
