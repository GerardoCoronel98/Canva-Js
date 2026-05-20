import { Router } from "express";
import Stripe from "stripe";
import { UserRepository } from "../repositories/user.repository.js";

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.post("/stripe-webhook", async (req, res) => {
  const event = req.body;
  try {
    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated"
    ) {
      const subscription = event.data.object;
      const customer = await stripe.customers.retrieve(subscription.customer);
      await UserRepository.updateSubscriptionByEmail({
        correo: customer.email,
        customerId: subscription.customer,
        subscriptionId: subscription.id,
        subscription: subscription.items?.data[0]?.price?.id || "",
        subscriptionStatus: subscription.status,
        subscriptionCurrentPeriodEnd: String(subscription.current_period_end),
      });
    }

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object;
      const customer = await stripe.customers.retrieve(subscription.customer);
      await UserRepository.updateSubscriptionByEmail({
        correo: customer.email,
        customerId: subscription.customer,
        subscriptionId: subscription.id,
        subscription: "",
        subscriptionStatus: "canceled",
        subscriptionCurrentPeriodEnd: String(subscription.current_period_end),
      });
    }

    res.status(200).json({ received: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
