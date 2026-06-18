# Accounts Receivable Aging

Owner / Role: Accountant

Purpose: Track fictional receivables and collection risk for accounting-only retrieval.

Data classification: Fictional demo data, Accounting restricted.

## AR Summary

Fictional total open accounts receivable: USD 412,600.

| Aging bucket | Amount | Collection note |
| --- | ---: | --- |
| Current | USD 236,400 | Normal |
| 1-30 days late | USD 92,300 | Follow-up required |
| 31-60 days late | USD 58,700 | Escalate politely |
| 61+ days late | USD 25,200 | Director review |

All customer labels are fictional and anonymized.

## Late Account Notes

| Customer code | Open amount | Aging | Note |
| --- | ---: | --- | --- |
| Customer B | USD 46,800 | 31-60 | Usually pays after second reminder |
| Customer H | USD 19,400 | 61+ | Hold new custom orders until payment plan |
| Customer K | USD 12,600 | 1-30 | Disputed freight charge |
| Customer M | USD 8,900 | 31-60 | Needs updated purchase order copy |

## Collection Rules

Accounting process:

- Send first reminder at 7 days past due.
- Send second reminder at 21 days past due.
- Notify Sales at 30 days past due if the account has open quotes.
- Director approval is required before shipping to accounts over 60 days late.

## Sales Communication Boundary

Sales may be told whether an account is on credit hold.

Sales should not receive full AR aging reports, invoice-level notes, or total exposure by customer unless Director approves it.

## Cash Planning Note

If 61+ day receivables exceed USD 35,000 for two consecutive month-end closes, Accounting should prepare a cash-conservation note for Director review.

