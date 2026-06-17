/**
 * NEXUS - Institutional Crypto Trading Platform Database & State Setup
 * Clean modular static data for premium fintech platform representation.
 */

window.NEXUS_COINS = [
  { id: 'btc', name: 'Bitcoin', symbol: 'BTC', price: 67420.50, change24h: 3.42, high24h: 68100.00, low24h: 65110.00, volume24h: '32.4B', sparkline: [65110, 65900, 65700, 66200, 66900, 67200, 67420] },
  { id: 'eth', name: 'Ethereum', symbol: 'ETH', price: 3512.25, change24h: 2.15, high24h: 3580.00, low24h: 3410.50, volume24h: '18.1B', sparkline: [3410, 3440, 3490, 3460, 3500, 3520, 3512] },
  { id: 'sol', name: 'Solana', symbol: 'SOL', price: 178.60, change24h: -1.78, high24h: 184.20, low24h: 174.50, volume24h: '4.8B', sparkline: [184, 182, 179, 181, 176, 175, 178.6] },
  { id: 'bnb', name: 'Binance Coin', symbol: 'BNB', price: 585.10, change24h: 0.85, high24h: 592.00, low24h: 578.40, volume24h: '2.1B', sparkline: [578, 582, 580, 588, 584, 586, 585] },
  { id: 'xrp', name: 'Ripple', symbol: 'XRP', price: 0.5840, change24h: -2.14, high24h: 0.6050, low24h: 0.5710, volume24h: '1.2B', sparkline: [0.60, 0.59, 0.58, 0.59, 0.575, 0.578, 0.584] },
  { id: 'ada', name: 'Cardano', symbol: 'ADA', price: 0.4850, change24h: 4.88, high24h: 0.4950, low24h: 0.4580, volume24h: '640M', sparkline: [0.458, 0.462, 0.468, 0.472, 0.471, 0.482, 0.485] },
  { id: 'link', name: 'Chainlink', symbol: 'LINK', price: 16.45, change24h: -0.92, high24h: 17.10, low24h: 16.20, volume24h: '510M', sparkline: [17.1, 16.9, 16.7, 16.8, 16.3, 16.5, 16.45] },
  { id: 'doge', name: 'Dogecoin', symbol: 'DOGE', price: 0.1420, change24h: 12.45, high24h: 0.1480, low24h: 0.1250, volume24h: '1.9B', sparkline: [0.125, 0.129, 0.134, 0.131, 0.138, 0.141, 0.142] }
];

window.NEXUS_SIGNALS = [
  {
    id: 'sig-1',
    symbol: 'BTC/USDT',
    direction: 'BUY',
    type: 'LONG',
    leverage: '20x',
    entryRange: '66,800 - 67,200',
    targets: ['68,500', '69,800', '71,000'],
    stopLoss: '65,400',
    confidence: 88,
    time: '24 mins ago',
    source: 'AI Quantum Drift',
    reason: 'Fibonacci cluster breakdown failed. Heavy institutional volume at SMA50 support band.'
  },
  {
    id: 'sig-2',
    symbol: 'SOL/USDT',
    direction: 'SELL',
    type: 'SHORT',
    leverage: '10x',
    entryRange: '180.50 - 182.00',
    targets: ['174.00', '168.50', '160.00'],
    stopLoss: '186.20',
    confidence: 76,
    time: '1 hour ago',
    source: 'Volume Profile Analyzer',
    reason: 'Wedge truncation divergence on 4H candlestick chart. Declining buy depth.'
  },
  {
    id: 'sig-3',
    symbol: 'ETH/USDT',
    direction: 'BUY',
    type: 'LONG',
    leverage: '15x',
    entryRange: '3,480 - 3,500',
    targets: ['3,620', '3,750', '3,900'],
    stopLoss: '3,390',
    confidence: 94,
    time: '2 hours ago',
    source: 'Sentiment Flow AI',
    reason: 'Whale transfers to accumulation wallets spike. Open interest up 4.2% in derivatives.'
  }
];

window.NEXUS_REFERRALS = [
  { rank: 1, name: 'Vance_O', users: 194, earnings: '14,210 USDT' },
  { rank: 2, name: 'K_Trader', users: 142, earnings: '9,840 USDT' },
  { rank: 3, name: 'AlphaWhale', users: 89, earnings: '6,150 USDT' },
  { rank: 4, name: 'User_X99', users: 51, earnings: '3,800 USDT' }
];

window.NEXUS_DEFAULT_HISTORY = [
  { type: 'Deposit', amount: '10,000.00 USDT', date: '2026-06-12 14:22', status: 'Completed', txid: '0x3dfa...78ba', network: 'TRC-20' },
  { type: 'Trade', amount: '-1.50 ETH', date: '2026-06-13 09:12', status: 'Completed', txid: 'Internal Buy Order', network: '-' },
  { type: 'Withdraw', amount: '1,200.00 USDT', date: '2026-06-15 17:45', status: 'Completed', txid: '0x992a...db12', network: 'ERC-20' },
  { type: 'Deposit', amount: '0.0500 BTC', date: '2026-06-16 11:04', status: 'Completed', txid: '0xfe31...cc89', network: 'Bitcoin' }
];

// Setup clean persisted default state
const DEFAULT_STATE = {
  isLoggedIn: false,
  user: {
    fullName: 'Alexander Sterling',
    email: 'anthony32143217@gmail.com',
    referralCode: 'NW-9981-XS',
    invitedCount: 12,
    referralEarnings: 840.50,
    apiKey: 'nx_live_51fe...9a8f'
  },
  wallet: {
    btc: 0.14582,
    eth: 1.85,
    usdt: 9150.75,
    lastDailyProfit: 312.45,
    hideBalances: false
  },
  openPositions: [
    { id: 'pos-1', symbol: 'BTC/USDT', type: 'LONG', leverage: '20x', entryPrice: 66950.00, size: '0.15 BTC', margin: '502.12 USDT', currentProfit: 70.57, profitPercent: 14.05, time: '2026-06-16 12:45' }
  ],
  transactions: [...window.NEXUS_DEFAULT_HISTORY],
  theme: 'dark', // 'dark' or 'light'
  currentSymbol: 'BTC/USDT',
  orderBookType: 'both', // both, ask-only, bid-only
  notifications: [
    { title: 'AI Trade Signal Alert', body: 'New 88% long BTC signal was processed by Quantum Drift model.', time: '10m ago', unread: true },
    { title: 'Security Login Alert', body: 'New login detected from IP 184.22.91.4.', time: '1h ago', unread: false },
    { title: 'Deposit Confirmed', body: 'Your deposit of 0.05 BTC has been successfully credited.', time: '1d ago', unread: false }
  ]
};

// Retrieve state safely
window.getNexusState = function() {
  const data = localStorage.getItem('NEXUS_APP_STATE');
  if (!data) {
    localStorage.setItem('NEXUS_APP_STATE', JSON.stringify(DEFAULT_STATE));
    return DEFAULT_STATE;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return DEFAULT_STATE;
  }
};

// Save state safely
window.saveNexusState = function(state) {
  localStorage.setItem('NEXUS_APP_STATE', JSON.stringify(state));
};
