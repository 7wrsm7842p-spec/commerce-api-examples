# MicroRailTech · Stripe payout reconciliation and product feed checks

A $520 payout shows up as $500 at the bank. Another deposit has the right amount but no payout ID. This example shows why those two cases need different follow-up.

[Run the payout demo in your browser](https://microrailtech.microrailtechrelay.workers.dev/payouts?utm_source=github&utm_medium=readme) · [Try the catalog audit](https://microrailtech.microrailtechrelay.workers.dev/commerce?utm_source=github&utm_medium=readme)

## Reconcile Stripe payouts locally

Use Node.js 22 or newer. No dependencies, API keys or bank login. The payout script reads local files and makes no network requests.

```sh
git clone https://github.com/7wrsm7842p-spec/commerce-api-examples.git
cd commerce-api-examples
node payouts.mjs stripe.csv deposits.csv > review.csv
```

The fictional data intentionally returns exit code 2 for items needing review. Exit code 0 means no exceptions and 1 indicates an error.

| ID | Net payout | Deposit | What to check |
| --- | ---: | ---: | --- |
| po_A | $100 | $100 | Matched by ID after a negative $20.25 adjustment |
| po_B | $520 | $500 | Investigate the $20 difference and check for split deposits |
| po_C | $90 | $90 | Confirm the missing ID before marking it matched |

Use complete automatic USD payouts from one account. Keep the signed net amount for each balance transaction. Use only posted deposits in the bank file. A difference alone does not establish a loss. The script does not modify transactions or resolve timing differences automatically.

**Keep real exports outside the repository.** Never share customer data, credentials, or bank records in issues or emails.

## Test a product catalog before syncing

```sh
node commerce.mjs
```

This command sends four embedded fictional products to MicroRailTech over HTTPS. It checks for 4 processed rows, 3 requiring review and 1 proposed fix. It makes no store changes. [API schema](https://microrailtech.microrailtechrelay.workers.dev/openapi.json)

## For teams billing by usage

[Compare API usage with invoices](https://microrailtech.microrailtechrelay.workers.dev/recovery?utm_source=github&utm_medium=readme) for free. Teams interested in assisted review can [request a pilot](https://microrailtech.microrailtechrelay.workers.dev/pilot?utm_source=github&utm_medium=readme). Send only your platform and monthly volume range. Any paid work requires a separate agreement.

Independent examples by MicroRailTech. No affiliation with Stripe.
