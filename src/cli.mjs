import { readFile } from 'node:fs/promises';
import { summarizeDelivery, receiptsFromCSV } from './delivery.mjs';

const args = process.argv.slice(2);
if (args.length !== 1 || args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node src/cli.mjs <receipts.csv>');
  console.log('Required columns: message_id,status. Optional: direction,timestamp.');
  process.exitCode = args.includes('--help') || args.includes('-h') ? 0 : 1;
} else {
  try {
    const content = await readFile(args[0], 'utf8');
    console.log(JSON.stringify(summarizeDelivery(receiptsFromCSV(content)), null, 2));
  } catch (error) {
    // Do not include file paths or raw input in logs.
    console.error(error.code ? 'Unable to read the CSV file.' : error.message);
    process.exitCode = 1;
  }
}
