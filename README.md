# Fintech Payment Assessment

- `question1` TypeScript OOP and settlement loop
- `question2` Express payment APIs
- `question3` Next.js checkout and dashboard
- `question4` Git workflow

## Setup

Requires Node.js 20.6 or later.

1. Run `npm install` in the project root.
2. Copy `.env.example` to `.env` and set `WEBHOOK_SECRET`.
3. Run `npm run api` to start the API on port 4000.
4. In a second terminal, go to `question3` and run `npm install`.
5. Create `question3/.env.local` with the same `WEBHOOK_SECRET`.
6. Run `npm run dev` and open http://localhost:3000.

## Why idempotencyKey is critical

A user may click twice or the network may retry the same payment request.
The key lets the server return the existing order instead of creating a duplicate charge.

## Why money is stored in paise

Decimal values in JavaScript are floating point, so 0.1 + 0.2 is not exactly 0.3.
Integer paise keeps totals, fees and settlements exact after rounding each fee once.

## installation command

cd fintech-payment-assessment
npm install

cd question3

npm install

## run command

npm run api

### run command question3
cd question3

npm run dev
