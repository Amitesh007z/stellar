# Stella — Stellar Payment dApp

A modern Stellar blockchain payment application built for the **Stellar White Belt Challenge**. Stella lets you connect your Freighter wallet, view your XLM balance, send testnet payments, look up any account, and browse transaction history — all in a sleek, dark-themed UI.

---

## 📖 Project Description

Stella is a single-page React application that interacts with the **Stellar Testnet** through the Horizon REST API and the **Freighter** browser wallet. It demonstrates core Stellar concepts:

| Feature | Description |
|---|---|
| **Wallet Connection** | Connect/disconnect via Freighter extension using `requestAccess()` |
| **Balance Display** | Fetch and display real-time XLM balance for the connected wallet |
| **Send Payments** | Build, sign (Freighter), and submit XLM payment transactions |
| **Transaction History** | View the last 10 payment operations for the connected account |
| **Balance Lookup** | Check the XLM balance of any Stellar testnet address |
| **Friendbot Funding** | One-click funding of unfunded testnet accounts with 10,000 XLM |

**Tech stack:** React 18 · Vite · Tailwind CSS · Stellar SDK v12 · Freighter API v6

---

## 🚀 Setup Instructions (Run Locally)

### Prerequisites

- **Node.js** v16 or higher
- **Freighter Wallet** browser extension — [install here](https://www.freighter.app/)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd stellar_1
npm install
```

### 2. Start the Dev Server

```bash
npm run dev
```

The app opens at **http://localhost:3000**.

### 3. Configure Freighter

1. Open the Freighter extension in your browser.
2. Go to **Settings → Network** and switch to **TESTNET**.
3. Copy your testnet public key (starts with `G...`).

### 4. Connect & Fund

1. Click **Connect Freighter Wallet** in the app.
2. Approve the connection prompt in Freighter.
3. If your balance is 0, click **Fund Account** to get 10,000 test XLM from Friendbot.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server (port 3000) |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build |

---

## 📁 Project Structure

```
stellar_1/
├── index.html           # Entry HTML
├── package.json         # Dependencies & scripts
├── vite.config.js       # Vite config (port 3000, strictPort)
├── tailwind.config.js   # Tailwind CSS config
├── postcss.config.js    # PostCSS config
├── jsconfig.json        # VS Code JS/JSX support
└── src/
    ├── main.jsx         # React entry point
    ├── App.jsx          # All app logic & UI components
    └── index.css        # Global styles, Tailwind directives, animations
```

---

## 📸 Screenshots

### 1. Wallet Connected State

After clicking "Connect Freighter Wallet" and approving in Freighter, the app shows the connected account address and navigation changes to show the balance and a disconnect button.



### 2. Balance Displayed

The connected wallet's XLM balance is displayed in the account info card (large green text) and in the header. The balance updates automatically after transactions or funding.
<img width="2878" height="1304" alt="Screenshot 2026-02-18 235828" src="https://github.com/user-attachments/assets/c4dac6b2-a55d-4cec-ab54-6327d6fab1c9" />


### 3. Successful Testnet Transaction

After filling in a recipient address and amount, clicking "Send Payment" triggers Freighter signing. On success, a toast notification shows the transaction hash.
<img width="2814" height="1286" alt="Screenshot 2026-02-18 235716" src="https://github.com/user-attachments/assets/090ec873-a3a1-4986-9a66-d73db403bc5a" />


### 4. Transaction Result Shown to User

The transaction result is displayed as a toast notification with the hash. The transaction also appears in the **Transaction History** section with amount, addresses, timestamp, and a link to view on Stellar Expert.

<img width="2846" height="1302" alt="image" src="https://github.com/user-attachments/assets/5edfa071-af0d-44d5-a724-832bb1efa25d" />


> **Note:** To add your own screenshots, create a `screenshots/` folder in the project root and place your images there with the filenames shown above.

---

## 🔧 How It Works

### Wallet Connection Flow

```
User clicks "Connect Wallet"
  → isConnected() — checks Freighter is installed
  → requestAccess() — prompts user to authorize, returns { address }
  → fetch balance & transaction history using the public key
```

### Payment Flow

```
User fills recipient + amount → clicks "Send Payment"
  → loadAccount() — fetch source account sequence number
  → TransactionBuilder — build payment operation
  → signTransaction() — Freighter signs the XDR
  → submitTransaction() — submit signed XDR to Horizon
  → Toast shows success + tx hash
  → Balance & history auto-refresh
```

---

## ✅ White Belt Checklist

- [x] Freighter wallet setup & connection
- [x] Stellar Testnet configuration
- [x] Connect wallet functionality
- [x] Disconnect wallet functionality
- [x] Fetch connected wallet XLM balance
- [x] Display balance in the UI
- [x] Send XLM transaction on testnet
- [x] Transaction success/failure feedback
- [x] Transaction hash displayed to user
- [x] Proper error handling throughout
- [x] Clean, responsive UI
- [x] Transaction history viewer (bonus)
- [x] Balance lookup for any account (bonus)
- [x] Friendbot funding integration (bonus)

---

## 🔗 Useful Links

- [Stellar Developer Docs](https://developers.stellar.org/)
- [Freighter Wallet](https://www.freighter.app/)
- [Stellar Expert — Testnet Explorer](https://stellar.expert/explorer/testnet)
- [Stellar Laboratory](https://laboratory.stellar.org/)
- [Friendbot (Testnet Faucet)](https://friendbot.stellar.org/)

---

## 📄 License

MIT

---

> **Disclaimer:** This application is configured for Stellar **Testnet** only. Do not use mainnet keys or real XLM.
