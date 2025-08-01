import { ref, reactive } from 'vue';
import axios from 'axios';

// Import blockchain specific functions
import { sendTransactionsEthereum } from './chains/ethereum.js';
import { sendTransactionsAptos } from './chains/aptos.js';
import { sendTransactionsSolana } from './chains/solana.js';
import { sendTransactionsBitcoin } from './chains/bitcoin.js';
import { sendTransactionsCardano } from './chains/cardano.js';
import { sendTransactionsSui } from './chains/sui.js';
import { cryptobet } from './cryptobet.js';

// Transaction status enum
export const TransactionStatus = {
  IDLE: 'idle',
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed'
};

// Transaction logger
class TransactionLogger {
  constructor() {
    this.logs = reactive([]);
  }

  log(entry) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      id: `${timestamp}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp,
      ...entry
    };
    this.logs.unshift(logEntry);
    console.log(`[TRANSACTION LOG] ${logEntry.blockchain}: ${logEntry.message}`, logEntry);
  }

  getLogs() {
    return this.logs;
  }

  clearLogs() {
    this.logs.splice(0);
  }
}

// Global transaction logger instance
export const transactionLogger = new TransactionLogger();

// Transaction state manager
export const transactionState = reactive({
  isTransactionInProgress: false,
  currentBlockchain: null,
  currentStatus: TransactionStatus.IDLE,
  transactionHash: null,
  error: null,
  lastTransactionResult: null
});

// Blockchain-specific transaction handlers
const blockchainHandlers = {
  ethereum: {
    name: 'Ethereum',
    symbol: 'ETH',
    sendTransaction: async (amount, walletProvider) => {
      return await sendTransactionsEthereum(walletProvider, amount.toString());
    },
    getProvider: (walletType) => {
      return cryptobet.ethereum[walletType]?.provider;
    },
    validateAmount: (amount) => {
      if (typeof amount !== 'number' || amount <= 0) {
        throw new Error('Amount must be a positive number');
      }
      if (amount < 0.0001) {
        throw new Error('Minimum transaction amount is 0.0001 ETH');
      }
      return true;
    }
  },
  
  solana: {
    name: 'Solana',
    symbol: 'SOL',
    sendTransaction: async (amount, walletProvider) => {
      // Import dynamically to avoid circular dependencies
      const { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } = await import('@solana/web3.js');
      
      const connection = new Connection('https://api.mainnet-beta.solana.com');
      const fromPubkey = new PublicKey(walletProvider.publicKey.toString());
      const toPubkey = new PublicKey(process.env.SOLANA_PRIVATE_WALLET_ADDRESS || 'your-destination-address');
      
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey,
          toPubkey,
          lamports: amount * LAMPORTS_PER_SOL,
        })
      );
      
      const { blockhash } = await connection.getRecentBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = fromPubkey;
      
      const signedTransaction = await walletProvider.signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      await connection.confirmTransaction(signature);
      
      return signature;
    },
    getProvider: (walletType) => {
      return cryptobet.solana[walletType]?.provider;
    },
    validateAmount: (amount) => {
      if (typeof amount !== 'number' || amount <= 0) {
        throw new Error('Amount must be a positive number');
      }
      if (amount < 0.001) {
        throw new Error('Minimum transaction amount is 0.001 SOL');
      }
      return true;
    }
  },

  bitcoin: {
    name: 'Bitcoin',
    symbol: 'BTC',
    sendTransaction: async (amount, walletProvider, walletType) => {
      if (walletType === 'xverse') {
        const { request } = await import('sats-connect');
        const satoshis = Math.floor(amount * 100000000); // Convert BTC to satoshis
        
        const sendBtcOptions = {
          payload: {
            network: 'Mainnet',
            recipients: [
              {
                address: process.env.BITCOIN_PRIVATE_WALLET_ADDRESS || 'your-btc-address',
                amountSats: satoshis,
              },
            ],
            senderAddress: walletProvider.address,
          },
          onFinish: (response) => {
            if (response.txid) {
              return response.txid;
            }
          },
          onCancel: () => {
            throw new Error('Transaction cancelled by user');
          },
        };
        
        const result = await request('sendTransfer', sendBtcOptions);
        return result.txid;
      } else if (walletType === 'unisat') {
        const satoshis = Math.floor(amount * 100000000);
        const txid = await window.unisat.sendBitcoin(
          process.env.BITCOIN_PRIVATE_WALLET_ADDRESS || 'your-btc-address',
          satoshis
        );
        return txid;
      } else {
        throw new Error(`Bitcoin transactions not yet implemented for ${walletType}`);
      }
    },
    getProvider: (walletType) => {
      return cryptobet.bitcoin[walletType]?.provider;
    },
    validateAmount: (amount) => {
      if (typeof amount !== 'number' || amount <= 0) {
        throw new Error('Amount must be a positive number');
      }
      if (amount < 0.00001) {
        throw new Error('Minimum transaction amount is 0.00001 BTC');
      }
      return true;
    }
  },

  aptos: {
    name: 'Aptos',
    symbol: 'APT',
    sendTransaction: async (amount, walletProvider) => {
      return await sendTransactionsAptos(walletProvider, amount);
    },
    getProvider: (walletType) => {
      return cryptobet.aptos[walletType]?.provider;
    },
    validateAmount: (amount) => {
      if (typeof amount !== 'number' || amount <= 0) {
        throw new Error('Amount must be a positive number');
      }
      if (amount < 0.001) {
        throw new Error('Minimum transaction amount is 0.001 APT');
      }
      return true;
    }
  },

  cardano: {
    name: 'Cardano',
    symbol: 'ADA',
    sendTransaction: async (amount, walletProvider, walletType) => {
      // Cardano transaction implementation
      const lovelaceAmount = Math.floor(amount * 1000000); // Convert ADA to Lovelace
      
      // Get wallet API
      let api = walletProvider;
      if (typeof walletProvider.enable === "function") {
        api = await walletProvider.enable();
      }
      
      // Get UTXOs
      const utxos = await api.getUtxos();
      const changeAddress = await api.getChangeAddress();
      
      // Build transaction (simplified version)
      const txBuilder = {
        outputs: [{
          address: process.env.CARDANO_PRIVATE_WALLET_ADDRESS || 'your-cardano-address',
          amount: {
            coin: lovelaceAmount
          }
        }],
        fee: 200000, // 0.2 ADA fee (simplified)
        ttl: null
      };
      
      // This is a simplified implementation - in reality, you'd need to:
      // 1. Calculate proper fees
      // 2. Select appropriate UTXOs
      // 3. Handle change output
      // 4. Build proper CBOR transaction
      
      const tx = await api.buildTx(txBuilder);
      const signedTx = await api.signTx(tx);
      const txHash = await api.submitTx(signedTx);
      
      return txHash;
    },
    getProvider: (walletType) => {
      return cryptobet.cardano[walletType]?.provider;
    },
    validateAmount: (amount) => {
      if (typeof amount !== 'number' || amount <= 0) {
        throw new Error('Amount must be a positive number');
      }
      if (amount < 1) {
        throw new Error('Minimum transaction amount is 1 ADA');
      }
      return true;
    }
  },

  sui: {
    name: 'Sui',
    symbol: 'SUI',
    sendTransaction: async (amount, walletProvider) => {
      // Sui transaction implementation
      const { SuiClient, getFullnodeUrl } = await import('@mysten/sui.js/client');
      const { TransactionBlock } = await import('@mysten/sui.js/transactions');
      
      const client = new SuiClient({ url: getFullnodeUrl('mainnet') });
      
      // Get accounts
      let accounts;
      if (walletProvider?.wallet?.accounts) {
        accounts = walletProvider.wallet.accounts;
      } else if (walletProvider?.getAccounts) {
        accounts = await walletProvider.getAccounts();
      }
      
      const senderAddress = accounts[0].address;
      const recipientAddress = process.env.SUI_PRIVATE_WALLET_ADDRESS || 'your-sui-address';
      
      // Convert SUI to MIST (1 SUI = 1e9 MIST)
      const amountInMist = Math.floor(amount * 1e9);
      
      const txb = new TransactionBlock();
      const [coin] = txb.splitCoins(txb.gas, [txb.pure(amountInMist)]);
      txb.transferObjects([coin], txb.pure(recipientAddress));
      
      const result = await walletProvider.signAndExecuteTransactionBlock({
        transactionBlock: txb,
        account: accounts[0],
        requestType: 'WaitForLocalExecution',
        options: {
          showInput: true,
          showEffects: true,
        },
      });
      
      return result.digest;
    },
    getProvider: (walletType) => {
      return cryptobet.sui[walletType]?.provider;
    },
    validateAmount: (amount) => {
      if (typeof amount !== 'number' || amount <= 0) {
        throw new Error('Amount must be a positive number');
      }
      if (amount < 0.001) {
        throw new Error('Minimum transaction amount is 0.001 SUI');
      }
      return true;
    }
  }
};

// Unified transaction function
export async function executeUnifiedTransaction(blockchain, amount, walletType, callback = null) {
  // Reset transaction state
  transactionState.isTransactionInProgress = true;
  transactionState.currentBlockchain = blockchain;
  transactionState.currentStatus = TransactionStatus.PENDING;
  transactionState.transactionHash = null;
  transactionState.error = null;
  
  transactionLogger.log({
    blockchain,
    walletType,
    amount,
    message: `Starting transaction: ${amount} ${blockchainHandlers[blockchain]?.symbol || blockchain}`,
    status: TransactionStatus.PENDING
  });

  try {
    // Validate blockchain
    if (!blockchainHandlers[blockchain]) {
      throw new Error(`Unsupported blockchain: ${blockchain}`);
    }

    const handler = blockchainHandlers[blockchain];
    
    // Validate amount
    handler.validateAmount(amount);
    
    // Get wallet provider
    const walletProvider = handler.getProvider(walletType);
    if (!walletProvider) {
      throw new Error(`Wallet provider not found for ${walletType} on ${blockchain}`);
    }

    transactionLogger.log({
      blockchain,
      walletType,
      amount,
      message: `Wallet provider found, initiating transaction...`,
      status: TransactionStatus.PENDING
    });

    // Execute transaction
    const transactionHash = await handler.sendTransaction(amount, walletProvider, walletType);
    
    // Update state on success
    transactionState.currentStatus = TransactionStatus.SUCCESS;
    transactionState.transactionHash = transactionHash;
    transactionState.lastTransactionResult = {
      blockchain,
      walletType,
      amount,
      hash: transactionHash,
      timestamp: new Date().toISOString(),
      status: TransactionStatus.SUCCESS
    };

    transactionLogger.log({
      blockchain,
      walletType,
      amount,
      transactionHash,
      message: `Transaction successful! Hash: ${transactionHash}`,
      status: TransactionStatus.SUCCESS
    });

    // Execute callback if provided
    if (callback && typeof callback === 'function') {
      try {
        await callback({
          success: true,
          blockchain,
          walletType,
          amount,
          transactionHash,
          status: TransactionStatus.SUCCESS
        });
      } catch (callbackError) {
        console.error('[TRANSACTION] Callback execution failed:', callbackError);
      }
    }

    return {
      success: true,
      blockchain,
      walletType,
      amount,
      transactionHash,
      status: TransactionStatus.SUCCESS
    };

  } catch (error) {
    // Update state on error
    transactionState.currentStatus = TransactionStatus.FAILED;
    transactionState.error = error.message;
    transactionState.lastTransactionResult = {
      blockchain,
      walletType,
      amount,
      error: error.message,
      timestamp: new Date().toISOString(),
      status: TransactionStatus.FAILED
    };

    transactionLogger.log({
      blockchain,
      walletType,
      amount,
      message: `Transaction failed: ${error.message}`,
      status: TransactionStatus.FAILED,
      error: error.message
    });

    // Execute callback if provided
    if (callback && typeof callback === 'function') {
      try {
        await callback({
          success: false,
          blockchain,
          walletType,
          amount,
          error: error.message,
          status: TransactionStatus.FAILED
        });
      } catch (callbackError) {
        console.error('[TRANSACTION] Callback execution failed:', callbackError);
      }
    }

    return {
      success: false,
      blockchain,
      walletType,
      amount,
      error: error.message,
      status: TransactionStatus.FAILED
    };

  } finally {
    // Always reset progress state
    transactionState.isTransactionInProgress = false;
  }
}

// Helper functions
export function getSupportedBlockchains() {
  return Object.keys(blockchainHandlers);
}

export function getBlockchainInfo(blockchain) {
  return blockchainHandlers[blockchain];
}

export function resetTransactionState() {
  transactionState.isTransactionInProgress = false;
  transactionState.currentBlockchain = null;
  transactionState.currentStatus = TransactionStatus.IDLE;
  transactionState.transactionHash = null;
  transactionState.error = null;
  transactionState.lastTransactionResult = null;
}

// Transaction history manager
export const transactionHistory = reactive([]);

export function addToHistory(transaction) {
  transactionHistory.unshift({
    id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...transaction
  });
  
  // Keep only last 50 transactions
  if (transactionHistory.length > 50) {
    transactionHistory.splice(50);
  }
}

export function getTransactionHistory() {
  return transactionHistory;
}

export function clearTransactionHistory() {
  transactionHistory.splice(0);
}

// Test transaction function with small amounts
export async function testTransaction(blockchain, walletType, callback = null) {
  const testAmounts = {
    ethereum: 0.0001,  // 0.0001 ETH
    solana: 0.001,     // 0.001 SOL
    bitcoin: 0.00001,  // 0.00001 BTC
    aptos: 0.001,      // 0.001 APT
    cardano: 1,        // 1 ADA
    sui: 0.001         // 0.001 SUI
  };

  const amount = testAmounts[blockchain];
  if (!amount) {
    throw new Error(`Test amount not defined for ${blockchain}`);
  }

  return await executeUnifiedTransaction(blockchain, amount, walletType, callback);
}
