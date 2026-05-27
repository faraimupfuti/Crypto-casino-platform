const bitcoin = require('bitcoinjs-lib');
const bip39 = require('bip39');
const { ethers } = require('ethers');

/**
 * Multi-Crypto Wallet Manager
 * Handles BTC, ETH, and USDT (ERC-20)
 */

class WalletManager {
  constructor(config = {}) {
    this.btcNetwork = config.btcNetwork || bitcoin.networks.bitcoin;
    this.ethProvider = config.ethProvider || new ethers.JsonRpcProvider(
      config.ethRpcUrl || 'https://mainnet.infura.io/v3/YOUR_PROJECT_ID'
    );
    this.usdtContractAddress = config.usdtContractAddress || 
      '0xdac17f958d2ee523a2206206994597c13d831ec7'; // Mainnet USDT
  }

  /**
   * Generate a new mnemonic phrase
   */
  generateMnemonic() {
    return bip39.generateMnemonic();
  }

  /**
   * Derive wallet addresses from master seed
   * For production: use HD wallets with proper derivation paths
   */
  deriveWallets(mnemonic, accountIndex = 0) {
    if (!bip39.validateMnemonic(mnemonic)) {
      throw new Error('Invalid mnemonic');
    }

    return {
      btc: this.deriveBitcoinAddress(mnemonic, accountIndex),
      eth: this.deriveEthereumAddress(mnemonic, accountIndex),
      usdt: this.deriveEthereumAddress(mnemonic, accountIndex) // USDT uses same ETH address
    };
  }

  /**
   * Derive Bitcoin address (BIP44)
   */
  deriveBitcoinAddress(mnemonic, accountIndex = 0) {
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const root = bitcoin.bip32.fromSeed(seed, this.btcNetwork);
    
    // BIP44 path: m/44'/0'/0'/0/accountIndex
    const path = `m/44'/0'/0'/0/${accountIndex}`;
    const child = root.derivePath(path);
    
    const { address } = bitcoin.payments.p2wpkh({
      pubkey: child.publicKey,
      network: this.btcNetwork
    });

    return {
      address,
      privateKey: child.toWIF(),
      derivationPath: path
    };
  }

  /**
   * Derive Ethereum address (BIP44)
   */
  deriveEthereumAddress(mnemonic, accountIndex = 0) {
    const hdNode = ethers.HDNodeWallet.fromPhrase(mnemonic);
    
    // BIP44 path: m/44'/60'/0'/0/accountIndex
    const path = `m/44'/60'/0'/0/${accountIndex}`;
    const wallet = hdNode.derivePath(path);

    return {
      address: wallet.address,
      privateKey: wallet.privateKey,
      derivationPath: path
    };
  }

  /**
   * Get Bitcoin balance
   */
  async getBitcoinBalance(address, rpcUrl) {
    // In production, use a proper Bitcoin RPC client or API service
    // This is a placeholder showing the interface
    try {
      const response = await fetch(`${rpcUrl}/api/addr/${address}/balance`);
      const balance = await response.json();
      return balance / 1e8; // Convert satoshis to BTC
    } catch (error) {
      throw new Error(`Failed to get BTC balance: ${error.message}`);
    }
  }

  /**
   * Get Ethereum balance
   */
  async getEthereumBalance(address) {
    try {
      const balance = await this.ethProvider.getBalance(address);
      return ethers.formatEther(balance);
    } catch (error) {
      throw new Error(`Failed to get ETH balance: ${error.message}`);
    }
  }

  /**
   * Get USDT (ERC-20) balance
   */
  async getUSDTBalance(address) {
    try {
      // USDT contract ABI (simplified - just balanceOf function)
      const usdtAbi = [
        'function balanceOf(address owner) view returns (uint256)',
        'function decimals() view returns (uint8)'
      ];
      
      const contract = new ethers.Contract(
        this.usdtContractAddress,
        usdtAbi,
        this.ethProvider
      );

      const balance = await contract.balanceOf(address);
      const decimals = await contract.decimals();
      
      return ethers.formatUnits(balance, decimals);
    } catch (error) {
      throw new Error(`Failed to get USDT balance: ${error.message}`);
    }
  }

  /**
   * Send Bitcoin transaction
   */
  async sendBitcoin(fromWallet, toAddress, amount, feeRate = 1) {
    // This is a simplified example
    // Production needs proper UTXO management, fee estimation, and signing
    const psbt = new bitcoin.Psbt({ network: this.btcNetwork });
    
    // In production:
    // 1. Fetch UTXOs for fromWallet.address
    // 2. Select UTXOs to cover amount + fees
    // 3. Add inputs and outputs
    // 4. Sign with fromWallet.privateKey
    // 5. Broadcast to network
    
    throw new Error('Bitcoin sending not fully implemented - requires UTXO management');
  }

  /**
   * Send Ethereum transaction
   */
  async sendEthereum(fromPrivateKey, toAddress, amount) {
    try {
      const wallet = new ethers.Wallet(fromPrivateKey, this.ethProvider);
      
      const tx = await wallet.sendTransaction({
        to: toAddress,
        value: ethers.parseEther(amount.toString())
      });

      await tx.wait();
      return tx.hash;
    } catch (error) {
      throw new Error(`Failed to send ETH: ${error.message}`);
    }
  }

  /**
   * Send USDT (ERC-20) transaction
   */
  async sendUSDT(fromPrivateKey, toAddress, amount) {
    try {
      const wallet = new ethers.Wallet(fromPrivateKey, this.ethProvider);
      
      const usdtAbi = [
        'function transfer(address to, uint256 amount) returns (bool)',
        'function decimals() view returns (uint8)'
      ];
      
      const contract = new ethers.Contract(
        this.usdtContractAddress,
        usdtAbi,
        wallet
      );

      const decimals = await contract.decimals();
      const amountInUnits = ethers.parseUnits(amount.toString(), decimals);
      
      const tx = await contract.transfer(toAddress, amountInUnits);
      await tx.wait();
      
      return tx.hash;
    } catch (error) {
      throw new Error(`Failed to send USDT: ${error.message}`);
    }
  }

  /**
   * Monitor deposits for an address
   * In production, use webhooks or event listeners
   */
  async monitorDeposits(address, currency, callback) {
    // Polling example (not recommended for production)
    let lastBalance = 0;
    
    const checkBalance = async () => {
      let currentBalance;
      
      switch (currency) {
        case 'BTC':
          currentBalance = await this.getBitcoinBalance(address);
          break;
        case 'ETH':
          currentBalance = await this.getEthereumBalance(address);
          break;
        case 'USDT':
          currentBalance = await this.getUSDTBalance(address);
          break;
        default:
          throw new Error('Unsupported currency');
      }

      if (currentBalance > lastBalance) {
        const depositAmount = currentBalance - lastBalance;
        callback({
          currency,
          amount: depositAmount,
          address,
          balance: currentBalance
        });
      }

      lastBalance = currentBalance;
    };

    // Check every 30 seconds (adjust as needed)
    setInterval(checkBalance, 30000);
  }

  /**
   * Validate address format
   */
  validateAddress(address, currency) {
    try {
      switch (currency) {
        case 'BTC':
          bitcoin.address.toOutputScript(address, this.btcNetwork);
          return true;
        case 'ETH':
        case 'USDT':
          return ethers.isAddress(address);
        default:
          return false;
      }
    } catch {
      return false;
    }
  }

  /**
   * Convert between currencies (simplified - needs real price feeds)
   */
  async convertCurrency(amount, fromCurrency, toCurrency) {
    // In production, integrate with price oracle (Chainlink) or exchange API
    // This is a placeholder
    const rates = {
      'BTC_USD': 45000,
      'ETH_USD': 2500,
      'USDT_USD': 1
    };

    const fromRate = rates[`${fromCurrency}_USD`] || 1;
    const toRate = rates[`${toCurrency}_USD`] || 1;

    return (amount * fromRate) / toRate;
  }
}

module.exports = WalletManager;
