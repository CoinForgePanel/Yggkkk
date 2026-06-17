/**
 * NEXUS - Institutional Crypto Trading Platform Application Orchestration
 * Real-time order books, mock candlestick engines, modals, and reactive views.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- INITIALIZE SYSTEM ---
  let STATE = window.getNexusState();
  let latestCandlePrice = 67420.50; // BTC starting point

  // Map symbols to default prices for instantaneous switching
  const SYMBOL_PRICES = {
    'BTC/USDT': 67420.50,
    'ETH/USDT': 3512.25,
    'SOL/USDT': 178.60,
    'BNB/USDT': 585.10,
    'XRP/USDT': 0.5840,
    'ADA/USDT': 0.4850,
    'LINK/USDT': 16.45,
    'DOGE/USDT': 0.1420
  };

  // Switch to correct symbol and reload prices
  function selectActiveSymbol(symbol) {
    STATE.currentSymbol = symbol;
    latestCandlePrice = SYMBOL_PRICES[symbol] || 50.0;
    
    // Update Trade Page specific title elements
    const pEls = document.querySelectorAll('.active-symbol-label');
    pEls.forEach(el => el.textContent = symbol);

    // Update prices inside inputs
    const priceInput = document.getElementById('trade-price-input');
    if (priceInput) priceInput.value = latestCandlePrice.toFixed(2);

    window.saveNexusState(STATE);
    drawCandles();
    updateTradeStats();
    window.showToast(`Switched active book to ${symbol}`, 'info');
  }

  // --- UTC SYSTEM CLOCK & TICKER SIMULATION ---
  function initClockAndTickers() {
    // Current UTC status
    setInterval(() => {
      const clock = document.getElementById('utc-clock');
      if (clock) {
        const d = new Date();
        clock.textContent = d.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
      }
    }, 1000);

    // Real-time market data updates (Simulating Binance order matches)
    setInterval(() => {
      if (!STATE.isLoggedIn) return;

      // Update current active symbol price up or down randomly by 0.05%
      const swing = (Math.random() - 0.5) * 0.1; // -0.05% to +0.05%
      latestCandlePrice = latestCandlePrice * (1 + swing / 100);

      // Flash color updates in UI header
      const headerPrice = document.getElementById('header-active-price');
      const changeEl = document.getElementById('header-active-change');
      const currentCoinSymbol = STATE.currentSymbol.split('/')[0].toLowerCase();
      
      const matchedCoin = window.NEXUS_COINS.find(c => c.id === currentCoinSymbol);
      if (headerPrice && matchedCoin) {
        const oldPrice = matchedCoin.price;
        matchedCoin.price = latestCandlePrice;

        // Calculate change % slightly dynamically based on baseline sparkline
        let baseChange = matchedCoin.change24h + (swing * 5);
        matchedCoin.change24h = baseChange;

        headerPrice.textContent = latestCandlePrice.toFixed(2);
        
        if (changeEl) {
          const formattedChange = (baseChange >= 0 ? '+' : '') + baseChange.toFixed(2) + '%';
          changeEl.textContent = formattedChange;
          if (baseChange >= 0) {
            changeEl.className = 'text-green-500 text-xs font-semibold';
            headerPrice.className = 'text-green-500 font-mono tracking-wider transition-all duration-200';
          } else {
            changeEl.className = 'text-red-500 text-xs font-semibold';
            headerPrice.className = 'text-red-500 font-mono tracking-wider transition-all duration-200';
          }
        }
      }

      // Animate Order Book trades
      simulateOrderBookTrades();
      updatePnlRealtime();
    }, 900);
  }

  // Simulate bids/asks updating and flashing
  function simulateOrderBookTrades() {
    const listContainer = document.getElementById('order-book-ticker-list');
    if (!listContainer) return;

    // Generate random mock match print
    const isBuy = Math.random() > 0.45;
    const size = (Math.random() * (isBuy ? 1.4 : 0.8)).toFixed(4);
    const printedPrice = (latestCandlePrice * (1 + (Math.random() - 0.5) * 0.01 / 100)).toFixed(2);

    const matchRow = document.createElement('div');
    matchRow.className = `flex justify-between items-center py-0.5 text-xs font-mono font-medium transition-colors duration-200 ${isBuy ? 'text-green-500 bg-green-500/5' : 'text-red-500 bg-red-400/5'}`;
    matchRow.innerHTML = `
      <span>${printedPrice}</span>
      <span>${size}</span>
      <span class="text-slate-400">${new Date().toLocaleTimeString().split(' ')[0]}</span>
    `;

    listContainer.insertBefore(matchRow, listContainer.firstChild);
    if (listContainer.childElementCount > 10) {
      listContainer.removeChild(listContainer.lastChild);
    }

    // Refresh dynamic sizes on standard order book depth lists
    const bookLines = document.querySelectorAll('.order-book-depth-row');
    bookLines.forEach(line => {
      const volSpan = line.querySelector('.vol-target');
      if (volSpan) {
        const delta = (Math.random() - 0.5) * 10;
        let currentVol = parseFloat(volSpan.textContent) + delta;
        if (currentVol < 1) currentVol = Math.random() * 20;
        volSpan.textContent = currentVol.toFixed(3);
      }
    });
  }

  // Live P&L Updates for active open accounts / active positions
  function updatePnlRealtime() {
    if (STATE.openPositions.length === 0) return;

    let totalOffset = 0;
    STATE.openPositions.forEach(pos => {
      const parts = pos.symbol.split('/');
      const currentAssetPrice = latestCandlePrice; // Assume editing for active
      
      const priceDiff = currentAssetPrice - pos.entryPrice;
      const profitMult = pos.type === 'LONG' ? 1 : -1;
      const leverFactor = parseFloat(pos.leverage.replace('x', '')) || 10;
      
      // Calculate active balance PnL
      const deltaPercent = (priceDiff / pos.entryPrice) * 100 * profitMult * leverFactor;
      const computedEarn = (parseFloat(pos.margin) * (deltaPercent / 100));

      pos.profitPercent = deltaPercent;
      pos.currentProfit = computedEarn;
      totalOffset += computedEarn;
    });

    // Save and re-draw active listings
    populatePositionsTable();
    updatePortfolioBalances(totalOffset);
  }

  // Portfolio Dashboard totals display
  function updatePortfolioBalances(offset = 0) {
    const isHidden = STATE.wallet.hideBalances;
    const liveUsdtTotal = STATE.wallet.usdt + offset;
    const btcPrice = 67420.50;
    const ethPrice = 3512.25;
    
    // Net Portfolio Asset Calculations
    const totalAssetsInUsd = (STATE.wallet.btc * btcPrice) + (STATE.wallet.eth * ethPrice) + liveUsdtTotal;
    const totalAssetsInBtc = totalAssetsInUsd / btcPrice;

    // Update global variables
    const balancesVal = document.querySelectorAll('.total-net-usd');
    const balancesBtcVal = document.querySelectorAll('.total-net-btc');
    const pnlBadgeVal = document.querySelectorAll('.portfolio-24h-pnl');

    balancesVal.forEach(el => {
      el.textContent = isHidden ? '•••••• USDT' : window.formatCurrency(totalAssetsInUsd, '$', 2) + ' USD';
    });
    balancesBtcVal.forEach(el => {
      el.textContent = isHidden ? '•.•••• BTC' : window.formatCoin(totalAssetsInBtc, 4) + ' BTC';
    });

    pnlBadgeVal.forEach(el => {
      const formattedProfit = (STATE.wallet.lastDailyProfit >= 0 ? '+' : '') + window.formatCurrency(STATE.wallet.lastDailyProfit, '$');
      el.textContent = isHidden ? '•••' : `${formattedProfit} (+2.84%)`;
    });

    // Update Wallet tab balances
    const usdtBalanceSpan = document.getElementById('wallet-usdt-balance');
    const btcBalanceSpan = document.getElementById('wallet-btc-balance');
    const ethBalanceSpan = document.getElementById('wallet-eth-balance');

    if (usdtBalanceSpan) usdtBalanceSpan.textContent = isHidden ? '••••' : STATE.wallet.usdt.toFixed(2);
    if (btcBalanceSpan) btcBalanceSpan.textContent = isHidden ? '••••' : STATE.wallet.btc.toFixed(5);
    if (ethBalanceSpan) ethBalanceSpan.textContent = isHidden ? '••••' : STATE.wallet.eth.toFixed(3);
  }

  // --- DYNAMIC RENDERING ENGINES ---

  // Renders the live SVG interactive Candlestick graph
  function drawCandles() {
    const chartContainer = document.getElementById('live-trading-chart');
    if (!chartContainer) return;

    // Retrieve active symbol color profile
    const currentCoinSymbol = STATE.currentSymbol.split('/')[0].toLowerCase();
    const matchedCoin = window.NEXUS_COINS.find(c => c.id === currentCoinSymbol) || window.NEXUS_COINS[0];

    const width = chartContainer.clientWidth || 600;
    const height = 300;
    
    // Construct candlestick mock values
    const numCandles = 15;
    const candles = [];
    let startVal = latestCandlePrice * 0.98;

    for (let i = 0; i < numCandles; i++) {
      const variation = (Math.random() - 0.48) * 1.5;
      const open = startVal;
      const close = startVal * (1 + variation/100);
      const high = Math.max(open, close) * (1 + Math.random()*0.4/100);
      const low = Math.min(open, close) * (1 - Math.random()*0.4/100);
      candles.push({ open, close, high, low, index: i });
      startVal = close; // flow
    }

    // Insert live updating tick price on the very last candle
    candles[numCandles - 1].close = latestCandlePrice;
    if (latestCandlePrice > candles[numCandles - 1].high) candles[numCandles - 1].high = latestCandlePrice;
    if (latestCandlePrice < candles[numCandles - 1].low) candles[numCandles - 1].low = latestCandlePrice;

    // Map candlesticks to SVG coordinate grid
    const maxVal = Math.max(...candles.map(c => c.high)) * 1.002;
    const minVal = Math.min(...candles.map(c => c.low)) * 0.998;
    const range = maxVal - minVal;

    const scaleY = (val) => height - ((val - minVal) / range * (height - 60)) - 30;
    const scaleX = (idx) => (idx * (width / numCandles)) + (width / numCandles / 2);

    let svgContent = `
      <svg width="100%" height="${height}" viewBox="0 0 ${width} ${height}" class="overflow-visible">
        <!-- Grid Gridlines -->
        <line x1="0" y1="${scaleY(maxVal * 0.995)}" x2="${width}" y2="${scaleY(maxVal * 0.995)}" stroke="#1e293b" stroke-dasharray="4,4" />
        <line x1="0" y1="${scaleY((maxVal + minVal) / 2)}" x2="${width}" y2="${scaleY((maxVal + minVal) / 2)}" stroke="#1e293b" stroke-dasharray="4,4" />
        <line x1="0" y1="${scaleY(minVal * 1.005)}" x2="${width}" y2="${scaleY(minVal * 1.005)}" stroke="#1e293b" stroke-dasharray="4,4" />
        
        <!-- EMA trendlines mock -->
        <path d="${candles.map((c, i) => `${i===0?'M':'L'} ${scaleX(i)} ${scaleY((c.open + c.close)/1.99)}`).join(' ')}" fill="none" stroke="#F5C542" stroke-width="1.8" opacity="0.6"/>
        <path d="${candles.map((c, i) => `${i===0?'M':'L'} ${scaleX(i)} ${scaleY((c.open + c.close)/1.97)}`).join(' ')}" fill="none" stroke="#38bdf8" stroke-width="1.5" opacity="0.4"/>
    `;

    // Render Candles
    candles.forEach((c, idx) => {
      const isUp = c.close >= c.open;
      const color = isUp ? '#22C55E' : '#EF4444';
      const x = scaleX(idx);
      const yOpen = scaleY(c.open);
      const yClose = scaleY(c.close);
      const yHigh = scaleY(c.high);
      const yLow = scaleY(c.low);
      
      const bodyW = Math.max(10, width / numCandles * 0.6);
      const bodyH = Math.max(2, Math.abs(yClose - yOpen));
      const bodyY = Math.min(yOpen, yClose);

      svgContent += `
        <!-- Shadow wick -->
        <line x1="${x}" y1="${yHigh}" x2="${x}" y2="${yLow}" stroke="${color}" stroke-width="2" />
        <!-- Real Candle Body -->
        <rect x="${x - bodyW / 2}" y="${bodyY}" width="${bodyW}" height="${bodyH}" fill="${color}" rx="1.5" />
      `;
    });

    // Live price tooltip tag line at the far right
    const currentPriceY = scaleY(latestCandlePrice);
    svgContent += `
      <!-- Right margin price line -->
      <line x1="0" y1="${currentPriceY}" x2="${width}" y2="${currentPriceY}" stroke="#F5C542" stroke-width="1" stroke-dasharray="2,2"/>
      <!-- Floating Label -->
      <g transform="translate(${width - 80}, ${currentPriceY - 10})">
        <rect width="78" height="20" fill="#F5C542" rx="4"/>
        <text x="39" y="14" fill="#0B0F19" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">
          ${latestCandlePrice.toFixed(2)}
        </text>
      </g>
    </svg>
    `;

    chartContainer.innerHTML = svgContent;
  }

  // Renders standard open trading position rows
  function populatePositionsTable() {
    const tableBody = document.getElementById('positions-table-body');
    if (!tableBody) return;

    if (STATE.openPositions.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center py-8 text-slate-500 font-medium text-xs">
            No active positions. Execute a Trade order to begin.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = STATE.openPositions.map(pos => {
      const pColor = pos.currentProfit >= 0 ? 'text-green-500' : 'text-red-500';
      const indicator = pos.type === 'LONG' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500';
      
      return `
        <tr class="border-b border-slate-800 hover:bg-slate-800/20 text-xs">
          <td class="py-3 px-4 font-semibold text-slate-100 flex items-center gap-1.5">
            <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${indicator}">${pos.type}</span>
            <span>${pos.symbol}</span>
            <span class="text-slate-400 font-normal">(${pos.leverage})</span>
          </td>
          <td class="py-3 px-4 font-mono text-slate-300">${pos.size}</td>
          <td class="py-3 px-4 font-mono text-slate-300">${window.formatCurrency(pos.entryPrice, '$')}</td>
          <td class="py-3 px-4 font-mono text-slate-300">${window.formatCurrency(latestCandlePrice, '$')}</td>
          <td class="py-3 px-4 font-mono text-slate-300">${pos.margin}</td>
          <td class="py-3 px-4 font-mono ${pColor} font-semibold">
            ${pos.currentProfit >= 0 ? '+' : ''}${pos.currentProfit.toFixed(2)} USDT (${pos.profitPercent.toFixed(2)}%)
          </td>
          <td class="py-3 px-4 text-right">
            <button class="px-2.5 py-1 rounded bg-slate-800 hover:bg-red-600 border border-slate-700 hover:border-red-500 hover:text-white transition duration-200 cursor-pointer font-medium btn-close-pos" data-id="${pos.id}">
              Close Market
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach listeners dynamically to the Close buttons
    tableBody.querySelectorAll('.btn-close-pos').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.target.getAttribute('data-id');
        closeOpenedPosition(id);
      });
    });
  }

  // Closes an active long/short margin trade
  function closeOpenedPosition(id) {
    const posIdx = STATE.openPositions.findIndex(p => p.id === id);
    if (posIdx === -1) return;

    const completedTrade = STATE.openPositions[posIdx];
    
    // Liquidate margin and active profit into state balance
    const marginAmount = parseFloat(completedTrade.margin);
    const profitEarnings = completedTrade.currentProfit;
    
    STATE.wallet.usdt += (marginAmount + profitEarnings);
    STATE.wallet.lastDailyProfit += profitEarnings;

    // Push record into transactions ledger
    STATE.transactions.unshift({
      type: 'Trade Close',
      amount: `${profitEarnings >= 0 ? '+' : ''}${profitEarnings.toFixed(2)} USDT`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'Completed',
      txid: `Closed ${completedTrade.symbol} ${completedTrade.type}`,
      network: '-'
    });

    // Filter out and save state
    STATE.openPositions.splice(posIdx, 1);
    window.saveNexusState(STATE);

    populatePositionsTable();
    populateRecentTransactions();
    window.showToast(`Closed ${completedTrade.symbol} order at market. Balance settled!`, 'success');
  }

  // Updates recent ledger entries inside Wallet
  function populateRecentTransactions() {
    const listBody = document.getElementById('wallet-tx-history');
    if (!listBody) return;

    if (STATE.transactions.length === 0) {
      listBody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center py-6 text-slate-500 text-xs">No records recorded.</td>
        </tr>
      `;
      return;
    }

    listBody.innerHTML = STATE.transactions.map(tx => {
      let badgeStyle = 'bg-slate-500/10 text-slate-400';
      if (tx.status === 'Completed') badgeStyle = 'bg-green-500/10 text-green-500';
      if (tx.status === 'Pending') badgeStyle = 'bg-amber-500/10 text-amber-500';

      let amountStyle = tx.amount.startsWith('-') ? 'text-red-500' : 'text-green-500';
      if (tx.type.includes('Close') || tx.type === 'Trade') amountStyle = 'text-gold-400';

      return `
        <tr class="border-b border-slate-800/80 hover:bg-slate-800/10 text-xs text-slate-300">
          <td class="py-3 px-4 font-semibold text-slate-100">${tx.type}</td>
          <td class="py-3 px-4 font-mono ${amountStyle}">${tx.amount}</td>
          <td class="py-3 px-4 font-mono text-xs">${tx.date}</td>
          <td class="py-3 px-4 text-xs font-mono text-slate-400">${tx.txid}</td>
          <td class="py-3 px-4 text-center">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${badgeStyle}">
              ${tx.status}
            </span>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Live order calculations
  function updateTradeStats() {
    const qtyInput = document.getElementById('trade-qty-input');
    const leverSelect = document.getElementById('trade-leverage-select');
    const estimatedCostSpan = document.getElementById('estimated-margin-cost');

    if (!qtyInput || !estimatedCostSpan) return;

    const qty = parseFloat(qtyInput.value) || 0;
    const lev = parseInt(leverSelect ? leverSelect.value : '20');
    
    // Margin Requirement formula
    const totalOrderValue = qty * latestCandlePrice;
    const requiredMargin = totalOrderValue / lev;

    estimatedCostSpan.textContent = requiredMargin.toFixed(2);
  }

  // Refreshes the Markets coins listings
  function populateMarketsTable(filter = 'all', searchQuery = '') {
    const listBody = document.getElementById('markets-list-body');
    if (!listBody) return;

    // Filter array
    let list = [...window.NEXUS_COINS];
    
    if (filter === 'gainers') {
      list = list.sort((a, b) => b.change24h - a.change24h).filter(c => c.change24h > 0);
    } else if (filter === 'losers') {
      list = list.sort((a, b) => a.change24h - b.change24h).filter(c => c.change24h < 0);
    }

    if (searchQuery) {
      list = list.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.symbol.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (list.length === 0) {
      listBody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center py-10 text-slate-500 text-xs">No assets found matching parameters.</td>
        </tr>
      `;
      return;
    }

    listBody.innerHTML = list.map(c => {
      const isUp = c.change24h >= 0;
      const cStyle = isUp ? 'text-green-500' : 'text-red-500';
      const cSign = isUp ? '+' : '';

      return `
        <tr class="border-b border-slate-800 hover:bg-slate-800/10 text-xs text-slate-300">
          <td class="py-3 px-4 font-bold text-slate-100 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full ${isUp ? 'bg-green-500 shadow-lg shadow-green-500/20' : 'bg-red-500 shadow-lg shadow-red-500/20'}"></span>
            <span>${c.name}</span>
            <span class="text-slate-500 font-normal">(${c.symbol})</span>
          </td>
          <td class="py-3 px-4 font-mono font-semibold text-slate-100">${window.formatCurrency(c.price, '$', c.price < 1 ? 4 : 2)}</td>
          <td class="py-3 px-4 font-mono font-bold ${cStyle}">${cSign}${c.change24h.toFixed(2)}%</td>
          <td class="py-3 px-4 font-mono text-xs">${window.formatCurrency(c.high24h, '$', c.price < 1 ? 4 : 2)}</td>
          <td class="py-3 px-4 font-mono text-xs">${c.volume24h}</td>
          <td class="py-3 px-4 text-right">
            <button class="px-3 py-1 rounded bg-gold-400 hover:bg-gold-300 text-dark-900 font-bold transition-all duration-200 cursor-pointer btn-trade-direct" data-sym="${c.symbol}/USDT">
              Trade
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach listeners to direct trade actions
    listBody.querySelectorAll('.btn-trade-direct').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const sym = e.target.getAttribute('data-sym');
        window.location.hash = '#/trade';
        selectActiveSymbol(sym);
      });
    });
  }

  // Populate dynamic signals feed page
  function populateSignalsCards() {
    const container = document.getElementById('signals-cards-grid');
    if (!container) return;

    container.innerHTML = window.NEXUS_SIGNALS.map(sig => {
      const isLong = sig.type === 'LONG';
      const typeBadge = isLong ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20';
      const actionBtn = isLong ? 'bg-green-500 hover:bg-green-600 text-white' : 'bg-red-500 hover:bg-red-600 text-white';

      return `
        <div class="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 hover:border-gold-500/30 transition-all duration-300 relative overflow-hidden group">
          <!-- Glass glow background shine -->
          <div class="absolute -top-12 -right-12 w-24 h-24 rounded-full bg-gold-500/5 filter blur-xl group-hover:bg-gold-500/10 transition-colors"></div>
          
          <div class="flex justify-between items-start mb-4">
            <div>
              <span class="text-sm font-bold text-slate-100 tracking-wide">${sig.symbol}</span>
              <div class="flex gap-1.5 mt-1">
                <span class="px-1.5 py-0.5 rounded text-[10px] uppercase font-extrabold border ${typeBadge}">${sig.direction} ${sig.leverage}</span>
                <span class="text-slate-500 text-[11px] self-center font-mono">${sig.time}</span>
              </div>
            </div>
            <div class="text-right">
              <span class="text-[10px] text-slate-400 block font-semibold uppercase">AI Confidence</span>
              <span class="text-lg font-mono font-extrabold text-gold-400">${sig.confidence}%</span>
            </div>
          </div>

          <p class="text-slate-400 text-xs mb-4 leading-relaxed">${sig.reason}</p>

          <div class="grid grid-cols-3 gap-2 py-3 border-y border-slate-800/80 mb-4 font-mono text-xs">
            <div>
              <span class="text-[10px] text-slate-500 block">Entry Point</span>
              <span class="text-slate-300 font-semibold">${sig.entryRange}</span>
            </div>
            <div>
              <span class="text-[10px] text-slate-500 block">Target TP1</span>
              <span class="text-green-500 font-bold">${sig.targets[0]}</span>
            </div>
            <div>
              <span class="text-[10px] text-slate-500 block">Stop Loss</span>
              <span class="text-red-500 font-bold">${sig.stopLoss}</span>
            </div>
          </div>

          <div class="flex justify-between items-center">
            <span class="text-[11px] text-slate-500 font-mono">By ${sig.source}</span>
            <button class="px-3 py-1.5 rounded text-xs font-bold transition-all duration-200 cursor-pointer btn-copy-signal-trade" 
              data-sym="${sig.symbol}" 
              data-type="${sig.type}" 
              data-entry="${sig.targets[0]}" 
              data-sl="${sig.stopLoss}">
              Copy Trade
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Hook copy signal trigger
    container.querySelectorAll('.btn-copy-signal-trade').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const symbol = btn.getAttribute('data-sym');
        const type = btn.getAttribute('data-type');
        const tp = btn.getAttribute('data-entry');
        const sl = btn.getAttribute('data-sl');

        // Autofill current order widgets inside trade screen
        selectActiveSymbol(symbol);
        window.location.hash = '#/trade';
        
        // Populate inputs
        const levelSelect = document.getElementById('trade-leverage-select');
        const priceInput = document.getElementById('trade-price-input');
        const qtyInput = document.getElementById('trade-qty-input');
        
        if (levelSelect) levelSelect.value = '20';
        if (priceInput) priceInput.value = SYMBOL_PRICES[symbol].toFixed(2);
        if (qtyInput) qtyInput.value = '0.05'; // default entry

        updateTradeStats();
        window.showToast(`Autofilled signal instructions for ${symbol} LONG copy! Ready to confirm.`, 'success');
      });
    });
  }

  // --- COMPONENT HANDLERS AND SCREEN ROUTING ---

  // Router handler mapping hashes to screen divisions
  function handleScreenRouting() {
    let hash = window.location.hash;
    
    // Default dashboard routing if invalid
    if (!hash || hash === '#') {
      hash = '#/';
    }

    // Force strict Login check if not logged in
    if (!STATE.isLoggedIn) {
      if (hash !== '#/login' && hash !== '#/register') {
        window.location.hash = '#/login';
        return;
      }
    } else {
      // If logged in, login/reg pages redirect back to dashboard
      if (hash === '#/login' || hash === '#/register') {
        window.location.hash = '#/';
        return;
      }
    }

    // Identify targets
    const screens = [
      { hash: '#/', id: 'screen-dashboard', tab: 'nav-btn-home' },
      { hash: '#/markets', id: 'screen-markets', tab: 'nav-btn-markets' },
      { hash: '#/trade', id: 'screen-trade', tab: 'nav-btn-trade' },
      { hash: '#/wallet', id: 'screen-wallet', tab: 'nav-btn-wallet' },
      { hash: '#/signals', id: 'screen-signals', tab: 'nav-btn-signals' },
      { hash: '#/referral', id: 'screen-referral', tab: 'nav-btn-referral' },
      { hash: '#/profile', id: 'screen-profile', tab: 'nav-btn-profile' },
      { hash: '#/login', id: 'screen-login', isAuth: true },
      { hash: '#/register', id: 'screen-register', isAuth: true }
    ];

    // Hide all blocks
    screens.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) el.classList.add('hidden');

      // Reset dynamic nav highlight classes
      if (s.tab) {
        const tabEl = document.getElementById(s.tab);
        const mobileTabEl = document.getElementById(s.tab + '-mobile');
        [tabEl, mobileTabEl].forEach(item => {
          if (item) {
            item.className = 'flex flex-col md:flex-row items-center gap-1.5 text-xs font-semibold py-2 px-3 rounded-lg text-slate-400 hover:text-slate-100 transition-colors cursor-pointer';
          }
        });
      }
    });

    // Locate active target
    const target = screens.find(s => s.hash === hash) || screens[0];
    const targetEl = document.getElementById(target.id);
    if (targetEl) targetEl.classList.remove('hidden');

    // Toggle app shells, headers, nav heights based on whether we are on auth screens
    const appShell = document.getElementById('app-shell-root');
    if (appShell) {
      if (target.isAuth) {
        appShell.classList.add('hidden');
      } else {
        appShell.classList.remove('hidden');
      }
    }

    // Update Highlights
    if (target.tab) {
      const activeTabs = [
        document.getElementById(target.tab),
        document.getElementById(target.tab + '-mobile')
      ];
      activeTabs.forEach(item => {
        if (item) {
          item.className = 'flex flex-col md:flex-row items-center gap-1.5 text-xs font-bold py-2 px-3 rounded-lg text-gold-400 bg-gold-400/10 cursor-default';
        }
      });
    }

    // Secondary screen refresh loaders
    if (hash === '#/') {
      updatePortfolioBalances();
      populatePositionsTable();
    } else if (hash === '#/markets') {
      populateMarketsTable();
    } else if (hash === '#/trade') {
      drawCandles();
      updateTradeStats();
      populatePositionsTable();
    } else if (hash === '#/wallet') {
      updatePortfolioBalances();
      populateRecentTransactions();
    } else if (hash === '#/signals') {
      populateSignalsCards();
    }

    // Scroll back to top on transitions
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Refresh Lucide icon renderings globally on screen updates
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // --- SUBMIT CONTROLLERS & FORM HANDLERS ---

  // Authentic login click submission
  const loginForm = document.getElementById('form-login-payload');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const email = document.getElementById('login-email-input').value.trim();
      const pass = document.getElementById('login-password-input').value.trim();

      if (!email || !pass) {
        window.showToast('Please fill out all auth fields.', 'error');
        return;
      }

      // Populate mock state to signify authentication
      STATE.isLoggedIn = true;
      STATE.user.email = email;
      window.saveNexusState(STATE);

      window.showToast(`Login Authorized! Welcome to Nexus, ${STATE.user.fullName}.`, 'success');
      window.location.hash = '#/';
    });
  }

  // Registration Click submissions
  const registerForm = document.getElementById('form-register-payload');
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const fullName = document.getElementById('reg-name-input').value.trim();
      const email = document.getElementById('reg-email-input').value.trim();
      const pass = document.getElementById('reg-password-input').value.trim();
      const checkTerms = document.getElementById('reg-terms-checkbox').checked;

      if (!fullName || !email || !pass) {
        window.showToast('Please fill in Name, Email, and Password.', 'error');
        return;
      }

      if (!checkTerms) {
        window.showToast('You must accept the terms of service to open an institutional account.', 'warning');
        return;
      }

      // Store updated registration credentials
      STATE.isLoggedIn = true;
      STATE.user.fullName = fullName;
      STATE.user.email = email;
      window.saveNexusState(STATE);

      window.showToast('Account successfully provisioned! Secure credentials generated.', 'success');
      window.location.hash = '#/';
    });
  }

  // Handle Log Out click
  const logoutButtons = document.querySelectorAll('.action-trigger-logout');
  logoutButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      STATE.isLoggedIn = false;
      window.saveNexusState(STATE);
      
      window.showToast('Secure session terminated successfully.', 'info');
      window.location.hash = '#/login';
    });
  });

  // Toggle hide balance visibilityeye
  const toggleEyeButtons = document.querySelectorAll('.action-toggle-balance-eye');
  toggleEyeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      STATE.wallet.hideBalances = !STATE.wallet.hideBalances;
      window.saveNexusState(STATE);

      updatePortfolioBalances();

      // Switch icon labels inside triggers
      const icons = document.querySelectorAll('.balance-eye-icon');
      icons.forEach(ico => {
        if (STATE.wallet.hideBalances) {
          ico.setAttribute('data-lucide', 'eye-off');
        } else {
          ico.setAttribute('data-lucide', 'eye');
        }
      });
      if (window.lucide) window.lucide.createIcons();

      window.showToast(STATE.wallet.hideBalances ? 'Portfolio balances hidden.' : 'Portfolio balances revealed.', 'info');
    });
  });

  // Modal open controls
  window.openModal = function(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('hidden');
      el.classList.add('flex');
    }
  };

  window.closeModal = function(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('hidden');
      el.classList.remove('flex');
    }
  };

  // Deposit Form selection network copier triggers
  const depositNetSelect = document.getElementById('deposit-network-select');
  if (depositNetSelect) {
    depositNetSelect.addEventListener('change', () => {
      const net = depositNetSelect.value;
      const targetText = document.getElementById('deposit-rendered-address');
      
      const addresses = {
        'TRC-20': 'TXbDeUhpY7KzKszUeN6wS4gGgP19mN99e1',
        'ERC-20': '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
        'BSC': '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
        'Solana': 'GgP19mN99e1TXbDeUhpY7KzKszUeN6wS4gS4g2K5'
      };

      if (targetText) {
        targetText.textContent = addresses[net] || addresses['TRC-20'];
      }
    });
  }

  // Handle dynamic address copy buttons
  const copyAddressBtn = document.getElementById('btn-copy-deposit-address');
  if (copyAddressBtn) {
    copyAddressBtn.addEventListener('click', () => {
      const address = document.getElementById('deposit-rendered-address').textContent;
      window.copyToClipboard(address, 'Wallet Address');
    });
  }

  // Execute Deposit simulation submission
  const depositForm = document.getElementById('form-deposit-simulation');
  if (depositForm) {
    depositForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const amount = parseFloat(document.getElementById('deposit-amount-input').value);
      const network = document.getElementById('deposit-network-select').value;

      if (!amount || amount <= 0) {
        window.showToast('Please specify a valid deposit amount.', 'error');
        return;
      }

      // Credit balance
      STATE.wallet.usdt += amount;
      
      // Add record to history ledger
      STATE.transactions.unshift({
        type: 'Deposit',
        amount: `+${amount.toFixed(2)} USDT`,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'Completed',
        txid: `0x${Math.random().toString(16).substring(2, 6)}...` + Math.floor(Math.random() * 9000 + 1000),
        network: network
      });

      window.saveNexusState(STATE);
      window.closeModal('deposit-modal');
      
      updatePortfolioBalances();
      populateRecentTransactions();
      window.showToast(`Successful test deposit of ${amount.toFixed(2)} USDT credited via ${network}.`, 'success');
    });
  }

  // Execute Withdraw simulation submission
  const withdrawForm = document.getElementById('form-withdraw-simulation');
  if (withdrawForm) {
    withdrawForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const addressInput = document.getElementById('withdraw-address-input').value.trim();
      const amount = parseFloat(document.getElementById('withdraw-amount-input').value);
      const network = document.getElementById('withdraw-network-select').value;

      if (!addressInput) {
        window.showToast('Please specify a valid withdrawal destination address.', 'error');
        return;
      }

      if (!amount || amount <= 0) {
        window.showToast('Please specify a valid amount.', 'error');
        return;
      }

      if (amount > STATE.wallet.usdt) {
        window.showToast('Insufficient active balance to complete the transaction.', 'error');
        return;
      }

      // Deduct balance
      STATE.wallet.usdt -= amount;

      // Add record to history ledger
      STATE.transactions.unshift({
        type: 'Withdraw',
        amount: `-${amount.toFixed(2)} USDT`,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'Completed',
        txid: `0x${Math.random().toString(16).substring(2, 6)}...` + Math.floor(Math.random() * 9000 + 1000),
        network: network
      });

      window.saveNexusState(STATE);
      window.closeModal('withdraw-modal');

      updatePortfolioBalances();
      populateRecentTransactions();
      window.showToast(`Successful test withdrawal of ${amount.toFixed(2)} USDT initiated to ${addressInput.substring(0, 6)}...`, 'success');
    });
  }

  // Trade place order confirmation triggers
  const btnBuy = document.getElementById('btn-execute-buy-trigger');
  const btnSell = document.getElementById('btn-execute-sell-trigger');

  function openTradeConfirmModal(type) {
    const qty = parseFloat(document.getElementById('trade-qty-input').value);
    if (!qty || qty <= 0) {
      window.showToast('Please specify a valid order size.', 'error');
      return;
    }

    const price = parseFloat(document.getElementById('trade-price-input').value) || latestCandlePrice;
    const lev = parseInt(document.getElementById('trade-leverage-select').value);
    const cost = (qty * price) / lev;

    if (cost > STATE.wallet.usdt) {
      window.showToast('Insufficient USDT core balance to fund required margin.', 'error');
      return;
    }

    // Populate modal components
    document.getElementById('confirm-order-type').textContent = type;
    document.getElementById('confirm-order-type').className = type === 'BUY' ? 'text-green-500 font-extrabold' : 'text-red-500 font-extrabold';
    document.getElementById('confirm-order-symbol').textContent = STATE.currentSymbol;
    document.getElementById('confirm-order-size').textContent = `${qty} ${STATE.currentSymbol.split('/')[0]}`;
    document.getElementById('confirm-order-price').textContent = window.formatCurrency(price, '$');
    document.getElementById('confirm-order-lev').textContent = `${lev}x Leverage`;
    document.getElementById('confirm-order-margin').textContent = window.formatCurrency(cost, '$');

    // Attach complete submit action
    const btnExecute = document.getElementById('btn-submit-confirmed-execution');
    const newBtn = btnExecute.cloneNode(true);
    btnExecute.parentNode.replaceChild(newBtn, btnExecute);

    newBtn.addEventListener('click', () => {
      // Deduct required margin from ledger
      STATE.wallet.usdt -= cost;

      // Add position block
      STATE.openPositions.unshift({
        id: 'pos-' + Date.now(),
        symbol: STATE.currentSymbol,
        type: type === 'BUY' ? 'LONG' : 'SHORT',
        leverage: `${lev}x`,
        entryPrice: price,
        size: `${qty} ${STATE.currentSymbol.split('/')[0]}`,
        margin: `${cost.toFixed(2)} USDT`,
        currentProfit: 0.0,
        profitPercent: 0.0,
        time: new Date().toISOString().replace('T', ' ').substring(0, 16)
      });

      // Ledger notation
      STATE.transactions.unshift({
        type: 'Open Position',
        amount: `-${cost.toFixed(2)} USDT`,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'Completed',
        txid: `Margined ${STATE.currentSymbol} ${type}`,
        network: '-'
      });

      window.saveNexusState(STATE);
      window.closeModal('confirm-trade-modal');

      updatePortfolioBalances();
      populatePositionsTable();
      populateRecentTransactions();

      window.showToast(`Successfully created ${STATE.currentSymbol} ${type} order at ${window.formatCurrency(price)}!`, 'success');
    });

    window.openModal('confirm-trade-modal');
  }

  if (btnBuy) btnBuy.addEventListener('click', () => openTradeConfirmModal('BUY'));
  if (btnSell) btnSell.addEventListener('click', () => openTradeConfirmModal('SELL'));

  // Custom Slider % triggers
  const pctSliders = document.querySelectorAll('.slider-pct-btn');
  pctSliders.forEach(btn => {
    btn.addEventListener('click', () => {
      const pct = parseFloat(btn.getAttribute('data-pct')) || 25;
      
      const lev = parseInt(document.getElementById('trade-leverage-select').value);
      // Available buy size based on balance and active price
      const availableUsdt = STATE.wallet.usdt;
      const marginAlloc = availableUsdt * (pct / 100);
      const leveragePower = marginAlloc * lev;
      const calculatedQty = leveragePower / latestCandlePrice;

      const qtyInput = document.getElementById('trade-qty-input');
      if (qtyInput) {
        qtyInput.value = calculatedQty.toFixed(4);
        updateTradeStats();
      }
    });
  });

  // Setup inputs reactive updates
  const qtyInput = document.getElementById('trade-qty-input');
  if (qtyInput) {
    qtyInput.addEventListener('input', updateTradeStats);
  }
  const leverSelect = document.getElementById('trade-leverage-select');
  if (leverSelect) {
    leverSelect.addEventListener('change', updateTradeStats);
  }

  // Markets Page search reactive query
  const mktSearch = document.getElementById('markets-search-bar');
  if (mktSearch) {
    mktSearch.addEventListener('input', () => {
      const activeFilter = document.querySelector('.mkt-filter-btn.bg-gold-500')?.getAttribute('data-filter') || 'all';
      populateMarketsTable(activeFilter, mktSearch.value);
    });
  }

  // Markets table tabs filtering
  const mktBtns = document.querySelectorAll('.mkt-filter-btn');
  mktBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      mktBtns.forEach(b => {
        b.className = 'mkt-filter-btn px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer transition';
      });
      btn.className = 'mkt-filter-btn px-4 py-1.5 rounded-lg text-xs font-bold bg-gold-400 text-dark-900 cursor-default transition';
      
      const filter = btn.getAttribute('data-filter');
      const query = document.getElementById('markets-search-bar')?.value || '';
      populateMarketsTable(filter, query);
    });
  });

  // Profile switch configuration: Dark vs Light toggler
  const themeToggles = document.querySelectorAll('.action-switch-theme');
  themeToggles.forEach(btn => {
    btn.addEventListener('click', () => {
      STATE.theme = STATE.theme === 'dark' ? 'light' : 'dark';
      window.saveNexusState(STATE);

      applyDesignTheme();
      window.showToast(`Switched presentation scheme to ${STATE.theme.toUpperCase()} themed views.`, 'info');
    });
  });

  function applyDesignTheme() {
    const rootEl = document.documentElement;
    const bodyEl = document.body;
    
    // Toggle selector switches icon labels of themes
    const labels = document.querySelectorAll('.theme-rendered-label');
    labels.forEach(lbl => lbl.textContent = STATE.theme === 'dark' ? 'Dark Mode' : 'Light Mode');

    if (STATE.theme === 'light') {
      rootEl.classList.add('light');
      bodyEl.className = 'bg-slate-50 text-slate-900 font-sans tracking-tight leading-normal selection:bg-gold-200 antialiased overflow-x-hidden min-h-screen transition-colors duration-200 pb-20 md:pb-6';
    } else {
      rootEl.classList.remove('light');
      bodyEl.className = 'bg-[#0B0F19] text-slate-100 font-sans tracking-tight leading-normal selection:bg-gold-950 antialiased overflow-x-hidden min-h-screen transition-colors duration-200 pb-20 md:pb-6';
    }
  }

  // Direct Address copier on Referral Code
  const referralBoxBtn = document.getElementById('btn-copy-ref-link');
  if (referralBoxBtn) {
    referralBoxBtn.addEventListener('click', () => {
      const code = document.getElementById('referral-link-str').textContent;
      window.copyToClipboard(code, 'Referral Link');
    });
  }

  // Notification Drawer Open and reading marks
  const notificationToggleBtn = document.getElementById('header-notification-button');
  const notificationCountSpan = document.getElementById('header-unread-notification-count');
  
  if (notificationToggleBtn) {
    notificationToggleBtn.addEventListener('click', () => {
      const drawerList = document.getElementById('notifications-drawer-list');
      if (drawerList) {
        drawerList.innerHTML = STATE.notifications.map(notif => `
          <div class="p-3 border-b border-slate-800 hover:bg-slate-800/10 transition-colors flex gap-2.5 text-xs">
            <span class="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${notif.unread ? 'bg-gold-500' : 'bg-slate-600'}"></span>
            <div>
              <p class="font-bold text-slate-100">${notif.title}</p>
              <p class="text-slate-400 mt-0.5 leading-relaxed">${notif.body}</p>
              <span class="text-[10px] text-slate-500 mt-1 block font-mono">${notif.time}</span>
            </div>
          </div>
        `).join('');
      }

      // Mark notifications as read
      STATE.notifications.forEach(n => n.unread = false);
      window.saveNexusState(STATE);

      if (notificationCountSpan) {
        notificationCountSpan.classList.add('hidden');
      }

      window.openModal('notification-modal');
    });
  }

  // Launch initializers
  window.addEventListener('hashchange', handleScreenRouting);
  
  initClockAndTickers();
  applyDesignTheme();
  handleScreenRouting();
});
