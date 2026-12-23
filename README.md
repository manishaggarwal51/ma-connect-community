# MA Connect Community

A small, open-source, local-first toolkit for reconciling messaging delivery receipts.

MA Connect Community extracts the delivery-reporting concept from the MA Connect business workflow into a standalone utility. This initial community edition is not the hosted business application. It does not send messages, access any messaging provider, authenticate users, connect to a business account, or collect usage data.

## Why it exists

A messaging platform may accept a request before the destination receives it. A report should distinguish actual delivery confirmations from pending submissions, unknown outcomes and confirmed failures. Repeated or out-of-order receipts should not inflate delivery counts.

## Quick start

Requires Node.js 20 or later. There are no runtime dependencies or external services.

```sh
npm test
npm run demo
node src/cli.mjs path/to/receipts.csv
```

The demo reads synthetic records and outputs aggregate JSON. To use the library in your own JavaScript project:

```js
import { summarizeDelivery } from './src/delivery.mjs';
const totals = summarizeDelivery([
  { id: 'example-1', status: 'sent' },
  { id: 'example-1', status: 'delivered' },
  { id: 'example-2', status: 'queued' }
]);
console.log(totals);
```

## CSV format

Required fields: `message_id,status`. Optional fields: `direction,timestamp`.

The identifier must be an opaque identifier unique to a send attempt. A later retry must have its own unique ID. Direction defaults to outbound; inbound rows are excluded. Timestamps are accepted for interoperability but are not used to order events in this release.

| Outcome | Meaning |
| --- | --- |
| Delivered | A delivered or read receipt exists |
| Pending | A queued, accepted, processing or sent receipt exists, with no confirmed outcome |
| Failed | A failure receipt exists, with no confirmed success |
| Unknown | No recognized receipt status exists |
| Read | Subset of delivered messages |
| Delivery rate | Confirmed delivered divided by unique outbound attempts |

Receipt precedence is read > delivered > failed > sent > processing/accepted/queued > unknown. This is intentionally conservative: late pending receipts or duplicate events cannot undo a confirmed terminal outcome. Connectors should map their provider-specific statuses to this documented vocabulary before using the toolkit.

Only aggregate counts are emitted. There is no network code, persistence or telemetry.

## Project status and limitations

Initial community release (0.1.0). This is a reporting utility, not a complete WhatsApp API platform, legal/compliance tool, hosted service, or production security audit. It does not verify webhook signatures or establish delivery authenticity; only feed it receipts obtained from a trusted source. Receipt history is held in memory. No adoption or contributor statistics are claimed.

The full MA Connect production system and its configuration are deliberately excluded.

## Privacy and contributions

Do not commit real customer data, production exports, API keys, access tokens, personal details or live configuration. Use synthetic fixtures. See CONTRIBUTING.md and SECURITY.md.

## License

MIT, subject to the repository owner's decision to publish this release under the included license.
