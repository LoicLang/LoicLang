# Fuel · What happens when dinner changes?

“We’re having wraps instead. Move tonight’s curry to tomorrow.”

It sounds simple until you ask what should change. Moving a meal on a calendar doesn’t mean I ate it. The curry ingredients still belong on the shopping list, and two people sharing the wraps may want to log different portions.

I built Fuel for those small decisions. We can plan and shop together at home while keeping an individual record of what each of us actually ate.

## Why give my assistant tools?

A lot of apps start by asking where to put AI. I wanted to turn the question around. **If people already have a personal assistant they trust, what does that assistant need from the app?**

Mine already has context about my training, preferences and schedule. Asking me to explain it all over again inside a nutrition app would make the product harder to use. I want to keep the conversation wherever that context already lives and give the assistant a few reliable ways to act.

Fuel has two ways in.

- **For people**, a screen is often the quickest way to check a week of meals, correct a quantity or tick items off a shopping list.
- **For assistants**, tools exposed through the Model Context Protocol (MCP) let an authorised assistant read a plan and propose changes. For an edit like moving dinner, I can review the proposed change before confirming it.

Both use the same underlying records and rules. If I change dinner in a conversation, I want to see that change when I open the app. If I correct a portion by hand, the assistant should be able to read the correction next time.

I still see a place for AI inside the app when it makes a particular task easier, like interpreting a meal photo. I just don’t need every app to become another personal assistant.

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
