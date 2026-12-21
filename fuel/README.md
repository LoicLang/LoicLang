# Fuel · What happens when dinner changes?

I built Fuel because I kept planning one dinner and eating another. Moving a planned meal to tomorrow was easy in a conversation. Keeping the shopping list, the plan and the record of what I actually ate in sync was the part I kept having to do myself.

At home we can cook one meal, shop together and still want different portions. I wanted to be able to tell an assistant “move dinner to tomorrow, I made a wrap instead” without having to reconstruct the whole week. That is the problem behind Fuel, a personal project I build with AI coding tools and use myself.

## The decision I wanted to get right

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
