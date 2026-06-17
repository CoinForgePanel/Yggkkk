/**
 * NEXUS - Institutional Crypto Trading Platform Utilities
 * Modular UI scripts for toasts, copying, and conversions.
 */

// Toast notification trigger
window.showToast = function(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'flex items-center gap-3 bg-slate-900/95 border border-slate-700/60 backdrop-blur-md p-4 rounded-xl shadow-2xl transition duration-300 transform translate-y-2 opacity-0 max-w-sm pointer-events-auto shrink-0';
  
  // Custom states and colors
  let iconHtml = '';
  if (type === 'success') {
    toast.style.borderLeft = '4px solid #22C55E';
    iconHtml = `<div class="p-1 rounded-full bg-green-500/10 text-green-500"><i data-lucide="check-circle" class="w-5 h-5"></i></div>`;
  } else if (type === 'error') {
    toast.style.borderLeft = '4px solid #EF4444';
    iconHtml = `<div class="p-1 rounded-full bg-red-500/10 text-red-500"><i data-lucide="alert-octagon" class="w-5 h-5"></i></div>`;
  } else if (type === 'warning') {
    toast.style.borderLeft = '4px solid #F5C542';
    iconHtml = `<div class="p-1 rounded-full bg-amber-500/10 text-amber-500"><i data-lucide="alert-triangle" class="w-5 h-5"></i></div>`;
  } else {
    toast.style.borderLeft = '4px solid #D4AF37';
    iconHtml = `<div class="p-1 rounded-full bg-slate-500/10 text-gold-400"><i data-lucide="info" class="w-5 h-5"></i></div>`;
  }

  toast.innerHTML = `
    ${iconHtml}
    <div class="flex-1 text-sm text-slate-100 font-medium">${message}</div>
    <button class="text-slate-400 hover:text-slate-200 transition-colors" onclick="this.parentElement.remove()">
      <i data-lucide="x" class="w-4 h-4"></i>
    </button>
  `;

  container.appendChild(toast);
  
  // Redo Lucide icons inside this node only
  if (window.lucide) {
    window.lucide.createIcons({
      attrs: { class: 'lucide' },
      nameAttr: 'data-lucide'
    });
  }

  // Animate Entrance
  setTimeout(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  }, 10);

  // Auto-dismiss after 4 seconds
  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-[-2px]');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
};

// Clipboard copier helper
window.copyToClipboard = function(text, label = 'Content') {
  navigator.clipboard.writeText(text).then(() => {
    window.showToast(`${label} copied to clipboard!`, 'success');
  }).catch(() => {
    // Fallback input method if navigator fails inside iframe sandbox
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    try {
      document.execCommand('copy');
      window.showToast(`${label} copied to clipboard!`, 'success');
    } catch (err) {
      window.showToast('Failed to copy. Please copy manually.', 'error');
    }
    document.body.removeChild(input);
  });
};

// Formatting helpers
window.formatCurrency = function(val, symbol = '$', decimals = 2) {
  if (isNaN(val)) return '-';
  return symbol + Number(val).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

window.formatCoin = function(val, decimals = 5) {
  if (isNaN(val)) return '-';
  return Number(val).toFixed(decimals);
};

// Safe selector helper
window.$id = function(id) {
  return document.getElementById(id);
};
