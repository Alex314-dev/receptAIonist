# Testing Anti-Patterns

Common mistakes when writing tests, and how to avoid them.

## Testing Mock Behavior Instead of Real Behavior

**Anti-pattern:** Setting up a mock to behave a specific way, then asserting the mock did the thing you set it up to do. This tests your mock configuration, not your code.

```typescript
// BAD: testing the mock, not the code
const mockSend = jest.fn().mockResolvedValue({ messageId: '123' });
emailService.send = mockSend;

await notifyUser(user);

expect(mockSend).toHaveBeenCalled(); // proves nothing about notifyUser's logic
```

```typescript
// GOOD: test the observable outcome
const sent: Email[] = [];
const emailService = { send: (email: Email) => { sent.push(email); } };

await notifyUser(user, emailService);

expect(sent).toHaveLength(1);
expect(sent[0].to).toBe(user.email);
expect(sent[0].subject).toContain('Welcome');
```

**Rule:** Assert on what the code produces or what state it changes, not on how many times a mock was called.

## Adding Test-Only Methods to Production Classes

**Anti-pattern:** Adding methods like `getInternalState()`, `resetForTesting()`, or `exposePrivate()` to production code so tests can inspect internals.

```typescript
// BAD: production class polluted with test helpers
class Cart {
  private items: Item[] = [];

  add(item: Item) { this.items.push(item); }

  // This method only exists for tests — now it's production API
  getItemsForTesting() { return this.items; }
}
```

```typescript
// GOOD: test through the public interface
class Cart {
  private items: Item[] = [];

  add(item: Item) { this.items.push(item); }
  total(): number { return this.items.reduce((sum, i) => sum + i.price, 0); }
  isEmpty(): boolean { return this.items.length === 0; }
}

// Test uses total() and isEmpty() — real behavior, no leakage
test('cart total reflects added items', () => {
  const cart = new Cart();
  cart.add({ name: 'Book', price: 10 });
  expect(cart.total()).toBe(10);
});
```

**Rule:** If you're tempted to expose internals for a test, the class probably needs a richer public interface — or the test is checking the wrong thing.

## Mocking Without Understanding the Dependency

**Anti-pattern:** Mocking a dependency without understanding what it actually does, resulting in tests that pass even when the real integration would fail.

```typescript
// BAD: mocked database that always succeeds — real DB might throw on constraint violation
const db = { save: jest.fn().mockResolvedValue(true) };

await createUser({ email: 'duplicate@test.com' }, db);

expect(db.save).toHaveBeenCalled(); // passes even if real code ignores DB errors
```

**Rule:** Before mocking a dependency, understand its failure modes. Mock them too, or use the real thing.

## Over-Mocking

**Anti-pattern:** Mocking so many things that the test doesn't exercise real code paths.

```typescript
// BAD: everything mocked — what exactly is being tested?
jest.mock('./auth');
jest.mock('./database');
jest.mock('./email');
jest.mock('./logger');

test('createUser works', async () => {
  await createUser(validInput);
  // All dependencies are fake. This tests almost nothing.
});
```

**Rule:** Mock only what crosses a system boundary (HTTP, filesystem, external APIs, time). Use real implementations for internal modules.

## Test Setup That Mirrors Implementation

**Anti-pattern:** Writing test setup code that exactly mirrors the production code logic. If the production code changes, the test setup breaks — but in a way that still passes.

```typescript
// BAD: setup logic duplicates production logic
test('calculates discount', () => {
  const price = 100;
  const discount = price * 0.1; // duplicating the logic we're testing
  expect(applyDiscount(price)).toBe(price - discount);
});
```

```typescript
// GOOD: test with concrete values
test('applies 10% discount to price', () => {
  expect(applyDiscount(100)).toBe(90);
});
```

**Rule:** Use concrete, hardcoded expected values. Don't re-derive them from the same logic.

## Testing Private Implementation Details

**Anti-pattern:** Testing private methods, internal data structures, or implementation choices rather than behavior.

If you refactor the internals without changing behavior, tests should still pass. Tests that target internals break on every refactor.

**Rule:** Test what code does, not how it does it.

## Assertion-Free Tests

**Anti-pattern:** Tests that run code but don't assert anything meaningful.

```typescript
// BAD: no real assertion
test('processOrder does not throw', async () => {
  await expect(processOrder(validOrder)).resolves.not.toThrow();
});
```

A test that only checks "it didn't crash" catches almost nothing. What should the order's state be after processing?

**Rule:** Every test should assert the specific outcome the behavior is supposed to produce.
