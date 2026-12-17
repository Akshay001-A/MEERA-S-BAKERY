# 🍰 Meera’s Bakery Planner

> A small React website that turns WhatsApp order messages into a bakery plan.

## ✨ What it does

Paste one customer message per line and select **Process messages**. The planner organizes the messages into four useful views:

| View | What Meera sees |
|---|---|
| **Overview** | Orders, revenue, amount due, replies needed, and a quick look at Thursday’s kitchen plan |
| **Orders** | Customer, items, date, pickup or delivery, bill, and status; search by customer name |
| **Baking plan** | Cakes and other items to prepare by day, with the 4 kg cake limit and pending capacity shown |
| **Replies** | Draft responses for unclear, declined, or pending requests, ready to copy |

The sample messages load automatically. Use **Update messages** to jump to the message box, paste another batch, then process it. Use **Clear all** to start with a blank message box.

## 🚀 Run it locally

You need Node.js and npm. In the VS Code terminal, run:

```bash
npm install
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173`.

To make a production build:

```bash
npm run build
```

## 🧾 Business rules used

- Chocolate truffle cake: **₹800/kg**; red velvet cake: **₹950/kg**.
- Eggless cake: **+₹100/kg**. Cakes use 0.5 kg increments.
- Brownies: **₹60 each**. Cupcakes: **₹50 each** or **6 for ₹270**. Cookie jars: **₹350 each**.
- Anjali, Farhan, and Kavya get **10% off items** on confirmed orders.
- Delivery is **₹80**, or free when the item total after discount is **₹1,500 or more**. Pickup is free.
- Orders require at least **24 hours’ notice**. Daily cake capacity is **4 kg**, including exactly 4 kg.
- Later corrections replace earlier quantities. Cancellations remove that order from billing and baking. Identical repeat messages are counted once.

## 📬 Capstone messages and checked result

### Confirmed orders

| Customer | Order | Date and fulfilment | Bill | Paid | Due |
|---|---|---|---:|---:|---:|
| Rohit | 0.5 kg eggless red velvet cake, 12 cupcakes | Fri 18 Dec · Delivery to HSR | ₹1,145 | ₹1,145 | ₹0 |
| Kavya | 2 kg chocolate truffle cake, 12 brownies | Thu 17 Dec · Delivery to Jayanagar 4th Block | ₹2,088 | ₹1,000 | ₹1,088 |
| Imran | 2 kg red velvet cake | Thu 17 Dec · Pickup | ₹1,900 | ₹0 | ₹1,900 |
| Divya | 3 cookie jars, 10 cupcakes | Sat 19 Dec · Delivery to Koramangala | ₹1,520 | ₹0 | ₹1,520 |

**Confirmed revenue: ₹6,653 · Paid: ₹2,145 · Due: ₹4,508**

### Other requests and replies

- **Anjali:** cancelled her 1 kg chocolate truffle pickup order; no bill or baking.
- **Farhan:** “Same as last time” is unclear; the planner asks him to confirm the order details.
- **Sneha:** asked about gluten-free items; the planner drafts a reply that avoids promising an unverified option.
- **Kiran:** requested same-day delivery; the request is declined under the 24-hour notice rule.
- **Neha:** requested 1 kg chocolate truffle for Thu delivery. Thursday’s confirmed cakes already total 4 kg, so the request is pending and not billed. The planner offers Fri instead. The requested Thursday delivery time would also need to satisfy 24 hours’ notice.

### Baking plan after the evening update

- **Thu 17 Dec:** 2 kg chocolate truffle for Kavya + 2 kg red velvet for Imran = **4/4 kg**; also prepare 12 brownies. Neha’s pending 1 kg request would make it 5 kg if accepted, so it must be rescheduled or declined.
- **Fri 18 Dec:** 0.5 kg eggless red velvet for Rohit = **0.5/4 kg**; also prepare 12 cupcakes.
- **Sat 19 Dec:** **0/4 kg cakes**; prepare 10 cupcakes and 3 cookie jars.

## 🧠 How the message updates are handled

The Wednesday morning messages establish orders. Later messages amend them: Rohit changes his cupcake quantity from 6 to 12; Anjali cancels; Divya’s identical order is counted once; Kavya’s ₹1,000 advance is recorded. The Wednesday evening update changes Imran’s cake to 2 kg, adds Neha’s pending request, and marks Rohit’s bill paid in full.

## ⚙️ Implementation note

This is a **local, rule-based prototype** built with React and Vite. It does not call an AI model or send messages to WhatsApp. It recognizes the menu and message patterns used in this capstone; Meera should review unclear or unfamiliar messages before confirming orders. The browser keeps the current message text only in its page state.

## 🎓 Viva / submission line

> The first AI draft missed Rohit’s 6-to-12 cupcake correction; I caught it by checking the later WhatsApp message and updated the quantity before billing.

## 🗂️ Project files

- `src/App.jsx` — message parsing, pricing, order state, and interactive views.
- `src/style.css` — responsive interface styles.
- `src/main.jsx` — React entry point.
- `.gitignore` — excludes `node_modules`, build output, environment files, and logs from Git.

