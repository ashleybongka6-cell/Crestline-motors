# Crestline Cars — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Public Sign-Up / Buyer PII Isolation**: Customers never create accounts. Full buyer PII (`orders`, `enquiries`) is strictly readable and listable only by verified administrators (`isAdmin()`).
2. **Lookup Hash Isolation**: Customers track orders on `/order-status` via `order_lookups/{lookupKey}`, where `lookupKey` is a 64-char hex SHA-256 hash of `ORDER_NUMBER::EMAIL`. `allow list` is forbidden for non-admins on `order_lookups`.
3. **Atomic Order + Lookup Sync**: Creating an `order_lookups` document requires `existsAfter(/databases/$(database)/documents/orders/$(incoming().orderId))` in the same atomic `writeBatch`.
4. **Honest Payment & Shipping-Code Gate**: Customers creating an order MUST set `orderStatus == 'Awaiting confirmation'`, `paymentStatus == 'Awaiting Payment'`, and MUST NOT include `shippingCode` or `paymentVerifiedAt`. Only `isAdmin()` may transition an order to `Payment Confirmed` or assign `shippingCode`.
5. **Single-Field Buyer Vehicle Reservation**: When submitting an order, non-admins may ONLY transition a `Published`, `Available` vehicle's `availability` to `'Reserved'` (`affectedKeys().hasOnly(['availability', 'updatedAt'])`), never changing price, VIN, or marking `'Sold'`.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` document timestamps must equal `request.time`.
7. **Immutable Audit Trail**: `auditLogs` cannot be updated or deleted by anyone, including admins.

## 2. "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Order Payment Spoof**: Unauthenticated `orders/{id}` create with `paymentStatus: 'Payment Confirmed'`.
2. **Pre-Assigned Shipping Code Spoof**: Unauthenticated `orders/{id}` create with `shippingCode: 'CLC-SHIP-FAKE-1234'`.
3. **Order PII Enumeration**: Unauthenticated `list` or `get` on `/orders`.
4. **Lookup Table Scraping**: Unauthenticated `list` on `/order_lookups`.
5. **Orphaned Lookup Creation**: Creating `/order_lookups/{key}` without atomic `/orders/{orderId}` write (`existsAfter` check fails).
6. **Price Tampering via Reservation**: Unauthenticated `update` on `/vehicles/{id}` modifying `['price', 'availability', 'updatedAt']`.
7. **Sold-Vehicle Re-Reservation**: Unauthenticated `update` on `/vehicles/{id}` when `existing().availability == 'Sold'`.
8. **Shadow Ghost Field Injection**: Creating `/enquiries/{id}` with extra field `isAdmin: true` (`hasOnly` check fails).
9. **Unverified Admin Email Spoof**: Request with `request.auth.token.email == 'ashleybongka6@gmail.com'` and `email_verified == false`.
10. **Self-Assigned Admin Escalation**: Non-admin creating `/admins/{uid}`.
11. **Audit Log Tampering**: Updating or deleting any `/auditLogs/{id}` document.
12. **Oversized Document / ID Poisoning**: Creating any doc with `id` > 128 chars or `description` > 2500 chars.
