# Twiggy Genie – Gemini AI Setup

## What this integration does
- Uses Gemini to extract food-search intent as structured JSON.
- Searches only the supplied restaurants.json and dishes.json catalog.
- Keeps final price, city, restaurant availability, cart, and allergy/diet checks on the backend.
- Does not let the model place orders or bypass order confirmation.
- Uses basic local matching if no Gemini key is configured, and labels that mode clearly.

## 1. Get an API key
Create a Gemini API key in Google AI Studio: https://aistudio.google.com/app/apikey
Do not put the key in the React frontend or commit it to Git.

## 2. Create the API environment file
From the project root, in Windows CMD run:

```cmd
copy apps\api\.env.example apps\api\.env
notepad apps\api\.env
```

Replace the placeholder value with your key:

```env
PORT=3000
JWT_SECRET=replace-this-with-a-long-random-secret
GEMINI_API_KEY=your_actual_key_here
GEMINI_MODEL=gemini-3.8-flash
```

Keep the key private. The `.env` file is ignored by Git. If the selected model is not enabled for your key, set `GEMINI_MODEL` to a model listed in your Google AI Studio/API account.

## 3. Install and run
From the project root (the folder containing the root package.json):

```cmd
npm install
npm run dev:api
```

In a second terminal, from the same project root:

```cmd
npm run dev:web
```

Open http://localhost:5173 and select Genie AI. The chat header shows whether Gemini is configured.

## 4. Verify
Open http://localhost:3000/api/ai/status. With a key configured it should return `configured: true`.
Try: `I want spicy vegetarian dinner under ₹400 in Bengaluru`.

## 5. Safety and limitations
- User profile diet and saved allergens are enforced by backend code, not by Gemini.
- User-requested avoid ingredients are checked against the dataset's allergen fields. The catalog may not contain complete ingredient or cross-contact data; users must confirm serious allergies with restaurants.
- Nutrition facts are not included in the current dataset, so the app does not certify a dish as healthy.
- This is an AI intent extraction integration, not yet autonomous MCP tool calling. The model cannot add to cart or place orders.
- Sessions, carts, and orders are still in-memory and will reset when the API restarts. PostgreSQL persistence is a later milestone.
