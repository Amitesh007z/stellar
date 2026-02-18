import { useState, useEffect } from 'react';
import * as StellarSdk from '@stellar/stellar-sdk';
import { isConnected, requestAccess, signTransaction } from '@stellar/freighter-api';

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;
const STELLAR_LOGO = 'https://img.decrypt.co/insecure/rs:fit:3840:0:0:0/plain/https://cdn.decrypt.co/wp-content/uploads/2019/03/stellar-logo-solo-1.png@webp';

// Toast notification component
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-green-500/10' : 'bg-red-500/10';
  const borderColor = type === 'success' ? 'border-green-500/30' : 'border-red-500/30';
  const icon = type === 'success' ? '✓' : '✕';

  return (
    <div className={`fixed top-6 right-6 ${bgColor} border ${borderColor} backdrop-blur-xl rounded-xl p-4 max-w-sm animate-fadeIn z-50 shadow-2xl`}>
      <div className="flex items-start gap-3">
        <span className="text-xl">{icon}</span>
        <p className="text-sm text-white/90 flex-1">{message}</p>
        <button onClick={onClose} className="text-white/50 hover:text-white/90 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

// Loading spinner component
const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  };
  
  return (
    <div className={`${sizeClasses[size]} animate-spin rounded-full border-2 border-white/20 border-t-purple-500`} />
  );
};

// Stellar logo loading screen
const StellarLoader = () => {
  return (
    <div className="fixed inset-0 bg-[#0a0a0a] flex items-center justify-center z-50">
      <div className="text-center">
        <div className="relative w-24 h-24 mx-auto mb-6 animate-float">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-cyan-500 rounded-full blur-xl opacity-50 animate-pulse" />
          <img src={STELLAR_LOGO} alt="Stellar" className="relative w-24 h-24 object-contain animate-spin" style={{ animationDuration: '3s' }} />
        </div>
        <p className="text-white/60 text-sm font-medium tracking-wide">Loading Stella...</p>
      </div>
    </div>
  );
};

function App() {
  const [appLoading, setAppLoading] = useState(true);
  const [walletAddress, setWalletAddress] = useState('');
  const [balance, setBalance] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  
  // Payment form state
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [sending, setSending] = useState(false);
  
  // Transaction history state
  const [transactions, setTransactions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Check wallet account lookup
  const [lookupAddress, setLookupAddress] = useState('');
  const [lookupBalance, setLookupBalance] = useState(null);
  const [lookingUp, setLookingUp] = useState(false);

  // Initial app load
  useEffect(() => {
    const timer = setTimeout(() => setAppLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  // Connect wallet
  const connectWallet = async () => {
    setIsLoading(true);
    
    try {
      const connectionResult = await isConnected();
      
      if (!connectionResult.isConnected) {
        showToast('Freighter wallet not found. Please install Freighter extension.', 'error');
        setIsLoading(false);
        return;
      }

      const accessResult = await requestAccess();
      
      if (accessResult.error) {
        showToast(`Wallet access denied: ${accessResult.error}`, 'error');
        setIsLoading(false);
        return;
      }
      
      const publicKey = accessResult.address;
      
      if (!publicKey || publicKey.trim() === '') {
        showToast('Failed to get wallet address. Please approve the connection in Freighter.', 'error');
        setIsLoading(false);
        return;
      }
      
      setWalletAddress(publicKey);
      showToast('Wallet connected successfully!');
      await fetchBalance(publicKey);
      await fetchTransactionHistory(publicKey);
    } catch (err) {
      showToast(`Failed to connect wallet: ${err.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setWalletAddress('');
    setBalance(null);
    setTransactions([]);
    showToast('Wallet disconnected');
  };

  // Fetch balance
  const fetchBalance = async (address) => {
    if (!address || address.trim() === '') {
      return;
    }
    
    try {
      const response = await fetch(`${HORIZON_URL}/accounts/${address}`);
      
      if (response.status === 404) {
        showToast('Account not funded. Please fund your account using Friendbot.', 'error');
        setBalance(0);
        return;
      }
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const account = await response.json();
      const xlmBalance = account.balances.find(
        (b) => b.asset_type === 'native'
      );
      
      setBalance(xlmBalance ? parseFloat(xlmBalance.balance) : 0);
    } catch (err) {
      showToast(`Failed to fetch balance: ${err.message}`, 'error');
    }
  };

  // Fetch transaction history
  const fetchTransactionHistory = async (address) => {
    if (!address || address.trim() === '') {
      return;
    }
    
    setLoadingHistory(true);
    try {
      const response = await fetch(
        `${HORIZON_URL}/accounts/${address}/payments?order=desc&limit=10`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      setTransactions(data._embedded?.records || []);
    } catch (err) {
      console.error('Failed to fetch transaction history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Send XLM transaction
  const sendPayment = async (e) => {
    e.preventDefault();
    setSending(true);

    try {
      // Validate inputs
      if (!recipient || !amount) {
        throw new Error('Please fill in all fields');
      }

      if (parseFloat(amount) <= 0) {
        throw new Error('Amount must be greater than 0');
      }

      const server = new StellarSdk.Horizon.Server(HORIZON_URL);
      const sourceAccount = await server.loadAccount(walletAddress);

      // Build transaction
      const transaction = new StellarSdk.TransactionBuilder(sourceAccount, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: NETWORK_PASSPHRASE,
      })
        .addOperation(
          StellarSdk.Operation.payment({
            destination: recipient,
            asset: StellarSdk.Asset.native(),
            amount: amount.toString(),
          })
        )
        .setTimeout(180)
        .build();

      // Sign transaction with Freighter
      const xdr = transaction.toXDR();
      const signResult = await signTransaction(xdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: walletAddress,
      });
      
      if (signResult.error) {
        throw new Error(signResult.error);
      }

      // Submit transaction
      const transactionToSubmit = StellarSdk.TransactionBuilder.fromXDR(
        signResult.signedTxXdr,
        NETWORK_PASSPHRASE
      );
      
      const result = await server.submitTransaction(transactionToSubmit);
      
      showToast(`Transaction successful! Hash: ${result.hash.slice(0, 8)}...`);
      setRecipient('');
      setAmount('');
      
      // Refresh balance and history
      await fetchBalance(walletAddress);
      await fetchTransactionHistory(walletAddress);
    } catch (err) {
      showToast(`Transaction failed: ${err.message}`, 'error');
    } finally {
      setSending(false);
    }
  };

  // Fund account with friendbot
  const fundAccount = async () => {
    if (!walletAddress) return;
    
    setIsLoading(true);

    try {
      const response = await fetch(
        `https://friendbot.stellar.org?addr=${walletAddress}`
      );
      
      if (response.ok) {
        showToast('Account funded with 10,000 XLM from Friendbot!');
        await fetchBalance(walletAddress);
        await fetchTransactionHistory(walletAddress);
      } else {
        throw new Error('Friendbot request failed');
      }
    } catch (err) {
      showToast(`Failed to fund account: ${err.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Look up any account balance
  const lookupAccountBalance = async (e) => {
    e.preventDefault();
    setLookingUp(true);
    setLookupBalance(null);

    try {
      const response = await fetch(`${HORIZON_URL}/accounts/${lookupAddress}`);
      
      if (response.status === 404) {
        showToast('Account not found or not funded on testnet.', 'error');
        setLookingUp(false);
        return;
      }
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const account = await response.json();
      const xlmBalance = account.balances.find(
        (b) => b.asset_type === 'native'
      );
      
      setLookupBalance({
        address: lookupAddress,
        balance: xlmBalance ? parseFloat(xlmBalance.balance) : 0,
      });
      showToast('Account balance fetched successfully!');
    } catch (err) {
      showToast(`Failed to lookup account: ${err.message}`, 'error');
    } finally {
      setLookingUp(false);
    }
  };

  // Format transaction date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  // Format address for display
  const formatAddress = (address) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (appLoading) {
    return <StellarLoader />;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white relative overflow-x-hidden">
      {/* Background decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] animate-float" style={{ animationDelay: '0s' }} />
        <div className="absolute top-1/2 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute -bottom-40 right-1/3 w-96 h-96 bg-pink-500/10 rounded-full blur-[120px] animate-float" style={{ animationDelay: '4s' }} />
      </div>

      {/* Toast Notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header */}
      <header className="relative border-b border-white/5 backdrop-blur-xl bg-[#0a0a0a]/90 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={STELLAR_LOGO} alt="Stellar" className="w-10 h-10 object-contain" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                Stella
              </h1>
            </div>
            
            {!walletAddress ? (
              <button
                onClick={connectWallet}
                disabled={isLoading}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 font-medium text-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span>Connect Wallet</span>
                  </>
                )}
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <div className="px-4 py-2 rounded-xl bg-white/5 backdrop-blur-xl border border-white/10">
                  <span className="text-xs text-white/60">Balance</span>
                  <p className="font-semibold">{balance?.toFixed(2)} XLM</p>
                </div>
                <button
                  onClick={disconnectWallet}
                  className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 font-medium text-sm transition-all duration-200 text-red-400"
                >
                  Disconnect
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative max-w-7xl mx-auto px-6 py-12">
        {!walletAddress ? (
          // Welcome Screen
          <div className="max-w-2xl mx-auto text-center py-20 animate-fadeIn">
            <div className="w-20 h-20 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 backdrop-blur-xl border border-white/10 flex items-center justify-center">
              <svg className="w-10 h-10 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h2 className="text-5xl font-bold mb-4 bg-gradient-to-r from-white via-purple-200 to-cyan-200 bg-clip-text text-transparent">
              Welcome to Stella
            </h2>
            <p className="text-lg text-white/60 mb-8 max-w-lg mx-auto">
              Your gateway to the Stellar network. Send payments, check balances, and explore transaction history on testnet.
            </p>
            <button
              onClick={connectWallet}
              disabled={isLoading}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 font-semibold transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isLoading ? <LoadingSpinner /> : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              )}
              <span>{isLoading ? 'Connecting to Freighter...' : 'Connect Freighter Wallet'}</span>
            </button>
            <p className="mt-6 text-sm text-white/40">
              Don't have Freighter?{' '}
              <a href="https://www.freighter.app/" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:text-cyan-300 underline">
                Get it here
              </a>
            </p>
          </div>
        ) : (
          // Connected View
          <div className="animate-fadeIn">
            {/* Account Info Card */}
            <div className="mb-8 p-6 rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] backdrop-blur-xl border border-white/5 shadow-2xl">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex-1">
                  <p className="text-xs uppercase tracking-wider text-white/40 mb-2">Connected Account</p>
                  <p className="font-mono text-sm text-white/80 break-all">{walletAddress}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-wider text-white/40 mb-1">XLM Balance</p>
                    <p className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                      {balance !== null ? balance.toFixed(7) : '0.0000000'}
                    </p>
                  </div>
                  {balance === 0 && (
                    <button
                      onClick={fundAccount}
                      disabled={isLoading}
                      className="px-4 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 hover:bg-yellow-500/20 font-medium text-sm transition-all duration-200 text-yellow-400 disabled:opacity-50"
                    >
                      {isLoading ? <LoadingSpinner size="sm" /> : 'Fund Account'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Main Grid */}
            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              {/* Send Payment */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] backdrop-blur-xl border border-white/5 shadow-2xl hover:-translate-y-1 transition-all duration-300">
                <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Send Payment
                </h2>
                
                <form onSubmit={sendPayment} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-white/40 mb-2">
                      Recipient Address
                    </label>
                    <input
                      type="text"
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder="GXXXXXXXXX..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-white/40 mb-2">
                      Amount (XLM)
                    </label>
                    <input
                      type="number"
                      step="0.0000001"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-2xl font-semibold placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all"
                      required
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={sending || balance === 0}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                  >
                    {sending ? (
                      <>
                        <LoadingSpinner size="sm" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                        <span>Send Payment</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Balance Checker */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] backdrop-blur-xl border border-white/5 shadow-2xl hover:-translate-y-1 transition-all duration-300">
                <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Balance Lookup
                </h2>
                
                <form onSubmit={lookupAccountBalance} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-white/40 mb-2">
                      Stellar Address
                    </label>
                    <input
                      type="text"
                      value={lookupAddress}
                      onChange={(e) => setLookupAddress(e.target.value)}
                      placeholder="GXXXXXXXXX..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent transition-all"
                      required
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={lookingUp}
                    className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                  >
                    {lookingUp ? (
                      <>
                        <LoadingSpinner size="sm" />
                        <span>Looking up...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <span>Lookup Balance</span>
                      </>
                    )}
                  </button>
                </form>
                
                {lookupBalance && (
                  <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/10 animate-fadeIn">
                    <p className="text-xs uppercase tracking-wider text-white/40 mb-2">Account</p>
                    <p className="font-mono text-xs text-white/70 break-all mb-4">{lookupBalance.address}</p>
                    <div className="pt-4 border-t border-white/10">
                      <p className="text-xs uppercase tracking-wider text-white/40 mb-1">Balance</p>
                      <p className="text-2xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                        {lookupBalance.balance.toFixed(7)} XLM
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Transaction History */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a] backdrop-blur-xl border border-white/5 shadow-2xl">
              <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                Transaction History
              </h2>
              
              {loadingHistory ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner size="lg" />
                </div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="w-16 h-16 mx-auto mb-4 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-white/40">No transactions yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-4 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-200 group"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <p className="text-xs uppercase tracking-wider text-white/40">
                            {tx.type === 'create_account' ? 'Account Created' : 'Payment'}
                          </p>
                          {tx.from && tx.to && (
                            <p className="font-mono text-xs text-white/60 mt-1">
                              {formatAddress(tx.from)} <span className="text-white/30">→</span> {formatAddress(tx.to)}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          {tx.amount && (
                            <p className="text-lg font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                              {parseFloat(tx.amount).toFixed(4)} XLM
                            </p>
                          )}
                          <p className="text-xs text-white/40 mt-1">
                            {formatDate(tx.created_at)}
                          </p>
                        </div>
                      </div>
                      {tx.transaction_hash && (
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${tx.transaction_hash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors group-hover:underline"
                        >
                          <span>View on Explorer</span>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      
      {/* Footer */}
      <footer className="relative border-t border-white/5 py-8 mt-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-white/40 text-sm mb-2">Stellar White Belt Challenge · Testnet Only</p>
          <p className="text-white/30 text-xs">
            Built with React, Stellar SDK & Freighter Wallet
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
