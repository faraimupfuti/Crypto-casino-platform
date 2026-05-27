const RouletteGame = require('./src/games/roulette');
const BlackjackGame = require('./src/games/blackjack');
const SlotsGame = require('./src/games/slots');
const ProvablyFair = require('./src/utils/provablyFair');

console.log('🧪 Testing Crypto Casino Platform\n');

// Test Provably Fair System
console.log('=== Testing Provably Fair System ===');
const serverSeed = ProvablyFair.generateServerSeed();
const clientSeed = ProvablyFair.generateClientSeed();
const serverSeedHash = ProvablyFair.hashServerSeed(serverSeed);

console.log('Server Seed Hash:', serverSeedHash);
console.log('Client Seed:', clientSeed);

// Generate 10 numbers
console.log('\nGenerating 10 random numbers (0-36):');
for (let nonce = 0; nonce < 10; nonce++) {
  const num = ProvablyFair.generateNumber(serverSeed, clientSeed, nonce, 37);
  console.log(`Nonce ${nonce}: ${num}`);
}

// Verify fairness
const nonce = 5;
const result = ProvablyFair.generateNumber(serverSeed, clientSeed, nonce, 37);
const verified = ProvablyFair.verify(serverSeed, clientSeed, nonce, result, 37);
console.log(`\nFairness Verification: ${verified ? '✅ PASS' : '❌ FAIL'}`);

// Test Roulette
console.log('\n=== Testing Roulette ===');
const roulette = new RouletteGame('european');

// Spin test
const spinResult = roulette.spin(serverSeed, clientSeed, 0);
console.log('Spin Result:', spinResult);

// Betting test
const bets = [
  { type: 'straight', value: 17, amount: 10 },
  { type: 'color', value: 'red', amount: 20 },
  { type: 'even', amount: 15 }
];

const betResults = roulette.processBets(bets, spinResult);
console.log('\nBet Results:');
console.log(`Total Wagered: ${betResults.totalWagered}`);
console.log(`Total Payout: ${betResults.totalPayout}`);
console.log(`Net Profit: ${betResults.netProfit}`);

// Test multiple spins for distribution
console.log('\nTesting 1000 spins for distribution:');
const distribution = {};
for (let i = 0; i < 1000; i++) {
  const result = roulette.spin(serverSeed, clientSeed, i);
  const color = result.color;
  distribution[color] = (distribution[color] || 0) + 1;
}
console.log('Color Distribution:', distribution);
console.log('Expected ~486 red, ~486 black, ~28 green for 1000 spins');

// Test Blackjack
console.log('\n=== Testing Blackjack ===');
const blackjack = new BlackjackGame();

// Play a hand
const bjResult = blackjack.playHand(serverSeed, clientSeed, 10, ['hit', 'stand']);
console.log('\nBlackjack Hand Result:');
console.log('Player Hand:', bjResult.playerHand);
console.log('Player Value:', bjResult.playerValue);
console.log('Dealer Hand:', bjResult.dealerHand);
console.log('Dealer Value:', bjResult.dealerValue);
console.log('Result:', bjResult.result);

const payout = blackjack.calculatePayout(100, bjResult.result);
console.log('Payout on 100 bet:', payout);

// Test Slots
console.log('\n=== Testing Slots ===');
const slots = new SlotsGame({ rtp: 96.0 });

// Spin test
const slotsResult = slots.playSpin(serverSeed, clientSeed, 100, 1, 10);
console.log('\nSlots Spin Result:');
console.log('Grid:', slots.visualizeGrid(slotsResult.grid));
console.log('Total Bet:', slotsResult.totalBet);
console.log('Total Payout:', slotsResult.totalPayout);
console.log('Has Win:', slotsResult.hasWin);
if (slotsResult.hasWin) {
  console.log('Wins:', slotsResult.wins);
}

// Test RTP over 10000 spins
console.log('\nTesting RTP over 10,000 spins:');
let totalWagered = 0;
let totalWon = 0;

for (let i = 0; i < 10000; i++) {
  const result = slots.playSpin(serverSeed, clientSeed, i + 1000, 1, 10);
  totalWagered += result.totalBet;
  totalWon += result.totalPayout;
}

const actualRTP = (totalWon / totalWagered) * 100;
console.log(`Actual RTP: ${actualRTP.toFixed(2)}%`);
console.log(`Target RTP: ${slots.targetRTP}%`);
console.log(`Theoretical RTP: ${slots.calculateTheoreticalRTP().toFixed(2)}%`);

console.log('\n✅ All tests completed!');
