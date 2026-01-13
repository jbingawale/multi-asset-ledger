import { prisma, PrismaType } from "../lib/prisma";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid"; // Recommended to install 'uuid' package

async function main() {
  console.log("--- Starting Seeding (Ledger Model) ---");

  // 1. Create Global Assets
  const btc = await prisma.asset.upsert({
    where: { symbol: "BTC" },
    update: {},
    create: { symbol: "BTC", name: "Bitcoin" },
  });
  const usd = await prisma.asset.upsert({
    where: { symbol: "USD" },
    update: {},
    create: { symbol: "USD", name: "US Dollar" },
  });

  // 2. Create User
  const passwordHash = await bcrypt.hash("securepassword123", 10);
  const user = await prisma.user.upsert({
    where: { email: "alice@example.com" },
    update: {},
    create: {
      email: "alice@example.com",
      username: "alice_crypto",
      passwordHash: passwordHash,
    },
  });

  // 3. Create Wallets
  const tradingWallet = await prisma.wallet.create({
    data: { name: "Main Trading", userId: user.id },
  });
  const savingsWallet = await prisma.wallet.create({
    data: { name: "Cold Storage", userId: user.id },
  });

  // 4. Seed Initial Balances
  // Current state: Trading has 0.4 BTC and 50,000 USD. Savings has 0.1 BTC.
  await prisma.balance.createMany({
    data: [
      {
        userId: user.id,
        walletId: tradingWallet.id,
        assetId: btc.id,
        amount: new PrismaType.Decimal("0.4"),
      },
      {
        userId: user.id,
        walletId: tradingWallet.id,
        assetId: usd.id,
        amount: new PrismaType.Decimal("50000.0"),
      },
      {
        userId: user.id,
        walletId: savingsWallet.id,
        assetId: btc.id,
        amount: new PrismaType.Decimal("0.1"),
      },
    ],
  });

  // 5. Seed Transaction History (The Ledger)
  const depositRef = uuidv4();
  const transferRef = uuidv4();

  await prisma.transaction.createMany({
    data: [
      // DEPOSIT: Only one row needed (External -> Wallet)
      {
        amount: new PrismaType.Decimal("50000.00"),
        type: "DEPOSIT",
        referenceId: depositRef,
        assetId: usd.id,
        walletId: tradingWallet.id,
      },

      // TRANSFER: TWO rows sharing the same referenceId (Trading -> Savings)
      {
        amount: new PrismaType.Decimal("-0.1"), // DEBIT from Trading
        type: "TRANSFER",
        referenceId: transferRef,
        assetId: btc.id,
        walletId: tradingWallet.id,
      },
      {
        amount: new PrismaType.Decimal("0.1"), // CREDIT to Savings
        type: "TRANSFER",
        referenceId: transferRef,
        assetId: btc.id,
        walletId: savingsWallet.id,
      },
    ],
  });

  console.log("✅ Ledger seeded with balanced Reference IDs!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
