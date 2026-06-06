// Load user data and 2FA status
async function loadUserData() {
  try {
    const response = await fetch('/api/auth/user');
    const data = await response.json();
    
    if (data.success) {
      const user = data.user;
      document.getElementById('displayUsername').textContent = user.username;
      document.getElementById('displayEmail').textContent = user.email;
      
      const statusSpan = document.getElementById('display2FAStatus');
      if (user.twoFAEnabled) {
        statusSpan.textContent = '✅ Enabled';
        statusSpan.className = 'status-badge enabled';
        displayDisable2FAOption();
      } else {
        statusSpan.textContent = '❌ Disabled';
        statusSpan.className = 'status-badge disabled';
        displayEnable2FAOption();
      }
    }
  } catch (error) {
    console.error('Error loading user data:', error);
  }
}

function displayEnable2FAOption() {
  const twoFAStatus = document.getElementById('twoFAStatus');
  twoFAStatus.innerHTML = `
    <p>Two-factor authentication is not enabled on your account.</p>
    <button onclick="initiateEnable2FA()" class="btn btn-primary">Enable 2FA</button>
  `;
}

function displayDisable2FAOption() {
  const twoFAStatus = document.getElementById('twoFAStatus');
  twoFAStatus.innerHTML = `
    <p>Two-factor authentication is enabled on your account.</p>
    <button onclick="openModal('disable2FAModal')" class="btn btn-danger">Disable 2FA</button>
  `;
}

// Initiate 2FA setup
async function initiateEnable2FA() {
  try {
    const response = await fetch('/api/auth/enable-2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    
    if (data.success) {
      document.getElementById('qrCode').src = data.qrCode;
      document.getElementById('secretCode').textContent = data.secret;
      
      const backupCodesList = document.getElementById('backupCodesList');
      backupCodesList.innerHTML = data.backupCodes
        .map(code => `<div class="backup-code">${code}</div>`)
        .join('');
      
      document.getElementById('qrCodeContainer').style.display = 'block';
      document.getElementById('backup-codes').style.display = 'block';
      document.getElementById('verify2FASetup').style.display = 'block';
      
      openModal('enable2FAModal');
    }
  } catch (error) {
    console.error('Error initiating 2FA:', error);
    alert('Failed to initiate 2FA setup');
  }
}

// Verify 2FA setup
document.getElementById('verify2FASetup')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const code = document.getElementById('verify2FACode').value.trim();
  const errorDiv = document.getElementById('verify2FAError');
  
  errorDiv.textContent = '';
  
  try {
    const response = await fetch('/api/auth/verify-2fa-setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert('2FA enabled successfully!');
      closeModal('enable2FAModal');
      document.getElementById('verify2FASetup').reset();
      loadUserData();
    } else {
      errorDiv.textContent = data.message || 'Verification failed';
    }
  } catch (error) {
    console.error('2FA verification error:', error);
    errorDiv.textContent = 'Network error. Please try again.';
  }
});

// Disable 2FA
document.getElementById('disable2FA')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const code = document.getElementById('disable2FACode').value.trim();
  const errorDiv = document.getElementById('disable2FAError');
  
  errorDiv.textContent = '';
  
  try {
    const response = await fetch('/api/auth/disable-2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    
    const data = await response.json();
    
    if (data.success) {
      alert('2FA disabled successfully');
      closeModal('disable2FAModal');
      document.getElementById('disable2FA').reset();
      loadUserData();
    } else {
      errorDiv.textContent = data.message || 'Disabling failed';
    }
  } catch (error) {
    console.error('Error disabling 2FA:', error);
    errorDiv.textContent = 'Network error. Please try again.';
  }
});

// Modal functions
function openModal(modalId) {
  document.getElementById(modalId).style.display = 'block';
}

function closeModal(modalId) {
  document.getElementById(modalId).style.display = 'none';
}

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
  try {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    
    if (data.success) {
      window.location.href = '/';
    }
  } catch (error) {
    console.error('Logout error:', error);
    alert('Logout failed');
  }
});

// Utility functions
function copyToClipboard() {
  const secret = document.getElementById('secretCode').textContent;
  navigator.clipboard.writeText(secret).then(() => {
    alert('Secret copied to clipboard!');
  });
}

function copyBackupCodes() {
  const codes = Array.from(document.querySelectorAll('.backup-code'))
    .map(el => el.textContent)
    .join('\n');
  navigator.clipboard.writeText(codes).then(() => {
    alert('Backup codes copied to clipboard!');
  });
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
  if (event.target.classList.contains('modal')) {
    event.target.style.display = 'none';
  }
});

// Load user data on page load
document.addEventListener('DOMContentLoaded', loadUserData);
