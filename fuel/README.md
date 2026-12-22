# Fuel · Giving my AI assistant the tools to be my nutrition coach

My bet is that most of us will have a personal AI assistant that knows us incredibly well. Mine happens to be ChatGPT. Yours might be a different agent entirely.

When I talk to mine about nutrition, we already have months of context to draw on. It knows I want to get stronger in the gym and still move well on a climbing wall. It knows what I’ll actually cook after work. And it knows I share meals with someone whose goals are different from mine.

**I already knew who I wanted as my nutrition coach. I built Fuel to give it hands.**

## What coaching looks like in a shared kitchen

Say I ask my assistant to plan a week around four gym sessions and two climbing days. The interesting part is figuring out how to make that work with the dinners we both enjoy, the evenings we get home late and the food we already have.

I want that conversation to carry over into the kitchen. We should be able to open the same plan, shop from one list and sit down to the same dinner. Each of us can log our own portion. Next time I ask my coach how the week went, we can look at what I actually ate.

## What belongs in Fuel?

The assistant brings the personal context and the conversation. Fuel gives us a shared place to manage meals, individual food diaries and tools an authorised agent can use through the Model Context Protocol (MCP).

For example, the assistant can read my plan and propose an update. I review the change before confirming it. I can also edit the plan directly in the app. Both routes use the same records, so I can switch between a conversation and a screen whenever it makes sense.

That division of labour is the idea I’m testing with Fuel. If people bring their own AI assistant, how much more useful could an app become by giving that assistant the right tools?

## What can my coach trust about a meal I logged?

An assistant can help identify what I ate. It may also be wrong about how much was on the plate. A number with two decimal places can make a rough guess look surprisingly convincing.

I kept three things separate in the app.

- **Intent.** An assistant can propose a change through the Model Context Protocol (MCP). A plan and a record of what I ate have different meanings.
- **Inputs.** Each entry carries a quantity and a flag for estimated portions. Missing required nutrients cause a validation error. Unknown fibre stays unknown when no item has a value.
- **Calculation.** TypeScript computes the totals from the selected food records. The meal stores a copy of the inputs used at the time, so editing a food later leaves earlier entries intact.

## Try one decision in isolation

The [calculation module](./nutrition.ts) is an extract from Fuel. I removed unrelated date and trend functions. The [five tests](./nutrition.test.ts) use fictional inputs and run locally with Node.js 24. From this directory, run `node --test nutrition.test.ts`. No dependencies, accounts or API keys are needed.

For example, the first test uses an estimated 150 g serving with a label of 140 kcal per 100 g. It records 210 kcal and keeps the estimate flag. The second test changes the source to 160 kcal per 100 g. A new entry gives 240 kcal. The earlier entry still reads 210.

One limitation matters here. The code can check that a portion is positive. It cannot tell whether my estimate of 150 g was any good. Keeping that uncertainty visible is part of the product.

## Why publish this part?

It is a small decision someone else can inspect and challenge in a few minutes. The full application also handles household information, so I keep its repository private. This excerpt contains only calculation logic and new tests. It does not include the assistant, the database or any personal records.
